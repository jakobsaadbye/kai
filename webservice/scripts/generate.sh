#!/usr/bin/env bash
# Applies the migrations to the local database, then writes src/db/ from its tables (scripts/dbEntityGenerator.sd).
# Commit what it writes.
#
#   scripts/generate.sh [environment]     default: local
set -e
cd "$(dirname "$0")/.."   # the folder webservice
scripts/grate.sh "$@"
source scripts/saad.sh
build_program scripts/dbEntityGenerator.sd build/dbEntityGenerator
./build/dbEntityGenerator "$@"
