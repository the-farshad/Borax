#!/bin/sh
# Builds dist/borax-<version>.zip for uploading to addons.mozilla.org.
set -e
cd "$(dirname "$0")"
version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' extension/manifest.json)
out="dist/borax-$version.zip"
mkdir -p dist
rm -f "$out"
(cd extension && zip -q -X "../$out" manifest.json rules.json icons/icon-48.png icons/icon-96.png icons/icon-128.png)
echo "Built $out"
