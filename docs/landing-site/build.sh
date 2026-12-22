#!/bin/sh
# Rebuilds index.html (the whole try-out landing page) from Site.tsx.
cd "$(dirname "$0")"
OUT=$(mktemp)
../../../node_modules/.bin/esbuild Site.tsx --bundle --minify --define:process.env.NODE_ENV='"production"' --outfile="$OUT" --allow-overwrite --log-level=error || exit 1
node -e '
const fs=require("fs");const js=fs.readFileSync(process.argv[1],"utf8").replace(/<\/script/g,"<\\/script");
fs.writeFileSync("index.html",`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bridge: practice interviews out loud</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,500&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Geist+Mono:wght@400;500&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<style>body{margin:0;background:#fcfcfa}</style></head><body><div id="root"></div><script>${js}</script></body></html>`)' "$OUT"
rm -f "$OUT"
