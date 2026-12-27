#!/usr/bin/env bash
# Writes the TypeScript client of the API into website/src/app/api/generated/ from the handlers with @rpc
# (scripts/apiGenerator.sd). Commit what it writes. Run it after changing a handler or a type it takes or gives.
#
#   scripts/generateApi.sh
set -e
cd "$(dirname "$0")/.."   # the folder webservice
source scripts/saad.sh
build_program scripts/apiGenerator.sd build/apiGenerator
./build/apiGenerator
