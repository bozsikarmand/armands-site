# AGENTS.md — Az armands ökoszisztéma működési szabályai

5 Hugo-oldal (armands.dev, armands.site, armands.cv, armands.blog,
armands-labs) + egy közös UI-komponens (`armands-ui`, külön git repó). Az
`armands-ui` a single-source: ha komponenst, színt vagy viselkedést
változtatsz, az mind az 5 oldalon érvényesül (submodule-frissítés után).

## 1. A közös UI (`armands-ui` repó, git submodule)

- **Forrás**: https://gitlab.com/bozsikarmand/armands-ui (lokálisan
  `~/Projects/armands-ui`), Hugo téma-komponens; minden oldal-repóban git
  submodule a `themes/armands-ui` alatt. Tartalma: a dizájnréteg
  (`static/assets/stylesheets/armands-ui.css` — **egyetlen fájl**), a közös JS
  (`theme-init`, `theme`, `lang-switch`, `year`, `to-top`, `lang-redirect`),
  zászlók, faviconok, fontok, az Iconoir SVG-k (`assets/icons/`), az
  `icon.html` partial és a közös `armands-ui/{nav,footer,social,lang-switch,scripts}.html`
  partialok + alap i18n. Részletek: az armands-ui `README.md`-je.
- **Bekötés**: dev/labs/site `theme = ["<oldal-téma>", "armands-ui"]` (az
  oldal-téma elöl → felülírhat); a réteg sima CSS-ként a
  `/assets/stylesheets/armands-ui.css` alól (`main.css` `@import`). CV és blog:
  `[[module.imports]]` szűkített mountokkal (réteg → `assets/sass/armands-ui.css`,
  ikonok + `icon.html`, zászlók); Sass-ból `meta.load-css("armands-ui")` (CV),
  ill. `@use 'armands-ui'` (blog-theme).
- **Szinkron**: „1 szerkesztés az armands-ui-ban + push, majd oldalanként
  `git submodule update --remote themes/armands-ui` + commit (mutató)”. Az
  oldal-repókban NE legyen másolat a rétegből, a közös JS-ből, ikonokból,
  zászlókból, fontokból. A réteg fejlécében továbbra is verziótörténet
  (`vX.Y (dátum) – …`). Klónozás után: `git submodule update --init`; a
  CF-build (`scripts/with-latest-hugo.sh`) ezt magától pótolja.
- **Közös nav/lábléc** (dev/labs/site): menüpontok a `config/_default/menus.toml`
  `[[main]]`/`[[footer]]` bejegyzéseiből (`name` = i18n kulcs, `url` "/…" →
  nyelvi előtag, `params.icon` = Iconoir), egyebek a
  `[params.armandsUI]` alatt (`brand`, `markActive`, `footer.wrap/owner/credit/license/scripts`,
  `social.heading`). Oldal-specifikus markup helyett paramétert vegyél fel az
  armands-ui partialjaiba.
- **Szerződés**: a réteg definiálja a szerkezeti tokeneket (távolság, radius,
  fluid skála `--au-fs-*`) és a teljes szín-palettát (v0.9 óta sötét+világos is).
  Az oldalak NE írják felül a szerződéses tokeneket; csak oldalextra tokenek
  maradnak a `main.css`/`main.scss`-ben (pl. CV `--chip-bg`, blog híd-nélkül).
- **Shim-minta**: új komponens = réteg-primitív (`.au-card`, `.au-pill` stb.)
  + max 2–3 sor oldalspecifikus finomítás a `main.css`-ben, kommenttel.

## 2. Reszponzivitás — minden új komponensnél

- Szélesség: **`100%`, soha `100vw`** (a helyfoglaló görgetősáv ~15 px-cel
  kinyomja az oldalt vízszintesen — lásd a site `.sp-landing` javítását).
- Méretek: fluid `clamp()` a réteg tokenjeivel (`--au-fs-display/h1/h2/h3`,
  `--au-flow`); media query CSAK viselkedésváltáshoz (kanonikus: 500/800/1200).
- Érintési célok ≥ 44 px; minden doboz `box-sizing: border-box`.
- Hover: ha a háttér átlátszóvá válik, a SZÖVEGSZÍN is változzon (a réteg
  `.au-pill--bordered:hover` a minta) — különben az `accent-text` eltűnik.
- Gyors audit minden változás után: 320 / 768 / 1920 px + legalább egy
  oldal, ahol `document.documentElement.scrollWidth <= innerWidth`.

## 3. Ikonok (`.au-icon`, Iconoir 7.12)

- Minden ikon Iconoir SVG, inline partial-lal
  (`{{ partial "icon.html" "home" }}`), a réteg `.au-icon` konvenciójával
  (currentColor, 1.05em). Az SVG-k és a partial az armands-ui-ban élnek
  (`assets/icons/`, `layouts/partials/icon.html`); új ikon oda kerül, azonos
  név = azonos tartalom minden oldalon.
- **Márkaikonok** (2026-12-05 óta nincs Font Awesome): az Iconoir 7.12
  márkaikonjai (`gitlab-full`, `x` – Twitter, `facebook`, `instagram`,
  `linkedin`, `youtube`, `dribbble`, `windows` – Teams); ami az Iconoirban
  nincs (Reddit, Keybase), az Simple Icons (CC0) SVG `fill="currentColor"`-ral.
  Font Awesome (`fab`/`fas`, `<i class="fa…">`) NE kerüljön vissza.

## 4. CSP és erőforrások

- dev/site/CV: `script-src 'self'` — inline JS tiltva (külső fájl + `defer`).
  A blog-on nincs szigorú CSP, de a minta azonos.
- Vendor JS (pl. three.js) self-hosted `static/assets/vendor/` alatt, min +
  source map; képek/képernyő-artwork a `static/assets/` alatt, relatív URL-lel.
- Nagy interaktív JS (pl. 3D mockup): **kattintásra/igény szerinti** betöltés
  (dinamikus `import()`), ne a lap nyitásakor — LCP/TTS védelem.

## 5. Tesztelés

- Build: `hugo` (mindig a legújabb extended + Dart Sass: lokálisan `~/.local/bin/hugo-update`, CF-buildben `scripts/with-latest-hugo.sh`). Lokális:
  `hugo --destination /tmp/opencode/<név>` + `python3 -m http.server <port>`.
  CV-nél kötelező `--baseURL http://localhost:<port>` (fingerprinted CSS).
- Paritás: localStorage `theme` = `dark`/`monolight` per origin beállítandó;
  a Playwright perzisztens profil cache-el → `?<kulcs>=<timestamp>` cache-bust
  vagy új port.
- Reszponzív audit: `node visual/audit.mjs` (a repó gyökeréből) – strukturális
  invariánsok szélesség-mátrixon (túlcsordulás, fejléc-törés, FAB a drawer-
  sávban, hover-stabilitás, anchor a fejléc alatt, űrlap-gomb térköve, ≥44px
  fejléc-célok). Commit előtt minden változásnál le kell futnia hiba nélkül.
- Lighthouse 100 a cél (perf/a11y/bp/seo); a CF challenge-platform inline
  injekciója miatt a bp élőn 92 lehet — az nem a mi kódunk.
- A blog workflow: blog-theme (origin main) commit → vendored másolás a
  blog repó `themes/armands-blog/` alá → „Sync theme" commit (gitlab master).
  A réteg/ikonok/`icon.html`/zászlók NEM a blog-témában vannak, hanem az
  armands-ui-ban; a blog-theme exampleSite-ja `--themesDir ../..`-val az
  egymás mellett álló `armands-blog-theme` + `armands-ui` repókra épül.

## 6. Szándékosan külön (ne egységesítsd)

- Blog zzo-témájának szerkezete és menüje; a CV fejléce/lábléce (nem az
  armands-ui nav/footer partialjai), hero-középre igazítása és
  print-CSS-je; a neumann/bar archívumok.
- Homelab-infrastruktúra: nincs beépítve az oldalakba.

## 7. Vizuális regressziós teszt (visual/)

Minden tartalmi repóban (`visual/`): kanonikus screenshot-ok oldalanként,
méretenként (390/768/1280/1920) és témánként (dark/monolight). A baseline a
`visual/baseline/`-ban él; eltérés >2% vagy hiányzó baseline = nem-nulla kód.

- Telepítés egyszer: `npm install playwright-core` (a repó gyökerében).
- Baseline rögzítése szándékos megjelenés-változás után:
  `node visual/runner.mjs --update` (mindig nézd meg a diffet commit előtt!).
- Ellenőrzés: `node visual/runner.mjs`.
- A futtató a PATH-on lévő Hugót (`hugo`) és a helyi Chromiumot használja
  (a config `chromiumPath`-ja); CI-ban a `CHROMIUM_PATH` env-felülírható.

## 8. Licenc, név, cím

- **Licenc** (site/dev/labs, nyilvános repók): `LICENSE` = a kód MIT, a
  tartalom (szöveg, kép) minden jog fenntartva; a README „Licence” szakasza
  ugyanezt mondja. A láblécsor a `[params.armandsUI.footer] license` (a
  `LICENSE` fájl URL-je) megadásakor jelenik meg: „Tartalom: minden jog
  fenntartva · Kód: MIT” (i18n: `ui.rights_content`, `ui.rights_code`).
- **Blog**: a repó privát; a lábléc szövege a blog configjában
  (`copyright`, nyelvenként) – „… · Tartalom: minden jog fenntartva”.
- **Névsorrend**: magyar nyelven mindenhol „Bozsik Armand Viktor”, angolul
  „Armand Viktor Bozsik”. Nyelvi felülírás: `[hu.params.armandsUI.footer] owner`
  (a nyelvi params a globálissal mélyen összefésülődik); meta/JSON-LD-ben is a
  nyelvnek megfelelő alak kerüljön.
- **Kezdőlap címe**: a `content/<nyelv>/_index.md` `title`-je (blog: „Armand's
  Blog” / „Armand blogja”); ha hiányzik, a témák a `.Site.Title`-re esnek vissza.
