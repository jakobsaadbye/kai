# Coding standards of the webservice

- **Names** are written out: `connectionString`, not `connStr`. Saad files are named in camelCase.
- **The database** is read and written through `session.db`, the tables that `postgres.EntityGenerator` writes into
  `src/db/`. SQL written by hand is only for migrations, and for what the tables can't express, marked
  `// SQL by hand: <why>`.
- **A change of the tables** is a new file in `migrations/up`, then `scripts/generate.sh`. Never change `src/db/` by
  hand, or a migration that has been applied.
- **Code by feature**: a folder and a namespace per feature in `src/`, with its handlers in `endpoints.sd`. What every
  feature uses is in `src/app`.
- **No global variables**: what lives as long as the service is in `app.Service`.
- **A handler** has `@rpc`, is added in the `@routes` function of its feature with who may call it (`.public` or
  `.member`), and answers with a view, never with a row. Then run `scripts/generateApi.sh`.
- **Errors** are thrown with a kind, e.g `throw web.badRequest("Vælg en gyldig dato")`. What the user sees is in Danish.
- **Secrets** and personal values are only in `config/*.secrets.toml`. Never log a PIN or a token.
- **Tests**: a function with `@test` in the file of its feature in `tests/`. Format with `saad fmt`.
