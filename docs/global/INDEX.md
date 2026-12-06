# GLOBAL ROOMATE — Master Design

Written 2026-12-05 by Agent A5 (Global Master Design) for EBEN STUDIO.
Commissioned by `docs/global/00-FOUNDER-BRIEF.md`.

---

## Status: design only. Nothing here is built.

Gate 1, the Clean Demo — one flat, four raccoons, needs, clock, economy,
multiplayer — is in flight in the source tree right now. **It completes and the
founder approves it before a single line of this expansion is written.** That
is the founder's own rule 11, and this document set does not loosen it.

Nothing in these seventeen files describes anything that exists. Every system is
a proposal. Where a number is researched it carries a source and a date; where
it is invented it says so.

---

## Executive summary, in one minute

ROOMATE can become a global life sim without becoming a hundred games. The way
to do it is to keep one engine and move every country difference into data: a
**Country Pack**, a versioned, validated JSON document plus an asset bundle,
authored in an admin tool, published to a CDN, and loaded at runtime by the
city a player flies to. The code never learns a country's name. Nineteen pack
sections cover cities, housing, food, transport, work, money, language, social
life, calendar, architecture, daily rhythm and regional diversity, and every
country-specific value in a pack is wrapped in a provenance record — source,
source date, confidence, and a flag saying whether it is researched fact or
gameplay adaptation. That wrapper is enforced by the schema, not by a
convention anyone can forget.

The expansion is sequenced into eight gates after the demo. Gate 2 is the
scaffolding that makes a pack loadable and gives a player a persistent
identity; Gate 3 is one second country, end to end, as proof; Gate 4 is the
travel journey; Gate 5 the documentation simulation; Gate 6 social and
hosting; Gate 7 the economy and leaderboards; Gate 8 the admin panel and the
content pipeline that makes a hundred countries an authoring job rather than
an engineering job. Gate 7 is the first that can earn money. Gate 5 carries
the most risk, because a visa simulation can be mistaken for legal advice, and
it is designed so that it cannot be: invented category names, a fictional
document style, no real form reproduced, and a standing in-fiction disclaimer.

The biggest risk is not technical. It is that a hundred countries researched
to the standard the founder demands is roughly two to three years of one
person's full-time work, and it is being asked for before one flat has been
approved. The plan therefore ships a **catalogue of a hundred** and a
**research pipeline**, not a hundred finished packs: ten deep countries at
launch, the rest promoted from "listed" to "playable" as research clears
review. Three worked packs — Nigeria, the United Kingdom, Japan — are included
here to prove the schema and the protocol can carry real research.

---

## The files

| File                                | What it settles                                                                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01-ARCHITECTURE.md`                | How the global layer fits the repo as it stands; the fourteen concerns; the short list of things Gate 1 must get right now                                                                         |
| `02-COUNTRY-PACK-SCHEMA.md`         | The nineteen-section pack, as versioned zod types, with structural provenance                                                                                                                      |
| `03-RESEARCH-PROTOCOL.md`           | Sixteen dimensions, source hierarchy, confidence grading, review, and the anti-stereotype guard                                                                                                    |
| `04-PACK-EXAMPLE-NIGERIA.md`        | Worked pack, researched and cited                                                                                                                                                                  |
| `05-PACK-EXAMPLE-UNITED-KINGDOM.md` | Worked pack, researched and cited                                                                                                                                                                  |
| `06-PACK-EXAMPLE-JAPAN.md`          | Worked pack, researched and cited                                                                                                                                                                  |
| `07-TRAVEL-SYSTEM.md`               | The journey as a gameplay loop: fifteen stages, four cabins, delays, baggage, retail                                                                                                               |
| `08-EMBASSY-AND-IMMIGRATION.md`     | The documentation simulation, and why it is the most sensitive system here                                                                                                                         |
| `09-SOCIAL-AND-MULTIPLAYER.md`      | Invitations, hosting, group travel, presence across countries, and the home-progression guarantee                                                                                                  |
| `10-ECONOMY-AND-RANKINGS.md`        | Money, local prices, careers, property, eleven leaderboards, anti-cheat                                                                                                                            |
| `11-ADMIN-PANEL.md`                 | Twenty-two areas, roles, and draft → review → publish → rollback                                                                                                                                   |
| `12-WORLD-AREAS.md`                 | Twenty location types, each with a loop                                                                                                                                                            |
| `13-VISUAL-PROGRAMME.md`            | Fifteen surfaces, held to ROOMATE's identity                                                                                                                                                       |
| `14-BEYOND-THE-BRIEF.md`            | Twenty-two systems the founder did not list, ranked                                                                                                                                                |
| `15-GATE-PLAN.md`                   | Gates 2 to 9, each with the eight things the brief demands                                                                                                                                         |
| `16-RISKS.md`                       | Seven honest risks and what to do about each                                                                                                                                                       |
| `17-ADDENDUM-THIRD-BRIEF.md`        | Reconciliation with the founder's third brief (`01-MISSING-SYSTEMS-BRIEF.md`): four new gameplay areas, the living-world AI layer, onboarding, and where these files belong in the wider docs tree |

A note on numbering: `00-FOUNDER-BRIEF.md` and `01-MISSING-SYSTEMS-BRIEF.md`
are the founder's own briefs, placed here by others. This design set is `01`
to `17` plus this index; `01-ARCHITECTURE.md` and `01-MISSING-SYSTEMS-BRIEF.md`
share a number by accident of parallel work.

Read `01`, `15`, `16` and `17` for the decision. Read `02` and one of the worked
packs to judge whether the research standard is real.

## Conventions used throughout

- **Researched** — taken from a named source, with a date. Cited inline.
- **Adapted** — a researched fact changed to make a game work. Says what it
  changed from.
- **Proposal** — invented by this document. Marked as such, every time.
- Money inside the game is always "coins", never a real currency amount.
- No real company, airline, government body, form or visa category is named in
  anything a player can see.
