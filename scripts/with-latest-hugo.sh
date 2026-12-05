#!/usr/bin/env bash
# Downloads Hugo extended + Dart Sass into .tools/, then runs the given command
# with both on PATH.
#
# Versions: .hugo-version and .dart-sass-version in the repo root (one version
# per file, e.g. 0.171.1). A missing file or the value "latest" means the newest
# GitHub release (the original behaviour of this script).
#
# Cloudflare Workers Builds build command:
#   bash scripts/with-latest-hugo.sh hugo --gc --minify
# Local use (via package.json):  npm run build / npm run serve / npm test
set -euo pipefail
T="${TOOLS_DIR:-$PWD/.tools}"; mkdir -p "$T"
C="curl -fsSL --retry 4 --retry-delay 3 --retry-all-errors"
# The latest tag from the release redirect (no API rate limit).
latest() { curl -fsSI --retry 4 --retry-delay 3 --retry-all-errors "https://github.com/$1/releases/latest" | tr -d '\r' | sed -n 's#^[Ll]ocation: .*/tag/##p'; }
# The pinned version from a file, or "latest".
pinned() { local v=""; [ -f "$1" ] && v=$(tr -d ' \t\r\n' < "$1"); echo "${v:-latest}"; }
sha256() { if command -v sha256sum >/dev/null; then sha256sum "$@"; else shasum -a 256 "$@"; fi; }

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)          HP=linux-amd64;      SP=linux-x64 ;;
  Linux-aarch64|Linux-arm64) HP=linux-arm64;  SP=linux-arm64 ;;
  Darwin-arm64)          HP=darwin-universal; SP=macos-arm64 ;;
  Darwin-x86_64)         HP=darwin-universal; SP=macos-x64 ;;
  *) echo "Unsupported platform: $(uname -s)-$(uname -m)" >&2; exit 1 ;;
esac

HV=$(pinned .hugo-version)
if [ "$HV" = latest ]; then HV=$(latest gohugoio/hugo); [ -n "$HV" ] || { echo "Could not determine the latest Hugo version" >&2; exit 1; }; fi
HN=${HV#v}; HV=v$HN
if ! { [ -x "$T/hugo" ] && "$T/hugo" version | grep -q "^hugo $HV-.*+extended"; }; then
  F="hugo_extended_${HN}_${HP}.tar.gz"
  $C -o "$T/$F" "https://github.com/gohugoio/hugo/releases/download/$HV/$F"
  (cd "$T" && $C "https://github.com/gohugoio/hugo/releases/download/$HV/hugo_${HN}_checksums.txt" | grep " $F\$" | sha256 -c --quiet -)
  tar xzf "$T/$F" -C "$T" hugo
  rm -f "$T/$F"
fi

SV=$(pinned .dart-sass-version)
if [ "$SV" = latest ]; then SV=$(latest sass/dart-sass); [ -n "$SV" ] || { echo "Could not determine the latest Dart Sass version" >&2; exit 1; }; fi
if ! { [ -x "$T/dart-sass/sass" ] && [ "$("$T/dart-sass/sass" --version)" = "$SV" ]; }; then
  rm -rf "$T/dart-sass"
  $C "https://github.com/sass/dart-sass/releases/download/$SV/dart-sass-$SV-$SP.tar.gz" | tar xz -C "$T"
fi

# The shared UI component (themes/armands-ui) is a git submodule: if the build
# environment did not fetch it, fetch it here (otherwise Hugo cannot find it).
if [ -f .gitmodules ] && [ ! -e themes/armands-ui/theme.toml ]; then
  git submodule update --init --recursive
fi

export PATH="$T:$T/dart-sass:$PATH"
echo "hugo $("$T/hugo" version | cut -d' ' -f2), sass $(sass --version)"
if [ "$#" -gt 0 ]; then exec "$@"; fi
