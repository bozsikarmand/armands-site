---
title: "Now"
description: "What I'm focused on right now."
type: prose
url: /en/now/
---
What I'm doing these days, as a [/now page](https://nownownow.com/about).
Last updated 14 December 2026.

## Current focus

- **Budapest Transit Delays**: one real-time delay tracker, built in
  several stacks. Next step: moving the Oracle APEX version from hosted
  APEX to my own server.
- **Real data for the dbt models**: the Go collector has been recording
  live GTFS-Realtime feeds on Hetzner since 11 December; the report goes
  on armands.dev once there are about two weeks of data.
- **Homelab rebuild**: upgrading Proxmox and rebuilding the lab from
  scratch with the orchestrator.
- **Waiting on review**: two n8n pull requests (CLI error message, docs)
  and the ALTCHA plug-in on apex.world.

## Recently shipped

- **budapest-transit-delays-sqlcl**: the APEX app as a SQLcl project with
  Liquibase releases; CI deploys every commit to an empty database, with
  PL/SQL tests, upgrade and drift checks.
- **budapest-transit-delays-aspnet**: a full-parity ASP.NET Core 11 port,
  tested against a real PostgreSQL.
- **apex-altcha-plugin**: a proof-of-work CAPTCHA item plug-in for Oracle
  APEX, with a [blog post](https://armands.blog/en/posts/altcha-proof-of-work-captcha-for-oracle-apex/).
- **pentest-triage** and **mcp-grounded-evals**: LLM evaluation tools,
  both on PyPI.
- **gtfsrt-delays** (Go), **transit-delays-dbt**, a WordPress plugin and
  an n8n workflow over the same transit data.
- **plsql-deps 0.2.0**: SQL injection check for dynamic SQL in PL/SQL.
- **status.armands.dev**: the uptime checker now runs on GitHub Actions
  every 15 minutes.
