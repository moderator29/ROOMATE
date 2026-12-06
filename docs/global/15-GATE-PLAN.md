# 15 — The gate plan

**Design only. Gate 1 completes and is approved first.** Every gate below
requires the founder's written approval of the gate before it, and of the
gate's own plan, before any implementation prompt is written.

The brief requires eight things of every stage: scope, dependencies,
technical approach, files and systems affected, acceptance criteria, testing,
regression checks and approval requirements. Each gate below carries all
eight.

---

## The shape of it

| Gate | Name                                            | Length      | First time it is worth money | Risk        |
| ---- | ----------------------------------------------- | ----------- | ---------------------------- | ----------- |
| 1    | **Clean Demo** — in flight                      | —           | no                           | low         |
| 2    | Foundations: identity, persistence, packs       | 8–10 weeks  | no                           | medium      |
| 3    | One second country, end to end                  | 10–12 weeks | no                           | medium      |
| 4    | The travel journey                              | 12–14 weeks | no                           | medium      |
| 5    | Documents and immigration                       | 8–10 weeks  | no                           | **highest** |
| 6    | Social across borders                           | 14–16 weeks | indirectly                   | high        |
| 7    | Economy, property, leaderboards, seasons        | 14–16 weeks | **yes**                      | high        |
| 8    | Admin panel and the content pipeline            | 12–14 weeks | no                           | medium      |
| 9    | Scale to the catalogue: ten open, ninety listed | ongoing     | yes                          | medium      |

Roughly **eighteen to twenty-four months** of a small team from the end of
Gate 1 to Gate 9, excluding the research line, which runs in parallel from
Gate 2 and is the long pole (`03 §7`).

Gates 2 to 5 could be reordered only one way: **3 before 4** is essential
(there must be somewhere to fly to before flying matters), and **8 can be
pulled earlier** if the research team is staffed before the engineering team,
which is a real possibility worth watching for.

---

## Gate 1 — Clean Demo _(in flight, not this document's work)_

The only thing this document adds to Gate 1 is the eight cheap items in
`01 §6`, about one working day in total, none of which changes what the
founder sees. If those eight are not done, Gate 2 is three weeks longer and
carries a migration.

---

## Gate 2 — Foundations

**Scope.** Player identity and persistence; the pack schema, loader and
registry; the `Ruleset` refactor; multi-process Colyseus with Redis; the
place-key addressing scheme; `assetUrl` and CDN delivery. **No new
gameplay.** Flat 3B becomes the home venue of a seed pack and plays
identically.

**Dependencies.** Gate 1 approved. Supabase project. Redis on Railway. A
decision on one coin versus multi-currency (`01 §8`).

**Technical approach.** New packages `packages/packs` and `packages/world`.
Supabase anonymous auth with a `players` table and a `home_state` document.
`RedisPresence` and `RedisDriver` per the Colyseus guidance in `01 §4.9`,
PM2 fork mode, each process publicly addressable. The sim takes a `ruleset`
argument throughout.

**Files and systems affected.** `packages/sim/*` (every entry point gains a
parameter); `packages/content/*` (becomes defaults); `apps/server/src/index.ts`
and `rooms/*`; `apps/client/src/net/*`, `state/profile.ts`,
`scene/Apartment.tsx`; new `packages/packs`, `packages/world`, `tools/packs`.

**Acceptance criteria.**

1. The demo plays identically to approved Gate 1, from a seed pack loaded at
   runtime rather than imported.
2. A player closing the browser and returning keeps their raccoon, name,
   level and home state.
3. Two server processes share matchmaking; a player can join a room created
   on the other process.
4. `tools/packs validate` passes on the seed pack and fails a deliberately
   broken one in CI.
5. First load is no larger than Gate 1's.

**Testing.** Every existing vitest suite green, unchanged in meaning;
determinism tests re-run with the ruleset parameter; a Playwright run of the
full Gate 1 journey; a two-process integration test; a load test of 50
concurrent rooms.

**Regression checks.** Screenshots at all five sizes compared against the
approved Gate 1 set, pixel-diffed. Frame rate on the mid-range Android
profile unchanged. Zero new console warnings. Determinism: the same seed
produces the same house-week before and after.

**Approval.** Founder sees no visible change, so approval is on evidence: the
screenshot diff, the test run and a one-page note. **This is the gate most
likely to be skipped and it must not be.** Everything after it assumes it.

---

## Gate 3 — One second country, end to end

**Scope.** One complete second country pack, researched to `03`, with one
open city, four neighbourhoods, five venue types (`12`, first wave) and a
street scene. A world map and a country card. **No travel yet** — the player
switches between their home and the second country by a placeholder route, so
the destination can be judged on its own.

**Dependencies.** Gate 2. A researched pack. An artist with the kit brief in
`13 §4`.

**Technical approach.** Street room type; the exterior scene; the prop kit
pipeline through the existing glTF-Transform tooling; the two-part pack fetch
(`02 §7`); the city asset bundle with the Cache API and a resumable download.

**Files and systems affected.** `apps/client/src/scene/*` gains exterior
scenes and a neighbourhood loader; `apps/server/src/rooms/` gains `StreetRoom`
and `VenueRoom`; new world map and country card screens; `packages/world`
place graph.

**Acceptance criteria.**

1. A player reaches a second country's street, walks it, enters five venues
   and does something in each.
2. The city bundle downloads inside the budget in `01 §4.12` and the street
   holds 30 fps on the mid-range Android profile with twenty raccoons.
3. The second country's pack passes the validator at `preview`.
4. Nothing in `apps/` or `packages/sim` contains the country's name.

**Testing.** The lint rule in `01 §2` run in CI. Budget check in CI.
Playwright at the five sizes in the new city. A cold-cache and a warm-cache
load timing.

**Regression checks.** The home flat is unchanged; the full Gate 1 journey
still passes; first load has not grown.

**Approval.** This is the gate the founder judges the whole expansion on, so
it should ship with a side-by-side video: the flat, then the second country,
then back.

---

## Gate 4 — The travel journey

**Scope.** All fifteen stages of `07`, four cabins, generated schedules,
booking, refunds, packing, baggage, airport venue, the cabin room, the
arrival moment, ground transport, rewards. **Documents are stubbed** with an
auto-granted placeholder, because Gate 5 owns them.

**Dependencies.** Gates 2 and 3. The airport kit.

**Technical approach.** The travel state machine, server-owned and persisted;
deterministic schedule generation on the existing seeded RNG; the `transit`
room; the flight as the download window.

**Files and systems affected.** `packages/world/src/travel.ts`, `flights.ts`;
`packages/shared/src/protocol.ts` (seven new validated intents);
`apps/server/src/rooms/TransitRoom.ts`, `VenueRoom`; eight new client screens;
`apps/client/src/packs/loader.ts`.

**Acceptance criteria.**

1. A complete first journey takes 12–18 minutes and a repeat 3–5.
2. Every failure state is survivable: missed flight, failed download,
   disconnection mid-flight, delayed bag. Tested explicitly, each one.
3. A 15 MB city downloads fully within the flight on a simulated 4 Mbit/s
   connection.
4. No client-computed value is accepted by the server; verified by a test
   that sends hostile payloads to each new intent.

**Testing.** A state-machine test covering every transition including the
failure edges; a network-throttled download test; a hostile-client test
suite; Playwright of the full journey at the five sizes.

**Regression checks.** Home state byte-identical after a journey, except the
fields a journey may touch — the automated form of the `09 §1` guarantee.
Flat and city both still at frame rate.

**Approval.** Founder plays the journey end to end on a phone.

---

## Gate 5 — Documents and immigration

**Scope.** All of `08`: four venue types, the folder, the photo booth, the
queue, outcomes, stay clocks, extensions, study and work pathways, overstay,
the notice, the deny-list validators.

**Dependencies.** Gate 4. **A legal read before release, not after.**

**Technical approach.** `packages/world/src/documents.ts`, pure and tested,
with the deliberately identity-free signature in `08 §5`. Deny-lists in
`tools/packs`, run in CI.

**Files and systems affected.** `packages/world`, `packages/packs`
(`arrival` section), four venue scenes, five screens, the notice component.

**Acceptance criteria.**

1. A complete folder, fee paid, appointment attended, no overstay is
   **always** granted. Asserted as a property test over the whole input space.
2. `decideApplication` takes no identity input. Asserted by the type
   signature and reviewed explicitly.
3. The deny-list fails a build containing a real visa category name or a real
   government body name. Tested with deliberate violations.
4. The notice appears in all six places in `08 §0`.
5. No screen resembles a real form; confirmed by the legal read.

**Testing.** Property tests on the outcome function; deny-list tests;
screenshot review of every document surface against `08 §4` rule 4.

**Regression checks.** Travel still completes with documents in place; the
stubbed path is removed cleanly; no new text appears in a player screen that
has not been through the twelve-word and tone check.

**Approval.** Founder **and** a legal reader. This is the only gate in the
plan with a non-founder approval requirement, and `16` explains why.

---

## Gate 6 — Social across borders

**Scope.** All of `09`: invitations, hosting and guest permissions, visiting
across packs, group travel, parties, presence with local time, sharding,
festivals from the pack calendars, second homes, and the full safety
apparatus — filter, reporting, blocking, phrase wheel.

**Dependencies.** Gates 2–5. A moderation operating model and at least one
person to run it. Moderation is a _staffing_ dependency, not a code one.

**Acceptance criteria.**

1. The home-progression guarantee holds under every tested interruption.
2. A visitor in a host's flat cannot take, enter or change anything the
   permission model forbids — enforced server-side, tested hostilely.
3. Reporting and blocking work end to end before any cross-border social
   feature is enabled for players.
4. A street shard splits at the soft cap and seats friends together.

**Testing.** Permission tests; a sharding load test; a moderation drill with
a seeded abusive account; presence fan-out load test.

**Regression checks.** Travel, documents and the demo all unaffected. Server
cost per concurrent player measured and recorded.

**Approval.** Founder, plus a signed-off moderation plan. **Do not enable
cross-border social features without someone whose job is to read reports.**

---

## Gate 7 — Economy, property, leaderboards, seasons

**Scope.** All of `10`: price indices live, careers including abroad,
property purchase and letting, the eleven boards, seasons, anti-cheat,
and — if confirmed — the cosmetic and seasonal-pass monetisation.

**Dependencies.** Gates 2–6, and a confirmed answer on monetisation
(`01 §8`, question 5).

**Acceptance criteria.**

1. Every board score is recomputable from an event log.
2. Each board ran a full shadow season before going live (`10 §6`).
3. No purchasable item affects any board, any document outcome or any
   progression. Verified by an audit of the catalogue.
4. The economy simulator in admin area 11 predicts a week of play within a
   stated tolerance before any index is published.

**Testing.** Replay tests on the event log; anti-cheat suite; an economy
long-run simulation over a sim year across three city indices.

**Regression checks.** Existing household economy behaviour in
`packages/sim` unchanged for a single-country player. Determinism intact.

**Approval.** Founder. **This is the first gate that can earn money and
therefore the first with a real cost of being wrong.**

---

## Gate 8 — Admin panel and the content pipeline

**Scope.** All twenty-two areas of `11`, roles, RLS, the diff review, publish
and rollback, the asset pipeline, feature flags and kill switches.

**Dependencies.** Gates 2–7, so there is something to administer. Can be
pulled forward to run alongside Gate 6 if the research team is staffed first,
and that is the single most useful schedule change available.

**Acceptance criteria.**

1. A non-engineer authors a pack from blank to submitted in a day.
2. A publish and a rollback each take under a minute with no engineer.
3. Country-scoped roles are enforced at the database, proven by a test that
   attempts cross-country writes.
4. A kill switch takes a country from `open` to `listed` in one click with no
   deploy.

**Testing.** RLS tests per role; a publish-rollback race test; an authoring
timing trial with a real author.

**Regression checks.** The game continues to run with the admin panel
offline. A publish cannot affect a session in flight.

**Approval.** Founder, plus the person who will actually use it daily.

---

## Gate 9 — Scale to the catalogue

**Scope.** Ten countries at `open`, ninety at `listed` with honest copy.
The research line, the reviewer network, the art pipeline, localisation,
and the operational rhythm of seasons and country-of-the-month.

This is not a gate with an end date. It is the steady state, and its rate is
set by research and art capacity, not by engineering.

**Acceptance criteria per country promoted to `open`.** All eight validator
checks in `02 §5`; a country reviewer's verdict recorded; five venues; the
asset budget met; a Playwright pass at the five sizes; and a frame-rate check
on the mid-range Android profile.

**Approval.** Per country, by a Publisher in the admin panel, with the
founder approving the first three and spot-checking thereafter. The whole
point of Gate 8 is that the founder stops being a bottleneck here.

---

## Two honest answers

**Which gate first makes money?** Gate 7. Nothing before it has anything to
sell that does not damage the game, and selling before the leaderboards are
trustworthy makes them untrustworthy for ever.

**Which gate risks the most?** Gate 5. Not because it is hard — it is the
third-cheapest gate here — but because it is the only one where a mistake
harms someone outside the studio. A player who acts on a visa depiction, a
government body that objects to its name on a cartoon office, a screenshot
that circulates as advice. Gate 6 is second, because the day cross-border
chat opens is the day the game acquires a moderation obligation it cannot put
down.

Everything else can be fixed in a patch.
