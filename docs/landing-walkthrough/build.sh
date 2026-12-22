#!/bin/sh
# Rebuilds index.html (the preview page) from Walkthrough.tsx.
cd "$(dirname "$0")"
OUT=$(mktemp)
../../../node_modules/.bin/esbuild preview.tsx --bundle --minify --define:process.env.NODE_ENV='"production"' --outfile="$OUT" --allow-overwrite --log-level=error
node -e '
const fs=require("fs");const js=fs.readFileSync(process.argv[1],"utf8").replace(/<\/script/g,"<\\/script");
fs.writeFileSync("index.html",`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Landing walkthrough</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,500&display=swap" rel="stylesheet">
<style>body{margin:0;background:#fcfcfa;color:#21201c;font-family:Inter,system-ui,sans-serif}main{max-width:1212px;margin:0 auto;padding:72px 48px 96px}h2{font-size:38px;font-weight:500;letter-spacing:-.2px;margin:0 0 10px}.sub{font-size:20px;line-height:1.4;color:rgba(33,32,28,.9);margin:0 0 44px;max-width:760px}@media(max-width:700px){main{padding:40px 16px}h2{font-size:28px}.sub{font-size:16px}}</style></head><body><div id="root"></div><script>${js}</script></body></html>`)' "$OUT"
rm -f "$OUT"
