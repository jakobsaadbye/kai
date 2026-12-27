# Kai+: the service, which also serves the website. Built and started by deploy/compose.yml. Only for x64, as Saad is

FROM node:22-slim AS website
WORKDIR /website
COPY website/package.json website/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY website ./
RUN npm run build

FROM ubuntu:24.04 AS webservice
RUN apt-get update -q && apt-get install -y -q --no-install-recommends ca-certificates gcc git libc6-dev libpq-dev libssl-dev
WORKDIR /webservice
# The compiler first, so it is only built again when SAAD_COMMIT changes
COPY webservice/SAAD_COMMIT ./
COPY webservice/scripts/saad.sh scripts/
RUN bash -ec 'source scripts/saad.sh'
COPY webservice ./
RUN bash -ec 'source scripts/saad.sh; build_program main.sd build/main; build_program scripts/grate.sd build/grate'

FROM ubuntu:24.04
RUN apt-get update -q && apt-get install -y -q --no-install-recommends ca-certificates curl libpq5 libssl3t64 && rm -rf /var/lib/apt/lists/*
WORKDIR /kai
COPY --from=webservice /webservice/build/main /webservice/build/grate ./
COPY webservice/migrations migrations
COPY webservice/config/appSettings.production.toml config/
COPY --from=website /website/dist/website/browser website
ENV APP_ENVIRONMENT=production
USER nobody
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD curl -fs http://localhost:3000/health
CMD ["sh", "-c", "./grate production && exec ./main :3000"]
