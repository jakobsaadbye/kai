# Deploying Kai+

Kai+ runs in Docker on one server, with its own Postgres. The server must be x64 (Intel or AMD), as Saad only makes
programs for that: `uname -m` must say `x86_64`.

Building takes about 1 GB of memory on top of what the server uses. On a server with 1 GB, add swap first, once:

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Then:

```bash
git clone https://github.com/jakobsaadbye/kai.git && cd kai/deploy
cp .env.example .env
cp appSettings.production.secrets.example.toml appSettings.production.secrets.toml
chmod 600 .env && chmod 644 appSettings.production.secrets.toml     # the service reads it as another user
nano .env appSettings.production.secrets.toml                       # fill them in

docker compose --profile caddy up -d --build     # with HTTPS at DOMAIN
docker compose up -d --build                     # or without Caddy, when the server has a web server already
```

With a web server of your own, send the domain to `127.0.0.1:3000`, e.g in a Caddyfile:
`kai.example.dk { reverse_proxy 127.0.0.1:3000 }`. It must be HTTPS, or the browser drops the session cookie.

| | |
|---|---|
| A new version | `git pull`, then the same `docker compose ... up -d --build`. It applies new migrations |
| The log | `docker compose logs -f service` |
| Is it well? | `curl localhost:3000/health`: `monitoring` is `ok`, or `failing` when Computicket or the mail service fails |
| A backup | `docker compose exec database pg_dump -U postgres kai > kai.sql` |
