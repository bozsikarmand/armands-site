#!/usr/bin/env bash
# A legújabb Hugo extended + Dart Sass letöltése, majd a megadott parancs futtatása.
# Cloudflare Workers Builds build command:  bash scripts/with-latest-hugo.sh <eredeti build parancs>
# pl.: bash scripts/with-latest-hugo.sh hugo --gc --minify
set -euo pipefail
T="${TOOLS_DIR:-$PWD/.tools}"; mkdir -p "$T"
C="curl -fsSL --retry 4 --retry-delay 3 --retry-all-errors"
# A legújabb tag a release-átirányításból (nincs API rate limit).
latest() { curl -fsSI --retry 4 --retry-delay 3 --retry-all-errors "https://github.com/$1/releases/latest" | tr -d '\r' | sed -n 's#^[Ll]ocation: .*/tag/##p'; }

HV=$(latest gohugoio/hugo); [ -n "$HV" ] || { echo "Hugo verzió lekérése sikertelen" >&2; exit 1; }; HN=${HV#v}
F="hugo_extended_${HN}_linux-amd64.tar.gz"
$C -o "$T/$F" "https://github.com/gohugoio/hugo/releases/download/$HV/$F"
(cd "$T" && $C "https://github.com/gohugoio/hugo/releases/download/$HV/hugo_${HN}_checksums.txt" | grep " $F\$" | sha256sum -c --quiet -)
tar xzf "$T/$F" -C "$T" hugo

SV=$(latest sass/dart-sass); [ -n "$SV" ] || { echo "Dart Sass verzió lekérése sikertelen" >&2; exit 1; }
$C "https://github.com/sass/dart-sass/releases/download/$SV/dart-sass-$SV-linux-x64.tar.gz" | tar xz -C "$T"

# A közös UI-komponens (themes/armands-ui) git submodule: ha a build-környezet
# nem húzta be, itt pótoljuk (különben a Hugo nem találja a témát).
if [ -f .gitmodules ] && [ ! -e themes/armands-ui/theme.toml ]; then
  git submodule update --init --recursive
fi

export PATH="$T:$T/dart-sass:$PATH"
echo "hugo $("$T/hugo" version | cut -d' ' -f2), sass $(sass --version)"
if [ "$#" -gt 0 ]; then exec "$@"; fi
