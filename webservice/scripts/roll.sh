#!/usr/bin/env bash
# Makes your local database again (scripts/roll.sd): empty, with the tables of migrations/up
#
#   scripts/roll.sh
set -e
cd "$(dirname "$0")/.."   # the folder webservice
source scripts/saad.sh
build_program scripts/roll.sd build/roll
./build/roll
