---
title: "Most"
description: "Mire fókuszálok mostanában."
type: prose
url: /hu/now/
---
Mit csinálok mostanában – ez egy [/now oldal](https://nownownow.com/about),
utoljára frissítve: 2026. december 14.

## Jelenlegi fókusz

- **Késésfigyelő** – egy valós idejű késésfigyelő, több technológiai
  stackben megvalósítva. A következő lépés: az Oracle APEX-változat
  átköltöztetése a bérelt APEX-tárhelyről saját szerverre.
- **Valós adat a dbt-modellekhez** – a Go-gyűjtő december 11. óta
  rögzíti a GTFS-Realtime adatfolyamokat Hetzneren; a riport kb. két hét
  adat után kerül fel az armands.dev-re.
- **Homelab újraépítés** – Proxmox-frissítés, majd a lab teljes
  újraépítése az orchestratorral.
- **Review-ra vár** – két n8n pull request (CLI-hibaüzenet, dokumentáció)
  és az ALTCHA-plugin az apex.world-ön.

## Nemrég elkészült

- **budapest-transit-delays-sqlcl** – az APEX-alkalmazás SQLcl-projektként,
  Liquibase-kiadásokkal; a CI minden commitot üres adatbázisra telepít,
  PL/SQL-tesztekkel, frissítés- és eltérés-ellenőrzéssel.
- **budapest-transit-delays-aspnet** – teljes funkcionalitású ASP.NET
  Core 11 port, valódi PostgreSQL-lel tesztelve.
- **apex-altcha-plugin** – munkabizonyítékos CAPTCHA elem-plugin Oracle
  APEX-hez, [blogposzttal](https://armands.blog/hu/posts/munkabizonyitek-captcha-oracle-apex-hez/).
- **pentest-triage** és **mcp-grounded-evals** – LLM-kiértékelő eszközök,
  mindkettő a PyPI-n.
- **gtfsrt-delays** (Go), **transit-delays-dbt**, egy WordPress-plugin és
  egy n8n-workflow ugyanarra a közlekedési adatra.
- **plsql-deps 0.2.0** – SQL-injekció-keresés a PL/SQL dinamikus SQL-jében.
- **status.armands.dev** – az elérhetőség-ellenőrző mostantól 15 percenként
  fut GitHub Actionsön.
