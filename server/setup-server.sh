#!/usr/bin/env bash
# Richtet einen frischen Ubuntu-Server (22.04/24.04) für den PBC-Turnierbetrieb ein.
# Aufruf als root auf dem Server:
#   curl -fsSL https://raw.githubusercontent.com/Torsten2705/pbc-anzeigetafel/main/server/setup-server.sh | bash
# oder mit eigener Domain:
#   ... | bash -s -- turnier.pbc-gelnhausen.de
# Mehrfach ausführen schadet nicht: vorhandene .env und Daten bleiben erhalten.
set -euo pipefail

DIR=/opt/pbc-anzeigetafel
REPO=https://github.com/Torsten2705/pbc-anzeigetafel.git
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen."; exit 1; }

echo "== System aktualisieren"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get upgrade -yq
apt-get install -yq git ufw unattended-upgrades curl ca-certificates
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "== Auslagerungsdatei (bei wenig Arbeitsspeicher)"
if [ ! -f /swapfile ] && [ "$(free -m | awk '/Mem:/{print $2}')" -lt 3000 ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== Docker"
command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh

echo "== Firewall (SSH, HTTP, HTTPS)"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable

echo "== SSH nur noch mit Schlüssel"
if [ -s /root/.ssh/authorized_keys ]; then
  printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\n' > /etc/ssh/sshd_config.d/10-pbc.conf
  systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true
else
  echo "   Kein SSH-Schlüssel hinterlegt, Passwort-Anmeldung bleibt erlaubt."
fi

echo "== Programm holen"
if [ -d "$DIR/.git" ]; then git -C "$DIR" pull --ff-only; else git clone "$REPO" "$DIR"; fi
cd "$DIR/server"
mkdir -p data && chown 1000:1000 data   # der Container läuft als Benutzer node (1000)

if [ ! -f .env ]; then
  echo "== .env anlegen"
  IP=$(hostname -I | awk '{print $1}')
  DOMAIN=${1:-$(echo "$IP" | tr . -).sslip.io}
  cp .env.example .env
  sed -i "s|^DOMAIN=.*|DOMAIN=$DOMAIN|" .env
  sed -i "s|^ADMIN_PIN=.*|ADMIN_PIN=$(shuf -i 100000-999999 -n 1)|" .env
  sed -i "s|^TABLE_KEY=.*|TABLE_KEY=$(openssl rand -hex 8)|" .env
  chmod 600 .env
fi

echo "== Tägliche Sicherung des Turnierstands (14 Tage)"
cat > /etc/cron.daily/pbc-sicherung <<EOF
#!/bin/sh
mkdir -p $DIR/server/sicherung
[ -f $DIR/server/data/stand.json ] && cp $DIR/server/data/stand.json $DIR/server/sicherung/stand-\$(date +%F).json
find $DIR/server/sicherung -name 'stand-*.json' -mtime +14 -delete
EOF
chmod +x /etc/cron.daily/pbc-sicherung

echo "== Starten"
docker compose up -d --build

echo "== Automatische nächtliche Updates (mit Tests und automatischem Zurücksetzen)"
bash "$DIR/server/install-auto-update.sh" >/dev/null || echo "   Konnte nicht eingerichtet werden, später: $DIR/server/install-auto-update.sh"

env_get() { grep -m1 "^$1=" .env | cut -d= -f2-; }
DOMAIN=$(env_get DOMAIN); ADMIN_PIN=$(env_get ADMIN_PIN)
echo
echo "Fertig. In ca. einer Minute erreichbar (HTTPS-Zertifikat wird geholt):"
echo "  Ergebnisse:      https://$DOMAIN/"
echo "  Turnierleitung:  https://$DOMAIN/leitung   PIN: $ADMIN_PIN"
echo "  Anmeldung:       https://$DOMAIN/anmeldung"
echo "  Tablet-Links mit Schlüssel stehen in der Turnierleitung unter „Tablets & OBS“."
echo "Impressum ausfüllen: nano $DIR/server/.env  (IMPRESSUM_...), danach: docker compose up -d"
