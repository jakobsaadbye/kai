#!/usr/bin/env bash
# Applies the migrations of migrations/up that haven't run to the database of an environment (scripts/grate.sd)
#
#   scripts/grate.sh [environment]       default: local
set -e
cd "$(dirname "$0")/.."   # the folder webservice
source scripts/saad.sh
build_program scripts/grate.sd build/grate
./build/grate "$@"
