#!/usr/bin/env bash
# Builds the service into build/main, with the Saad compiler at $SAAD_HOME (default: .saad, fetched at SAAD_COMMIT).
#
#   scripts/build.sh            build/main
#   scripts/build.sh run        build, apply the migrations, then serve http://localhost:3000 with config/appSettings.local.toml
#
# Needs gcc, libpq-dev and libssl-dev.
set -e
cd "$(dirname "$0")/.."   # the folder webservice
source scripts/saad.sh

build_program main.sd build/main
echo "Built build/main"

if [ "$1" = run ]; then scripts/grate.sh && exec ./build/main; fi
