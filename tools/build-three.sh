#!/bin/sh
# Builds assets/vendor/three.min.js: three.js r170 with only the exports listed in tools/three-entry.js.
# Needs Node.js. Run from the repository root: sh tools/build-three.sh
set -e
dir=$(mktemp -d)
cp tools/three-entry.js "$dir/entry.js"
(cd "$dir" && npm init -y >/dev/null && npm install --silent three@0.170.0 esbuild@0.24.0)
"$dir/node_modules/.bin/esbuild" "$dir/entry.js" --bundle --format=esm --minify --target=es2020 \
  --legal-comments=none --banner:js='/* three.js r170 (MIT, see LICENSE-three.txt), trimmed to what scene.js uses */' \
  --outfile=assets/vendor/three.min.js
rm -rf "$dir"
