# 11 — The administrative control panel

**Design only. Gate 1 completes and is approved first.**

---

## 1. What it is for

One sentence: **the panel is how a hundred countries become an authoring job
instead of an engineering job.**

If adding a city requires a pull request, a hundred countries is impossible.
If adding a city is a form, a reviewer and a publish button, it is a staffing
question. Everything below follows from that.

---

## 2. The stack, proposed honestly

The repository already uses Vercel for the client and Supabase is named in
the fixed stack for a later stage. So:

| Layer            | Choice                                                                    | Why                                                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App              | **Next.js on Vercel**, a new workspace package `apps/admin`               | Already the deploy target; same pnpm monorepo; can import `packages/packs` so the panel validates with the _same_ zod schema the game parses with. That shared schema is the single most valuable property of this choice |
| Auth             | **Supabase Auth**, email with enforced MFA for publishers                 | Already in the stack. No new vendor                                                                                                                                                                                       |
| Data             | **Supabase Postgres** with row-level security                             | Already in the stack. RLS is how country-scoped roles are enforced at the database, not in application code                                                                                                               |
| Published output | **Immutable JSON on a CDN** — Supabase Storage or Vercel Blob             | The game never reads the authoring database (`01 §4.13`)                                                                                                                                                                  |
| Asset pipeline   | The existing `tools/` glTF-Transform and sharp setup, run in CI on upload | Already built and already proven for the raccoons                                                                                                                                                                         |
| Audit log        | An append-only Postgres table, no update or delete grant to anyone        | Cheap, and the only way a rollback is trustworthy                                                                                                                                                                         |

**No new vendor, no new framework, no CMS product.** A headless CMS was the
obvious alternative and it is the wrong one here: the pack schema is deep,
strongly typed, and has validation rules (`02 §5`) that no off-the-shelf CMS
will express. Writing the forms against our own zod schema is less work than
fighting a CMS's model, and it keeps one source of truth for the shape.

Cost estimate: 10–14 weeks for the full twenty-two areas, and it is the
highest-leverage engineering in the expansion.

---

## 3. Roles and scoping

Five roles. Scope is global or a list of countries.

| Role          | Can                                                                                                      | Cannot                           |
| ------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **Viewer**    | Read everything in scope, export                                                                         | Change anything                  |
| **Author**    | Create and edit drafts in scope; upload assets; run validation                                           | Approve, publish, touch players  |
| **Reviewer**  | Everything an Author can, plus approve or reject a draft in scope, and record a country-reviewer verdict | Publish                          |
| **Publisher** | Publish an approved draft in scope; roll back; schedule                                                  | Change roles; edit audit history |
| **Owner**     | Everything, including roles, feature flags and emergency controls                                        | Edit the audit log (nobody can)  |

**Country scoping is real, not cosmetic.** A reviewer for Nigeria can approve
the Nigeria pack and nothing else. It is enforced by Postgres row-level
security keyed on the row's `country_id` against the user's grants, so an
application bug cannot widen it.

**Separation of duties is enforced:** the person who authored a draft cannot
be the person who approves it, and approval and publication are different
rights. That is the control that makes "we approved this" mean something.

---

## 4. The workflow

```
  draft ──submit──→ in-review ──approve──→ approved ──publish──→ live
    ↑                   │                     │                    │
    └───── reject ──────┘                     └──── schedule ──────┤
                                                                   │
                                     rollback (pointer flip) ──────┘
```

| Step         | What happens                                                                                                                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Draft**    | Edited freely. Validation runs on every save and shows failures inline, but does not block saving — a half-written pack is a normal state                                                       |
| **Submit**   | Full validation must pass, including the eight checks in `02 §5`. A draft that fails cannot be submitted                                                                                        |
| **Review**   | A reviewer sees a **diff against live**, not a form. Field-level comments. Approve, approve-with-comment, or reject with a reason                                                               |
| **Approve**  | Freezes the draft. Any further edit returns it to draft and clears the approval                                                                                                                 |
| **Publish**  | Writes a new immutable version to the CDN and flips one pointer in `registry.json`. Takes seconds. The game picks it up on next pack load; running sessions keep their pinned version (`02 §6`) |
| **Schedule** | A publish set to a time, for a festival or a season start                                                                                                                                       |
| **Rollback** | Flips the pointer back to any previous version, with one click and a confirmation naming the version. Because nothing is overwritten, rollback cannot fail or race a download                   |

**Rollback is the feature that makes everything else safe to use.** A
publisher who knows they can undo in five seconds will publish; one who does
not will escalate every change to an engineer.

---

## 5. The twenty-two areas

| #   | Area                                | What it does                                                                                                        | Risk                                                             |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | **Countries**                       | Create, edit identity, set status listed/preview/open, retire                                                       | High — status changes what players can reach                     |
| 2   | **Cities**                          | Per country: add, set status, climate, indices, map pin                                                             | High                                                             |
| 3   | **Neighbourhoods**                  | Character, density, rent multiplier, venue list, palette                                                            | Medium                                                           |
| 4   | **Venues**                          | Interior layouts (the `ApartmentDef` shape), object placement, interaction points                                   | Medium                                                           |
| 5   | **Country Packs**                   | The nineteen-section editor, with the provenance box on every field                                                 | High                                                             |
| 6   | **Pack versions**                   | History, diff, pin, publish, roll back                                                                              | Critical                                                         |
| 7   | **Provenance and research**         | Open questions, confidence summary, stale-source report, reviewer assignments                                       | Medium — this is the research manager's home screen              |
| 8   | **Localisation**                    | Interface strings by key and locale; coverage report; missing-key alarm                                             | Medium                                                           |
| 9   | **Assets**                          | Upload, compress, preview in 3D, licence and author, budget meter per city                                          | Medium                                                           |
| 10  | **Item catalogue**                  | Global items and their per-pack skins, names and prices                                                             | Medium                                                           |
| 11  | **Economy tuning**                  | Global defaults and per-city indices; a simulator that shows the effect on a week of play before publishing         | **Critical** — a wrong number here breaks every player's economy |
| 12  | **Jobs and careers**                | Ladders, tiers, entry requirements, pay bands                                                                       | Medium                                                           |
| 13  | **Events and festivals**            | Calendar entries bound to event templates; schedule, preview, cancel                                                | Medium                                                           |
| 14  | **Routes and carriers**             | Which countries connect, frequency, invented carriers and their personalities                                       | Medium                                                           |
| 15  | **Documents**                       | The fictional document types per pack, the question pools. **Carries the §0 notice from `08` on the screen itself** | **Critical** — legal exposure                                    |
| 16  | **Quests and copy**                 | Quest definitions, all player-facing text, with a twelve-word checker                                               | Medium                                                           |
| 17  | **Leaderboards and seasons**        | Board configuration, season scheduling, extend a live season, freeze a board                                        | High                                                             |
| 18  | **Players**                         | Look up by id, see state, restore lost progress, grant a compensation item                                          | **Critical** — and the most abusable screen in the panel         |
| 19  | **Moderation**                      | Report queue, context snapshots, actions, appeals, the chat filter word lists per language                          | **Critical**                                                     |
| 20  | **Roles and access**                | Who can do what, where. Owner only                                                                                  | **Critical**                                                     |
| 21  | **Feature flags and kill switches** | Turn a system off globally or per country without a deploy: travel, documents, chat, a leaderboard, a whole country | **Critical**, and the most valuable screen on a bad day          |
| 22  | **Analytics and health**            | Per-country play, retention, journey completion, error rate, asset budget compliance, pack version distribution     | Low                                                              |

### Controls on the critical screens

- Areas 11, 15, 17, 18, 19, 20, 21 require **MFA re-authentication** at the
  moment of action, not just at login.
- Areas 18 and 19 log the **reason** for every action as a required free-text
  field, and the actor cannot edit it afterwards.
- Area 11 has a **dry-run simulator**: change a number, see the effect on a
  simulated week of a typical player's finances, before publishing. The
  economy is the easiest thing in this game to destroy by accident.
- Area 21's kill switches are the operational answer to most of `16-RISKS.md`.
  If a country's content turns out to be wrong, it goes to `listed` in one
  click and stops being reachable without a deploy or a rollback.

---

## 6. What the panel must make easy, by design

The panel succeeds or fails on four workflows. Everything else is secondary.

1. **Author a country pack from blank to submitted in a day.** Nineteen
   sections, a progress meter, a provenance box beside every field with the
   source fields required before save, and a live validation panel listing
   exactly what is still missing.
2. **Review a diff, not a form.** A reviewer should see what changed against
   live, comment at field level, and approve a section at a time.
3. **Publish and roll back without asking an engineer.** One click each.
4. **Turn something off right now.** The kill switch is one screen deep from
   the home page.

Explicitly _not_ a goal: making the panel pretty. It is an internal tool.
Give it the game's tokens so it is not ugly, and spend the time on the diff
view.

---

## 7. What the panel deliberately cannot do

- **It cannot write to a running game session.** Publishing changes future
  loads, never the state of a player who is mid-journey.
- **It cannot grant coins in bulk**, only compensation items from a small
  catalogue, logged and rate-limited.
- **It cannot delete an audit record**, ever, by anyone.
- **It cannot duplicate a country pack** (`03 §5.5`). There is no button, and
  that is deliberate friction against the hundred-flags failure.
- **It cannot read a player's chat history except on an open report**, and
  only the messages attached to that report.
