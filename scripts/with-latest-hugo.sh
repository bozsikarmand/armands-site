#!/usr/bin/env bash
# A legújabb Hugo extended + Dart Sass letöltése, majd a megadott parancs futtatása.
# Cloudflare Workers Builds build command:  bash scripts/with-latest-hugo.sh <eredeti build parancs>
# pl.: bash scripts/with-latest-hugo.sh hugo --gc --minify
set -euo pipefail
T="${TOOLS_DIR:-$PWD/.tools}"; mkdir -p "$T"
latest() { curl -sfL ${GITHUB_TOKEN:+-H "Authorization: Bearer $GITHUB_TOKEN"} "https://api.github.com/repos/$1/releases/latest" | grep -oP '"tag_name":\s*"\K[^"]+'; }

HV=$(latest gohugoio/hugo); HN=${HV#v}
F="hugo_extended_${HN}_linux-amd64.tar.gz"
curl -sfL -o "$T/$F" "https://github.com/gohugoio/hugo/releases/download/$HV/$F"
(cd "$T" && curl -sfL "https://github.com/gohugoio/hugo/releases/download/$HV/hugo_${HN}_checksums.txt" | grep " $F\$" | sha256sum -c --quiet -)
tar xzf "$T/$F" -C "$T" hugo

SV=$(latest sass/dart-sass)
curl -sfL "https://github.com/sass/dart-sass/releases/download/$SV/dart-sass-$SV-linux-x64.tar.gz" | tar xz -C "$T"

export PATH="$T:$T/dart-sass:$PATH"
echo "hugo $("$T/hugo" version | cut -d' ' -f2), sass $(sass --version)"
[ "$#" -gt 0 ] && exec "$@"
