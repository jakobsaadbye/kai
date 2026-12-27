#!/usr/bin/env bash
# Deploys what is checked out to the server of Kai+ (scripts/deploy.sd). GitHub Actions runs it on each push to main
# (.github/workflows/deploy.yml).
#
#   DEPLOY_HOST=deploy@kaiplus.saadbye.dk OWNER_EMAIL=... scripts/deploy.sh
#
# Needs Node, ssh, rsync and what scripts/build.sh needs, and an SSH key that the server's user deploy accepts.
set -e
cd "$(dirname "$0")/.."   # the folder webservice
source scripts/saad.sh
build_program scripts/deploy.sd build/deploy
./build/deploy "$@"
