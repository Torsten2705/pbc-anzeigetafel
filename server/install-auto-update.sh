#!/usr/bin/env bash
# Schaltet die automatischen nächtlichen Updates ein (einmal als root ausführen).
#   sudo /opt/pbc-anzeigetafel/server/install-auto-update.sh
# Ausschalten:  sudo rm /etc/cron.d/pbc-update
set -euo pipefail
DIR=${PBC_DIR:-/opt/pbc-anzeigetafel}
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen."; exit 1; }
chmod +x "$DIR/server/auto-update.sh"
command -v python3 >/dev/null || apt-get install -yq python3

# Jede Nacht um 3:17 Uhr UTC (4:17 Uhr Winterzeit, 5:17 Uhr Sommerzeit)
cat > /etc/cron.d/pbc-update <<EOF
17 3 * * * root $DIR/server/auto-update.sh >> /var/log/pbc-update.log 2>&1
EOF
chmod 644 /etc/cron.d/pbc-update

# Protokoll klein halten
cat > /etc/logrotate.d/pbc-update <<EOF
/var/log/pbc-update.log {
  monthly
  rotate 6
  compress
  missingok
  notifempty
}
EOF

echo "Automatische Updates sind eingeschaltet (jede Nacht gegen 4 bis 5 Uhr)."
echo "Jetzt einmal testen ..."
"$DIR/server/auto-update.sh" | tee -a /var/log/pbc-update.log || true
echo "Protokoll ansehen:  tail -n 30 /var/log/pbc-update.log"
