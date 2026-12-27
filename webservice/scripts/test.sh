#!/usr/bin/env bash
# Builds and runs the tests of tests/: every function with @test, each on a database of its own (tests/main.sd)
#
#   scripts/test.sh             every test
#   scripts/test.sh watch       the tests whose name has "watch" in it
#
# The databases are made on the Postgres server of TEST_POSTGRES (default: localhost, user postgres), and dropped
# afterwards.
set -e
cd "$(dirname "$0")/.."   # the folder webservice
source scripts/saad.sh

build_program tests/main.sd build/tests
rm -rf build/testRuns
exec ./build/tests "$@"
