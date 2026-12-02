#!/usr/bin/env bash
# Automatisches Update des PBC-Servers. Läuft nachts per cron (siehe install-auto-update.sh).
#
# Ablauf:
#   1. Gibt es auf GitHub (Branch main) eine neue Version? Wenn nein: fertig.
#   2. Läuft gerade ein Spiel an einem Tisch? Dann nicht stören, nächste Nacht erneut.
#   3. Neue Version in einem Testordner prüfen: npm ci + npm test in einem Node-Container.
#      Schlägt ein Test fehl, bleibt die alte Version aktiv.
#   4. Neue Version übernehmen und Container neu bauen.
#   5. Antwortet der Server danach nicht, automatisch zurück auf die alte Version.
#
# Von Hand testen:   sudo /opt/pbc-anzeigetafel/server/auto-update.sh
# Erzwingen (auch wenn gerade gespielt wird):   FORCE=1 sudo .../auto-update.sh
# Protokoll:         /var/log/pbc-update.log
set -uo pipefail

DIR=${PBC_DIR:-/opt/pbc-anzeigetafel}
BRANCH=${PBC_BRANCH:-main}
LOCK=/run/lock/pbc-update.lock
TEST=/tmp/pbc-update-test
BAD=/var/lib/pbc-update-fehlgeschlagen   # Version, die beim Start scheiterte, wird nicht erneut versucht
log() { echo "$(date '+%F %T') $*"; }

exec 9>"$LOCK"
flock -n 9 || { log "Läuft schon, Abbruch."; exit 0; }

cd "$DIR" || { log "FEHLER: $DIR fehlt"; exit 1; }

# Lokale Änderungen am Code (nicht .env/data, die sind nicht im Repository) würden das Update verhindern
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  log "FEHLER: Es gibt lokale Änderungen im Code. Kein Update. (git status in $DIR)"
  exit 1
fi

git fetch -q origin "$BRANCH" || { log "FEHLER: GitHub nicht erreichbar"; exit 1; }
OLD=$(git rev-parse HEAD)
NEW=$(git rev-parse FETCH_HEAD)
if [ "$OLD" = "$NEW" ]; then log "Keine neue Version (${OLD:0:7})."; exit 0; fi
if ! git merge-base --is-ancestor "$OLD" "$NEW"; then
  log "FEHLER: ${NEW:0:7} baut nicht auf ${OLD:0:7} auf (Verlauf umgeschrieben?). Kein Update."
  exit 1
fi
if [ "${FORCE:-0}" != 1 ] && [ -f "$BAD" ] && [ "$(cat "$BAD")" = "$NEW" ]; then
  log "Version ${NEW:0:7} ist schon einmal beim Start gescheitert. Warte auf eine neuere Version."
  exit 0
fi
log "Neue Version gefunden: ${OLD:0:7} -> ${NEW:0:7}"

# 2. Nicht während eines laufenden Spiels aktualisieren (nur aufgerufene Spiele stören nicht,
#    sonst würde ein offen gelassenes Turnier jedes Update blockieren)
STAND="$DIR/server/data/stand.json"
if [ "${FORCE:-0}" != 1 ] && [ -f "$STAND" ] && python3 - "$STAND" <<'PY'
import json, sys
try:
    s = json.load(open(sys.argv[1]))
except Exception:
    sys.exit(1)
conts = [s.get('current') or {}] + list(((s.get('liga') or {}).get('days') or {}).values())
busy = any(m.get('status') in ('live', 'confirm') for t in conts for m in (t.get('matches') or {}).values())
sys.exit(0 if busy else 1)
PY
then
  log "An einem Tisch wird gerade gespielt. Update wird verschoben."
  exit 0
fi

# 3. Neue Version testen, ohne die laufende anzufassen
rm -rf "$TEST"
git worktree prune
if ! git worktree add -q --detach "$TEST" "$NEW"; then log "FEHLER: Testordner nicht anlegbar"; exit 1; fi
log "Teste neue Version …"
if docker run --rm -v "$TEST/server:/app" -w /app node:22-alpine sh -c "npm ci --no-audit --no-fund >/dev/null && npm test" >/tmp/pbc-update-test.log 2>&1; then
  log "Tests bestanden."
else
  log "FEHLER: Tests fehlgeschlagen. Alte Version bleibt aktiv. Ausgabe:"
  tail -n 20 /tmp/pbc-update-test.log
  git worktree remove --force "$TEST"
  exit 1
fi
git worktree remove --force "$TEST"

# 4. Übernehmen und neu starten
healthy() {
  for _ in $(seq 1 30); do
    docker exec pbc-turnier wget -qO- http://localhost:3000/health >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}
git merge -q --ff-only "$NEW" || { log "FEHLER: Übernehmen nicht möglich"; exit 1; }
cd "$DIR/server"
if docker compose up -d --build >/tmp/pbc-update-build.log 2>&1 && healthy; then
  log "Update erfolgreich: jetzt ${NEW:0:7}."
  rm -f "$BAD"
  docker image prune -f >/dev/null 2>&1 || true
  exit 0
fi

# 5. Zurück auf die alte Version
log "FEHLER: Neue Version startet nicht. Zurück auf ${OLD:0:7} …"
echo "$NEW" > "$BAD"
tail -n 20 /tmp/pbc-update-build.log
cd "$DIR" && git reset -q --hard "$OLD"
cd "$DIR/server"
if docker compose up -d --build >/tmp/pbc-update-build.log 2>&1 && healthy; then
  log "Alte Version ${OLD:0:7} läuft wieder."
else
  log "FEHLER: Auch die alte Version startet nicht. Bitte von Hand prüfen: cd $DIR/server && docker compose logs"
fi
exit 1
