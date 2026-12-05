# Decisions

One dated line per decision the spec does not cover.

- 2026-12-05 — Environment verified for cloud sessions: Node 22.23.5, pnpm 10.28.0, Playwright with bundled Chromium at /opt/pw-browsers/chromium. All hosts in docs/NETWORK.md reachable. Meshy key present as an environment variable and verified with a free balance call (3105 credits). No RAILWAY_TOKEN, so the Railway deploy may need manual connection.
- 2026-12-05 — Vercel: account reachable through the Vercel API; no ROOMATE project exists yet, so Claude Code creates and links it during prompt 02 rather than asking for manual setup.
