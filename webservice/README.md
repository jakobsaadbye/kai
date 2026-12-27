# Webservice

The service of Kai+, in [Saad](https://github.com/jakobsaadbye/Saad) on `std/web`, with Postgres. It keeps
when the user wants to go to KAI Wellness, and mails them when there is a free time. Its API is its functions: a function with `@rpc` in a feature of `src/` is
called with `POST /rpc/<name>` and the body `{"method": "<name>", "params": {...}}`. It answers `{"result": ...}`, or
`{"error": {"tag": ..., "message": ...}}` with the status of the error. The website calls it through the client that
`scripts/generateApi.sh` writes from the handlers. See [CODING_STANDARDS.md](CODING_STANDARDS.md).

## Running it (Linux)

It needs gcc, libpq-dev, libssl-dev and Postgres 16, e.g
`docker run -d --name kai-db -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16`.

```bash
scripts/roll.sh          # makes the local database, empty. Run it again to start over
scripts/build.sh run     # builds, applies the migrations, and serves http://localhost:3000
scripts/test.sh          # builds and runs the tests, each on a database of its own
scripts/test.sh watch    # only the tests whose name has "watch" in it

scripts/generate.sh      # after adding a migration: applies it, and writes src/db/ from the tables
scripts/generateApi.sh   # after changing a handler: writes ../website/src/app/api/generated/
```

The Saad compiler is cloned into `.saad` at the commit of `SAAD_COMMIT` the first time.
`SAAD_HOME=~/code/Saad scripts/build.sh` builds with a checkout of your own instead.

## Settings

`config/appSettings.<environment>.toml`, with secrets and personal values in `appSettings.<environment>.secrets.toml`
over it (not in git; copy the example). The environment is `APP_ENVIRONMENT`, default `local`.

| Key | Default | |
|---|---|---|
| `connectionString` | | how to connect to Postgres, as libpq takes it |
| `secureCookies` | `false` | `true` with HTTPS: the session cookie is sent over HTTPS only |
| `developmentSignIn` | `false` | any email and PIN sign in, without Computicket. Never in production |
| `appFolder` | | the folder of the built website, served at `/`. Empty when `ng serve` serves it |
| `[computicket]` `url`, `siteId` | `https://api.computicket.dk`, `kbhswc` | the API of Computicket, and KAI's site there |
| `[monitoring]` `seconds` | `30` | between two checks for free times. `0` for never, as in `local` |
| `[mail]` `apiKey`, `from` | | an API key of [Resend](https://resend.com) and the sender. Without a key the mails are written to the log |
| `[logging]` `console`, `folder` | `true`, `logs` | writes the log to the terminal, and to a file a day in the folder |

## Signing in

The website signs in with the email and PIN of a Computicket profile. Anyone who has
one can, and becomes a user the first time. The service passes the PIN on to Computicket and neither keeps nor logs it.
A PIN is 4 digits, so after 5 failed tries of an email within 15 minutes, or 20 from an address, no more are passed on.

## The monitoring

A thread asks Computicket for the times of KAI every 30 seconds, and every 5 minutes while nobody watches one, and
less often while it fails. A watched time that opens is mailed once, and again if it is taken and opens later (`src/monitoring`).
`GET /health` tells whether it works. Computicket's `robots.txt` asks robots to stay away, so ask them before running it
for good.

## Deploying

Each push to `main` is deployed to https://kaiplus.saadbye.dk by GitHub Actions (`.github/workflows/deploy.yml`, with
`scripts/deploy.sd`): it builds everything, copies it to the server, applies the migrations and restarts the service.
The server only runs it, so 1 GB of memory is enough: Postgres, the service `kaiplus` in systemd, and Caddy with HTTPS.

A new server is set up once, on Ubuntu 24.04 for x64, as root, when the address points at it:

```bash
git clone https://github.com/jakobsaadbye/kai.git
bash kai/webservice/deploy/production/setup.sh kaiplus.saadbye.dk
```

It ends with the secrets to add in GitHub, in the environment `production`. To change one later, change it there and run
the workflow Deploy again.

When `deploy/production/kaiplus-secrets` changes, a deploy stops before it changes anything, until root installs the new
one on the server: `cd kai && git pull && install -m 755 webservice/deploy/production/kaiplus-secrets /usr/local/bin/`.

| | |
|---|---|
| The log | `journalctl -u kaiplus -f` |
| Is it well? | https://kaiplus.saadbye.dk/health: `monitoring` is `failing` when Computicket or the mail service fails |
| A backup | `sudo -u postgres pg_dump kaiplus > kaiplus.sql` |
