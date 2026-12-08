[English](README.md) · **Magyar**

# armands.site

Bozsik Armand Viktor személyes nyitóoldala: <https://armands.site>.
Statikus [Hugo](https://gohugo.io)-oldal (alapnyelv az angol, második a
magyar), amelyet egy statikus assetekkel dolgozó Cloudflare Worker szolgál ki.
A Worker (`worker.js`) adja a kapcsolatfelvételi űrlap végpontját
(`POST /api/contact`, küldés a Zoho Mail API-n keresztül) és a nyelvfüggő
404-es oldalt.

**Állapot:** aktív. A repó 2019-ig nyúlik vissza; a mostani, Hugóra és
Cloudflare Workersre épülő változat 2026-ban készült.

Az armands ökoszisztéma öt Hugo-oldalának egyike (armands.site, armands.dev,
armands.cv, armands.blog, armands-labs). A dizájnréteget, a szkripteket, az
ikonokat és a navigációt az [armands-ui](https://gitlab.com/bozsikarmand/armands-ui)
komponensből veszik, így az ott végzett módosítás minden oldalon érvényesül.

## Funkciók

- **Nyitóoldal** rövid bemutatkozással és linkekkel a blogra, a
  projektnaplóra és az önéletrajzra.
- **3D hero:** a portrérajz three.js-szel részecskefelhőként jelenik meg
  (`static/assets/scripts/hero3d.js`). A three.js helyben tárolt, és dinamikus
  `import()`-tal töltődik be, így nem lassítja az első megjelenítést. Egy
  kapcsolóval lehet váltani a rajz és a 3D nézet között. `prefers-reduced-motion`
  beállításnál, WebGL hiányában vagy képhibánál az eredeti kép látszik.
- **Oldalak** (EN/HU): Kapcsolat, Now, Uses, adatvédelmi és sütikezelési
  tájékoztató, valamint visszaigazoló oldal üzenetküldés után.
- **Kapcsolatfelvételi űrlap:** a `/api/contact` végpontra küld, a Worker a
  Zoho Mail API-n továbbítja. Ha a titok be van állítva, a Cloudflare
  Turnstile ellenőrzés kötelező.
- **Sötét és világos téma**, nyelvváltó, valamint márkázott 404-es oldal,
  amelynek nyelve az `Accept-Language` fejlécet követi.
- **Biztonsági fejlécek** (HSTS, CSP, `X-Frame-Options` stb.) a
  [`static/_headers`](static/_headers) fájlban.

## Gyors kezdés bírálóknak

Követelmények: Git, Node.js 20+ és npm, Linux x64/arm64 vagy macOS rendszeren
(a buildszkript a megfelelő Hugo-binárist tölti le).

```sh
git clone --recursive https://gitlab.com/bozsikarmand/armands-site.git
cd armands-site
npm install                 # playwright-core + jpeg-js, csak a tesztekhez
npm run build               # rögzített Hugo extended -> public/
npm run serve               # http://localhost:1313/en/
npm run setup:browser       # egyszeri: a Playwright headless Chromiuma (~100 MB)
npm test                    # vizuális regresszió + reszponzív audit
```

- **Hugo-verzió:** a [`.hugo-version`](.hugo-version) fájl rögzíti (a Dart
  Sass verzióját a `.dart-sass-version`). A `scripts/with-latest-hugo.sh`
  pontosan ezt a verziót tölti le a `.tools/` alá (ellenőrzőösszeggel,
  gyorsítótárazva), és azzal futtatja a megadott parancsot; minden npm-szkript
  ezen keresztül megy. A `PATH`-on lévő Hugót nem használja. Ha a fájlba
  `latest` kerül, visszaáll a korábbi „legújabb kiadás” viselkedés.
- **Kimaradt a `--recursive`?** Futtasd: `git submodule update --init --recursive`
  (a buildszkript is megteszi, ha a `themes/armands-ui` üres).
- **Tesztek:** az `npm run test:visual` a `public-visual/` alá buildel, a
  `127.0.0.1:8791` címen kiszolgálja, és a képernyőképeket (oldalanként
  4 szélesség × 2 téma) összeveti a `visual/baseline/` alatti, commitolt
  alapképekkel; 2%-nál több eltérő képpont hibát jelent. Az `npm run test:audit`
  (8792-es port) elrendezési invariánsokat ellenőriz (nincs vízszintes
  túlcsordulás, fejlécmagasság, menügomb, űrlap-térközök, érintési célok)
  16 szélességen. Egyszerre csak az egyiket futtasd. Szándékos megjelenésbeli
  változás után: `npm run test:visual:update`, a képek átnézése, majd commit.
  Az alapképek a rögzített Hugóval és a Playwright headless Chromiumával
  készültek Linuxon; más operációs rendszer vagy böngésző kissé eltérően
  rajzolhatja a betűket. A `CHROMIUM_PATH=/path/to/chrome` felülírja a
  böngészőt.
- **CI:** a [`.github/workflows/ci.yml`](.github/workflows/ci.yml) minden
  push és pull request után lefuttatja ugyanazt a buildet, a vizuális tesztet
  és az auditot, hiba esetén feltölti a képernyőképeket. Telepítést nem végez.

### Ami csak Cloudflare-en működik

- **Kapcsolatfelvételi űrlap:** Worker-titkokat igényel (Zoho Mail OAuth
  hitelesítő adatok, feladó és címzett). Az `npm run serve` csak a statikus
  oldalt szolgálja ki, így helyben az űrlap nem működik. A Worker futtatásához
  másold a [`.dev.vars.example`](.dev.vars.example) fájlt `.dev.vars` néven,
  töltsd ki, majd futtasd: `npm run build && npx wrangler dev`; valódi
  hitelesítő adatok nélkül a végpont hibát ad.
- **Telepítés:** Cloudflare Workers Builds, a GitLab-repóba történő push
  indítja. Buildparancs: `bash scripts/with-latest-hugo.sh hugo`, utána
  `wrangler deploy` a [`wrangler.toml`](wrangler.toml) alapján (assetek a
  `public/` alól). A gyökérről a `/en/`-re a `static/_redirects` irányít át.

## Beállítások

A Worker változói (csak a nevek; lásd [`.dev.vars.example`](.dev.vars.example)):

| Változó | Szerep |
|---|---|
| `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN` | Zoho Mail OAuth hitelesítő adatok |
| `ZOHO_DC` | a Zoho adatközpont domainutótagja (alapértelmezés: `com`) |
| `CONTACT_FROM`, `CONTACT_TO` | az üzenetek feladója és címzettje |
| `TURNSTILE_SECRET` | opcionális; ha be van állítva, a Turnstile ellenőrzés kötelező |

Élesben ezek Worker-titkok; a `.dev.vars` a `.gitignore`-ban szerepel.

## Szerkezet

| Útvonal | Tartalom |
|---|---|
| `config/_default/` | Hugo-konfiguráció, nyelvek, menük |
| `content/` | oldalak (EN/HU) |
| `themes/hugo-theme-armands-site/` | az oldal layoutjai és i18n-je |
| `themes/armands-ui/` | közös UI-komponens (git submodule, [armands-ui](https://gitlab.com/bozsikarmand/armands-ui)) |
| `static/` | oldalspecifikus CSS, JS és képek, `_headers`, `_redirects` |
| `worker.js`, `wrangler.toml` | Cloudflare Worker |
| `visual/` | vizuális regressziós futtató, reszponzív audit, alapképek |
| `scripts/with-latest-hugo.sh` | a rögzített Hugo + Dart Sass letöltése és burkolószkriptje |
| `licenses/`, `LICENSES.md` | külső könyvtárak licencszövegei |

A teljes armands ökoszisztémára vonatkozó fejlesztői jegyzetek (magyarul) az
[AGENTS.md](AGENTS.md) fájlban vannak.

## Külső munkák

| Könyvtár | Forrás | Licenc | Szerző(k) |
| :-- | :-- | :-- | :-- |
| Iconoir (ikonok, márkaikonokkal) | [GitHub](https://github.com/iconoir-icons/iconoir) | MIT, lásd [LICENSES.md](LICENSES.md) | [Luca Burgio](https://github.com/lucaburgio) |
| Simple Icons (Reddit-, Keybase-ikon) | [GitHub](https://github.com/simple-icons/simple-icons) | CC0 1.0, lásd [LICENSES.md](LICENSES.md) | [Simple Icons közreműködői](https://github.com/simple-icons/simple-icons/graphs/contributors) |

Az ikonokat és a Montserrat/Lora betűtípusokat az
[armands-ui](https://gitlab.com/bozsikarmand/armands-ui) submodule szállítja,
a licencszövegeikkel együtt. A three.js helyben tárolt, a
`static/assets/scripts/vendor/` alatt. A portrérajzot Csavajda Dóra készítette.

## Licenc

- **Kód** (layoutok, stílusok, szkriptek, konfiguráció): MIT, lásd [LICENSE](LICENSE).
- **Tartalom** (a `content/` alatti szövegek, fotók, rajzok, egyéb média): minden jog a mindenkori szerzőké; az MIT-licenc nem vonatkozik rá.

## Szerző

Bozsik Armand Viktor – <https://armands.site>
