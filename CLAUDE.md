# armands-site
Hugo personal landing site for armands.site (EN default, in subdir), deployed as a Cloudflare Worker with static assets.

## Commands
- Dev: `hugo server`; build: `hugo` (output `public/`). Always the latest Hugo extended + Dart Sass (`hugo` on PATH; CF build via `scripts/with-latest-hugo.sh`).
- Visual regression: `node visual/runner.mjs` (`--update` to re-baseline); responsive audit: `node visual/audit.mjs`. Both must pass before commit.
- Deploy: Cloudflare build on push (`wrangler.toml`).

## Architecture
- `config/_default/`; theme `themes/hugo-theme-armands-site/`; `content/`; `static/`; `licenses/` + `LICENSES.md` for third-party libs.
- `worker.js` handles 404 (Accept-Language based); assets served from `public/`.
- Design layer `static/assets/stylesheets/armands-ui.css` is a copy shared with the other 4 sites (edit once, copy to the rest).

## Gotchas
- CSP `script-src 'self'`: no inline JS. Width `100%`, never `100vw` (see `.sp-landing`).
- Keep third-party attributions in README/LICENSES.md when adding libraries.
- Shared ecosystem rules (armands-ui design layer, responsiveness, icons, CSP, visual tests) are in AGENTS.md (Hungarian); read it before UI changes.
