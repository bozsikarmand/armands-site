# armands.site

Personal landing site of Armand Viktor Bozsik: <https://armands.site>.
Static [Hugo](https://gohugo.io) site (English default, Hungarian second),
served by a Cloudflare Worker with static assets. The Worker (`worker.js`) adds
the contact-form endpoint (`POST /api/contact`, sent through the Zoho Mail API)
and the language-aware 404 page.

## Quick start for reviewers

Requirements: Git, Node.js 20+ and npm, on Linux x64/arm64
or macOS (the build script downloads the matching Hugo binary).

```sh
git clone --recursive https://gitlab.com/bozsikarmand/armands-site.git
cd armands-site
npm install                 # playwright-core + jpeg-js, for the tests only
npm run build               # pinned Hugo extended -> public/
npm run serve               # http://localhost:1313/en/
npm run setup:browser       # one-off: Playwright's headless Chromium (~100 MB)
npm test                    # visual regression + responsive audit
```

- **Hugo version:** pinned in [`.hugo-version`](.hugo-version) (Dart Sass in
  `.dart-sass-version`). `scripts/with-latest-hugo.sh` downloads exactly that
  version into `.tools/` (checksum-verified, cached) and runs the given
  command with it; every npm script goes through it. A Hugo on your `PATH` is
  not used. Writing `latest` into the file restores the old "newest release"
  behaviour.
- **Forgot `--recursive`?** Run `git submodule update --init --recursive`
  (the build script also does this when `themes/armands-ui` is empty).
- **Tests:** `npm run test:visual` builds into `public-visual/`, serves it on
  `127.0.0.1:8791` and compares screenshots (4 widths × 2 themes per page)
  with the committed baselines in `visual/baseline/`; more than 2% changed
  pixels fails. `npm run test:audit` (port 8792) checks layout invariants
  (no horizontal overflow, header height, menu button, form spacing, tap
  targets) over 16 widths. Run them one at a time. After an intended visual
  change: `npm run test:visual:update`, review the images, commit them.
  The baselines were recorded with the pinned Hugo and Playwright's headless
  Chromium on Linux; other OSes or browsers may render fonts slightly
  differently. `CHROMIUM_PATH=/path/to/chrome` overrides the browser.

### What only works on Cloudflare

- **Contact form:** needs Worker secrets (Zoho Mail OAuth credentials and the
  sender/recipient addresses). `npm run serve` serves the static site only,
  so the form is inert locally. To run the Worker itself, copy
  [`.dev.vars.example`](.dev.vars.example) to `.dev.vars`, fill it in and run
  `npm run build && npx wrangler dev`; without real credentials the endpoint
  returns an error.
- **Deploy:** Cloudflare Workers Builds, triggered by pushes to the GitLab
  repository. Build command: `bash scripts/with-latest-hugo.sh hugo`,
  then `wrangler deploy` with [`wrangler.toml`](wrangler.toml) (assets from
  `public/`). The root redirect to `/en/` is `static/_redirects`.

## Structure

| Path | Contents |
|---|---|
| `config/_default/` | Hugo configuration, languages, menus |
| `content/` | pages (EN/HU) |
| `themes/hugo-theme-armands-site/` | site layouts and i18n |
| `themes/armands-ui/` | shared UI component (git submodule, [armands-ui](https://gitlab.com/bozsikarmand/armands-ui)) |
| `static/` | site-specific CSS, JS and images |
| `worker.js`, `wrangler.toml` | Cloudflare Worker |
| `visual/` | visual regression runner, responsive audit, baselines |
| `scripts/with-latest-hugo.sh` | pinned Hugo + Dart Sass download and wrapper |

Contributor notes for the whole armands ecosystem (in Hungarian) are in
[AGENTS.md](AGENTS.md).

## Third-party work

| Library | Source | Licence | Author(s) |
| :-- | :-- | :-- | :-- |
| Iconoir (icons, incl. brand icons) | [GitHub](https://github.com/iconoir-icons/iconoir) | MIT, see [LICENSES.md](LICENSES.md) | [Luca Burgio](https://github.com/lucaburgio) |
| Simple Icons (Reddit, Keybase icons) | [GitHub](https://github.com/simple-icons/simple-icons) | CC0 1.0, see [LICENSES.md](LICENSES.md) | [Simple Icons contributors](https://github.com/simple-icons/simple-icons/graphs/contributors) |

The icons and the Montserrat/Lora fonts are shipped by the
[armands-ui](https://gitlab.com/bozsikarmand/armands-ui) submodule, which
carries their licence texts. The portrait drawing is by Dóra Csavajda.

## Licence

- **Code** (layouts, styles, scripts, configuration): MIT, see [LICENSE](LICENSE).
- **Content** (texts under `content/`, photos, drawings, other media): all rights reserved by the respective authors; not covered by the MIT licence.
