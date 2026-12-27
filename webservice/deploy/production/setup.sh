#!/usr/bin/env bash
# Sets up a fresh Ubuntu 24.04 server for Kai+, once, as root. Running it again is safe: what is there is kept.
#
#   bash setup.sh <address>        e.g bash setup.sh kaiplus.saadbye.dk
#
# It installs Postgres and Caddy (HTTPS with a certificate of Let's Encrypt), makes the database, the service kaiplus
# and the user deploy that GitHub Actions copies new versions as, and the password of the database, which only the
# server knows. The other settings come with each deploy, from GitHub (it says what to add at the end).
# Run it from the folder it is in: it installs kaiplus-secrets next to it.
set -euo pipefail
ADDRESS="${1:?Give the address of the website, e.g bash setup.sh kaiplus.saadbye.dk}"
[ "$(id -u)" = 0 ] || { echo "Run it as root"; exit 1; }
[ "$(uname -m)" = x86_64 ] || { echo "Saad only makes programs for x64, and this server is $(uname -m)"; exit 1; }

echo "== Packages"
apt-get update -q
DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends \
    postgresql libpq5 libssl3t64 caddy ufw curl rsync openssl ca-certificates sudo

echo "== Swap: 1 GB, for a server with 1 GB of memory"
if [ ! -f /swapfile ]; then
    fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== Firewall: SSH, HTTP and HTTPS only"
ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable

echo "== Users: kaiplus runs the service, deploy copies new versions"
id kaiplus >/dev/null 2>&1 || useradd --system --home-dir /srv/kaiplus --shell /usr/sbin/nologin kaiplus
id deploy  >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
mkdir -p /srv/kaiplus/webservice/config
chown -R deploy:deploy /srv/kaiplus
cat > /etc/sudoers.d/kaiplus-deploy <<'SUDO'
# deploy may apply the migrations as kaiplus, and restart and read the service; nothing else
deploy ALL=(kaiplus) NOPASSWD: /srv/kaiplus/webservice/grate production
deploy ALL=(root) NOPASSWD: /usr/local/bin/kaiplus-secrets, /usr/bin/systemctl restart kaiplus, /usr/bin/journalctl -u kaiplus -n 30 --no-pager
SUDO
chmod 440 /etc/sudoers.d/kaiplus-deploy && visudo -cf /etc/sudoers.d/kaiplus-deploy

echo "== Database kaiplus, and its password"
install -m 755 "$(dirname "$0")/kaiplus-secrets" /usr/local/bin/kaiplus-secrets
GENERATED=/etc/kaiplus/generated.toml
install -d -m 700 /etc/kaiplus
if [ ! -f "$GENERATED" ]; then
    PASSWORD="$(openssl rand -hex 24)"
    sudo -u postgres psql -q -v ON_ERROR_STOP=1 -c "CREATE ROLE kaiplus LOGIN PASSWORD '$PASSWORD'" 2>/dev/null \
        || sudo -u postgres psql -q -v ON_ERROR_STOP=1 -c "ALTER ROLE kaiplus PASSWORD '$PASSWORD'"
    sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'kaiplus'" | grep -q 1 \
        || sudo -u postgres createdb --owner kaiplus kaiplus
    umask 077
    echo "connectionString = \"host=localhost dbname=kaiplus user=kaiplus password=$PASSWORD\"" > "$GENERATED"
    umask 022
fi

echo "== The service kaiplus"
cat > /etc/systemd/system/kaiplus.service <<'UNIT'
[Unit]
Description=Kai+
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
User=kaiplus
Group=kaiplus
WorkingDirectory=/srv/kaiplus/webservice
Environment=APP_ENVIRONMENT=production
ExecStart=/srv/kaiplus/webservice/main 127.0.0.1:3000
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable kaiplus

echo "== Caddy: https://$ADDRESS to the service"
cat > /etc/caddy/Caddyfile <<CADDY
$ADDRESS {
    reverse_proxy 127.0.0.1:3000
}
CADDY
systemctl reload caddy || systemctl restart caddy

echo "== The key GitHub Actions deploys with"
KEY=/root/kaiplus-deploy-key
AUTHORIZED=/home/deploy/.ssh/authorized_keys
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
if [ ! -s "$AUTHORIZED" ] || [ -f "$KEY" ]; then
    [ -f "$KEY" ] || ssh-keygen -q -t ed25519 -N "" -C "github-actions deploy to kaiplus" -f "$KEY"
    grep -qF "$(cat "$KEY.pub")" "$AUTHORIZED" 2>/dev/null || cat "$KEY.pub" >> "$AUTHORIZED"
fi
chown deploy:deploy "$AUTHORIZED" && chmod 600 "$AUTHORIZED"

cat <<DONE

Done. Next, in GitHub, the repository, Settings, Environments, New environment "production". Add its secrets:

  SSH_KEY        everything this writes:  cat $KEY
  SSH_HOST_KEY   this line:
$ADDRESS $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)
  OWNER_EMAIL    the email of your Computicket profile
  MAIL_API_KEY   an API key of Resend, and
  MAIL_FROM      the sender, e.g Kai+ <kai@example.dk>. Without these two the mails are only written to the log

Then delete the key from the server:  rm $KEY
And run Actions, "Deploy", Run workflow. Then open https://$ADDRESS
DONE
