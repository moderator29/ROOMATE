# docs/admin — the ROOMATE administration platform

Written 2026-12-05 by Agent A11 for EBEN STUDIO. **Design only. Nothing in this
folder is built.**

The administration platform is a **later gate in its entirety**. Gate 1, the
Clean Demo — one flat, four raccoons, needs, clock, economy, multiplayer — is in
flight in the source tree right now. It completes and the founder approves it
before a single line of anything described here is written. That is the
founder's own rule 11 in `docs/global/00-FOUNDER-BRIEF.md`, and this folder does
not loosen it.

| File                       | What it settles                                                                                                                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADMIN_MASTER_SPEC.md`     | The twenty-two admin areas, what each does, who may use it, what it reads and writes, and which gate it belongs to. Also the proposed stack. |
| `ROLES_AND_PERMISSIONS.md` | The seven roles and the full capability matrix. The permission, audit and approval model that every other file depends on.                   |
| `COUNTRY_MANAGEMENT.md`    | Creating, researching, editing, publishing and retiring a country and its cities.                                                            |
| `PLAYER_MANAGEMENT.md`     | Accounts, progression, support actions, moderation and the limits on touching a player's save.                                               |
| `ECONOMY_CONTROL.md`       | Prices, wages, rents, sinks and faucets, currency grants, and the two-person rule that guards them.                                          |
| `CONTENT_APPROVAL.md`      | The draft to review to approval to publish to rollback workflow, with states, transitions and who may make each one.                         |
| `ADMIN_USER_GUIDE.md`      | Written for a non-technical administrator. How to do the twelve things people actually do.                                                   |

## Where this sits in the wider documentation

- The product as a whole: `docs/MASTER_GAME_DESIGN.md`
- The global expansion this platform administers: `docs/global/INDEX.md`
- The admin panel's place in the expansion's own design: `docs/global/11-ADMIN-PANEL.md`
- The gate plan that decides when this is built: `docs/global/15-GATE-PLAN.md`
- Technical shape of the services: `docs/technical/`
- Build sequencing and cost: `docs/production/`
- Interface language the admin panel borrows from: `docs/ui-ux/`

## Conventions

- **Proposal** — invented by this document set. Everything here is a proposal.
- British English throughout. No emoji. Plain words.
- The admin panel is a separate web application for staff. It is not part of the
  game client, it does not ship in the player bundle, and no admin code runs on
  a player's device.
