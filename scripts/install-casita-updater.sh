#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

[[ $EUID -eq 0 ]] || { echo "Run with sudo." >&2; exit 1; }
ROOT=/opt/casita
[[ -d "$ROOT/.git" ]] || { echo "Missing $ROOT Git checkout." >&2; exit 1; }
id casita >/dev/null 2>&1 || { echo "The casita service account is missing." >&2; exit 1; }
[[ -f "$ROOT/scripts/casita-updater" ]] || { echo "Run this from a checkout containing scripts/casita-updater." >&2; exit 1; }

install -d -o root -g root -m 0755 /usr/local/sbin
install -o root -g root -m 0755 "$ROOT/scripts/casita-updater" /usr/local/sbin/casita-updater
install -d -o root -g casita -m 0750 /etc/casita-updater
install -d -o casita -g casita -m 0700 /var/lib/casita-updater
install -d -o root -g root -m 0700 /var/backups/casita

if [[ ! -s /etc/casita-updater/pair.sha256 ]]; then
  code="$(openssl rand -hex 6)"
  printf '%s' "$code" | sha256sum | awk '{print $1}' > /etc/casita-updater/pair.sha256
  chown root:casita /etc/casita-updater/pair.sha256
  chmod 0640 /etc/casita-updater/pair.sha256
  echo
  echo "ONE-TIME CASITA PAIRING CODE: $code"
  echo "Enter this code once in Para papá. Store it securely; it is shown only now."
  echo
else
  echo "Pairing code already exists; it was not rotated."
fi

install -o root -g root -m 0644 "$ROOT/scripts/casita-updater.service" /etc/systemd/system/casita-updater.service
printf '%s\n' 'casita ALL=(root) NOPASSWD: /usr/bin/systemctl start casita-updater.service' > /etc/sudoers.d/casita-updater
chmod 0440 /etc/sudoers.d/casita-updater
visudo -cf /etc/sudoers.d/casita-updater
systemctl daemon-reload
echo "Updater installed. No update has been run."
