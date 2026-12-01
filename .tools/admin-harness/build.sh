#!/bin/sh
# Build the local admin test copy, then serve it. See server.mjs.
set -e
cd "$(dirname "$0")/../.."
rm -rf .tools/admin-harness/site
INCLUDE_ADMIN=1 OUT_DIR=.tools/admin-harness/site node build.mjs >/dev/null
cat .tools/admin-harness/stub.js >> .tools/admin-harness/site/armera-client.js
[ "$1" = "--no-serve" ] || node .tools/admin-harness/server.mjs
