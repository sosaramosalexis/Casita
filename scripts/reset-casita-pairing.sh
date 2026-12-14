#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
[[ $EUID -eq 0 ]] || { echo "Run with sudo." >&2; exit 1; }
install -d -o root -g casita -m 0750 /etc/casita-updater
install -d -o casita -g casita -m 0700 /var/lib/casita-updater
code="$(openssl rand -hex 6)"
printf '%s' "$code" | sha256sum | awk '{print $1}' > /etc/casita-updater/pair.sha256
chown root:casita /etc/casita-updater/pair.sha256
chmod 0640 /etc/casita-updater/pair.sha256
rm -f /var/lib/casita-updater/pair-used /var/lib/casita-updater/session.json
chown casita:casita /var/lib/casita-updater
chmod 0700 /var/lib/casita-updater
echo
echo "NEW ONE-TIME CASITA PAIRING CODE: $code"
echo "Enter it once in Para papá. The previous browser session has been revoked."
echo
