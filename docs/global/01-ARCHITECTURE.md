# 01 — Architecture

**Design only. Gate 1, the Clean Demo, completes and is approved before any of
this is built.** Nothing described here exists in the repository today.

---

## 1. What is actually in the repository, as of 2026-12-05

I read the tree rather than the spec. This is what is there.

### `packages/shared` — complete for its job, small

`protocol.ts` holds the wire contract: zod schemas for join options, move,
interact, emote and ping intents; a discriminated union `simEventSchema` for
server→client events; a `NET` constants block (10 Hz tick, 150 ms
interpolation delay, 4 players). `roomCode.ts` mints and validates
four-letter room codes from a curated consonant alphabet with a profanity
deny-list. Both are well written and already carry explicit "extension point"
comments. Nothing global-specific is needed here beyond new message kinds.

### `packages/content` — complete for one flat, and compile-time static

Twelve modules: `characters`, `personalities`, `apartment/types`,
`apartment/flat-3b`, `palette`, `clock`, `needs`, `interactions`, `economy`,
`events`, `speech`, `quests`. Everything is a frozen `const` exported at
module scope. `ApartmentDef` is a genuinely good data shape — rooms, walls
with openings, objects with footprints, verbs, interaction points and tag
anchors — and it generalises to any interior with no change. `ECONOMY` is a
single `as const` object of tuning numbers.

**The constraint this creates:** `apps/server/src/rooms/HouseRoom.ts` does
`import { FLAT_3B, MOVEMENT } from '@roomate/content'` at the top of the file,
and `packages/sim` does the same for `NEEDS`, `ECONOMY`, `CHORES`, `CLOCK` and
`QUEST_COPY`. The tuning is baked into the import graph. A second country
cannot have different rent, different needs decay or a different flat without
either a second build or a change to how the sim reads its numbers. This is
the single most important thing on the "fix it now" list in section 6.

### `packages/sim` — the strongest part of the build

Twelve modules, all pure: seeded mulberry32 RNG with a state-passing API, a
sim clock with no wall-clock reads, needs, collision and obstacle building,
movement, interaction, household economy, an event director, quests and
speech. Every one has a `.test.ts` beside it. The determinism discipline
(no `Math.random`, no `Date.now`) is real and holds. This package is the
reason a global expansion is feasible at all: the rules are already separable
from the world.

### `apps/server` — one room type, no persistence

Express for `/health`, `POST /rooms` (rate-limited per IP) and
`GET /rooms/:code`; a single Colyseus room `house`, defined with
`.filterBy(['code'])`, max 4 clients, 10 Hz tick, per-client message budget
with flood strikes, per-action cooldowns, and a 250-room ceiling. State is
`HouseState { code, players: MapSchema<PlayerState>, fridge }`. `PlayerState`
carries `sessionId`, `name`, `characterId`, position, facing, speed,
`lastSeq`, `level`, `xp`, `isHost`, `connected`.

**The gaps that matter:** there is no database, no account, no `playerId` that
survives a disconnect, and no room type other than `house`. Colyseus runs
single-process with the default in-memory presence and driver. A level and XP
are tracked but nowhere stored.

### `apps/client` — a full shell, one scene

Thirteen screens (boot, title, home, create, settings, shop, inventory, map,
friends, leaderboard, events, stats, profile), a UI kit of about thirty
components with its own token file, a HUD matching the founder's in-game
board, a R3F scene with a prop registry, lighting rig, camera rig and
character rig, a net layer with snapshots and reconciliation, and zustand
stores for router, profile and toasts. Asset paths are string literals
(`/assets/raccoon/boss.glb`) resolved against the Vite public directory.

### Verdict

The repository is in good shape for this expansion. The simulation is pure,
the world is already data, the protocol already anticipates extension, and the
interface already has a map screen and a leaderboard screen with nothing
behind them. What is missing is **persistence, identity, and any mechanism for
loading world data at runtime**. Those three are the whole of Gate 2.

---

## 2. The governing rule

> Shared systems with configurable country data and assets. Never a separate
> game per country.

Stated as an engineering invariant, which is testable:

**No file under `packages/sim`, `apps/server` or `apps/client` may contain the
name of a country, a city, a currency, a language, a dish, a holiday or a
landmark.** A lint rule can enforce this against the pack registry's own list
of proper nouns. If a system needs to behave differently in Japan, the
difference is a number or a string in the Japan pack, and the code reads it
through the same accessor it uses for every other country.

The corollary: anything a country can vary must have a **default**. A pack
that omits a section gets the global default and is marked incomplete in the
admin tool, rather than crashing or needing a code change.

---

## 3. Packages: what changes, what is new

| Package            | Status  | Change                                                                                                                                       |
| ------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared`  | exists  | New message kinds (travel, booking, invitation, presence). New `PlaceKey` type. Protocol version negotiation.                                |
| `packages/content` | exists  | Becomes **global defaults and tuning only**. Flat-3B moves out to being the seed pack's home venue. Copy keys replace inline strings.        |
| `packages/sim`     | exists  | Takes a `Ruleset` argument instead of importing tuning. No other change in kind.                                                             |
| `packages/packs`   | **new** | The Country Pack zod schema, versioning, validation, the provenance types, and a pure loader/merger. No I/O.                                 |
| `packages/world`   | **new** | Place addressing, venue/graph definitions, travel state machine types, the fictional document model. Pure.                                   |
| `apps/server`      | exists  | Room types beyond `house`; Redis presence and driver; Supabase-backed persistence; pack fetch and cache; zod validation of every new intent. |
| `apps/client`      | exists  | Pack provider, world map, travel flow screens, city scenes, asset URL resolution.                                                            |
| `apps/admin`       | **new** | The content panel. Next.js on Vercel, Supabase auth and Postgres. See `11-ADMIN-PANEL.md`.                                                   |
| `tools/packs`      | **new** | CLI: validate, lint, diff, publish, and a provenance report. Runs in CI.                                                                     |

Nothing is deleted. Nothing working is overwritten. `FLAT_3B` survives as the
canonical home venue of the seed pack, loaded through the pack loader rather
than imported — the data is identical, the route to it changes.

---

## 4. The fourteen concerns

### 4.1 Country data

A **Country Pack** is a versioned JSON document plus an asset bundle. It is
authored in the admin panel, validated in CI, published immutably, and fetched
at runtime. Full schema in `02-COUNTRY-PACK-SCHEMA.md`.

```ts
// packages/packs/src/types.ts  (proposal)
export type CountryId = string & { readonly __brand: 'CountryId' }; // 'ng', 'gb', 'jp'

export interface PackRef {
  readonly countryId: CountryId;
  /** Immutable once published: 'ng@3.1.0'. */
  readonly version: string;
  /** Content hash of the JSON, for cache keys and tamper detection. */
  readonly digest: string;
  /** Base URL of the asset bundle for this exact version. */
  readonly assetBase: string;
}
```

Packs are **never** bundled into the client build. The client ships the loader
and the schema; it downloads the pack it needs. This is what keeps the first
load inside 8 MB with a hundred countries in the catalogue.

### 4.2 City and neighbourhood data

Country → City → Neighbourhood → Venue, four levels, addressed by one key.

```ts
// packages/world/src/place.ts  (proposal)
export interface PlaceKey {
  readonly country: CountryId; // 'ng'
  readonly city: string; // 'lagos'
  readonly neighbourhood: string; // 'yaba'
  readonly venue: string; // 'flat-3b'
}
/** 'ng/lagos/yaba/flat-3b' — the Colyseus filter key and the analytics key. */
export function placeKeyString(p: PlaceKey): string;
```

A city carries its own neighbourhoods, a climate band, a price index and a set
of venue slots. A neighbourhood carries a character (density, noise, rent
multiplier, which venue types exist) and a palette override. A venue is an
`ApartmentDef`-shaped interior or an exterior block.

Cities have a **status**: `listed` (visible on the map, not enterable, with
honest copy), `preview` (one venue), `open` (full set). A hundred countries
can exist in the catalogue on day one with ten open. This is how the founder
gets the hundred-destination world map without a hundred finished worlds.

### 4.3 Localisation

Two separate problems, often confused.

**Interface localisation** is the player's chosen language for menus. One
`copy` table keyed by id, `en` complete, others added later; ICU message
format for plurals and numbers; `Intl.NumberFormat` and `Intl.DateTimeFormat`
for everything numeric. The cheap thing to do during Gate 1 is to put every
player-visible string in `packages/content` behind a key. It costs nothing now
and it is a week of work later.

**In-world language** is a country's own languages, greetings and dialogue
flavour, and it is _content, not localisation_. It lives in the pack, it shows
regardless of the player's interface language, and it always appears with a
translation. A raccoon in Lagos greets you in a language the pack names; the
subtitle is in your interface language. Never machine-translate in-world
language: it is a research field with a source.

Right-to-left scripts: the interface must be able to mirror. Deciding that
later is a redesign; declaring the token set direction-aware now is free.

### 4.4 Player identity

Supabase anonymous auth, as the fixed stack already names. One `player` row:
a stable `player_id` (uuid), a display name, a home country, a created date,
a device link. Anonymous accounts can later be upgraded to email without
losing anything.

```ts
// packages/shared/src/identity.ts  (proposal)
export const playerIdSchema = z.uuid();
export interface PlayerIdentity {
  readonly playerId: string; // survives disconnects, devices, countries
  readonly displayName: string;
  readonly homeCountry: CountryId; // set once at character creation
  readonly createdAt: string; // ISO
}
```

`PlayerState.sessionId` stays as the Colyseus seat. `playerId` is added beside
it. **Adding that one field during Gate 1 is the cheapest insurance in this
document**: without it nothing can be saved, and every later system —
progression, invitations, leaderboards, moderation — needs it.

### 4.5 Travel and destination state

A server-owned state machine, one per player, persisted. Never client-owned.

```ts
export type TravelStage =
  | 'at-home'
  | 'invited'
  | 'documents'
  | 'searching'
  | 'booked'
  | 'to-airport'
  | 'check-in'
  | 'security'
  | 'airside'
  | 'boarding'
  | 'in-flight'
  | 'arrival'
  | 'immigration'
  | 'baggage'
  | 'ground'
  | 'arrived';

export interface TravelState {
  readonly stage: TravelStage;
  readonly origin: PlaceKey;
  readonly destination: PlaceKey | null;
  readonly bookingId: string | null;
  /** Sim-clock minute the current stage must finish by, if timed. */
  readonly deadlineAt: number | null;
  /** Everything the player is carrying between countries. */
  readonly manifestId: string | null;
}
```

The stage list is the gameplay loop in `07-TRAVEL-SYSTEM.md`. Each stage is a
place the player stands in and a thing they do, not a form they fill in.

### 4.6 Currency

**Proposal, and a deliberate departure from the obvious reading of the brief.**

ROOMATE should have **one global soft currency**, the coin, and a **per-city
price index**, not a simulation of real exchange rates.

Reasons: real rates move daily and would turn the game into a live financial
feed with a research burden that never ends (the naira moved from roughly
₦1,329 to ₦1,348 per US dollar between September and November 2026 alone —
see `04-PACK-EXAMPLE-NIGERIA.md`); real rates invite real-world arbitrage
readings the game cannot support; and a player who earns in one country and
spends in another must not be punished or enriched by a number nobody in the
studio controls.

What the player sees instead: prices in a city are quoted in coins and
_feel_ local because the price index and the wage index move together. A
country pack declares a `localName` and a `symbol` for flavour — the market
stall sign shows a local-looking price tag — but the ledger is coins. A
"Bureau de Change" venue exists for the _fiction_ of exchange and for an
optional fee-taking minigame, not for an FX model.

If the founder wants true multi-currency, it is buildable: a `Money` type of
`{ amount: bigint, currency: CurrencyId }`, integer minor units, a server-side
rate table published daily by admin. It costs a wallet system, a ledger with
double entry, a rate history, and an anti-arbitrage rule. I would not spend
that before the game has players.

### 4.7 Economy

The existing `packages/sim/src/economy/household.ts` is the model: pure,
clock-driven, replayable. Globalise it by making rent, wages, bills and prices
come from the pack's price index rather than `ECONOMY` constants.

```ts
export interface Ruleset {
  readonly needs: NeedsTuning;
  readonly economy: EconomyTuning; // rent, bills, late fee, wage band
  readonly clock: ClockTuning;
  readonly chores: readonly ChoreDef[];
}
/** Global defaults from @roomate/content, overlaid by the pack. */
export function rulesetFor(pack: CountryPack, city: CityDef): Ruleset;
```

Every sim function gains a `ruleset` parameter. That is the whole change, and
it is mechanical.

### 4.8 Inventory

One inventory per player, global, server-owned, persisted.

```ts
export interface InventoryItem {
  readonly itemId: string; // from the global catalogue
  readonly packOrigin: CountryId; // where it was acquired, for the souvenir case
  readonly qty: number;
  readonly acquiredAt: string;
  readonly bound: boolean; // bound items cannot be traded
}
```

Items are global definitions with pack-supplied skins and names. A "street
snack" item exists once in the catalogue; Lagos, London and Tokyo each give it
a different name, mesh and price. That keeps a hundred countries from
multiplying the item table by a hundred.

Travel interacts with inventory through a **baggage manifest** (`07`): what
you can carry, what goes in the hold, what customs will look at. Items left at
home stay at home and are not lost.

### 4.9 Multiplayer

Keep Colyseus, keep one room per place. The change is the room _types_ and
multi-process scaling.

Colyseus's current scalability guidance (docs.colyseus.io/scalability, read
2026-12-05) is: run several Node processes, each with its own public URL,
behind a load balancer; share matchmaking with `RedisPresence` from
`@colyseus/redis-presence` and `RedisDriver` from `@colyseus/redis-driver`;
PM2 in **fork** mode, not cluster. The proxy approach has not been recommended
since 0.15. That maps cleanly onto Railway with a Redis add-on.

Room types:

| Room      | Capacity | Lifetime                     | Notes                                             |
| --------- | -------- | ---------------------------- | ------------------------------------------------- |
| `home`    | 4–8      | while occupied               | today's `HouseRoom`, generalised to any residence |
| `venue`   | 8–24     | while occupied               | shops, cafés, offices, embassies                  |
| `street`  | 24–40    | persistent per neighbourhood | the shared outdoor space; soft-sharded            |
| `transit` | 4–60     | duration of a flight         | one cabin, one room                               |
| `lobby`   | n/a      | per player                   | presence-only, no scene                           |

**Sharding:** a street room over capacity spawns `street#2`. Friends are kept
together by seating a joining player into the shard where the most of their
friends already are, which is a presence lookup, not a new system.

### 4.10 Invitations

An invitation is a persisted row, not a message. It survives both players
being offline, which is the whole point of inviting someone across time zones.

```ts
export interface Invitation {
  readonly id: string;
  readonly fromPlayerId: string;
  readonly toPlayerId: string;
  readonly place: PlaceKey;
  readonly kind: 'visit' | 'party' | 'stay' | 'group-trip' | 'work' | 'study';
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly status: 'pending' | 'accepted' | 'declined' | 'expired' | 'withdrawn';
  /** The in-fiction letter that the documents stage reads. */
  readonly letterId: string | null;
}
```

Server-authoritative, rate-limited per sender per day, and subject to the
block list before it is ever created. See `09-SOCIAL-AND-MULTIPLAYER.md`.

### 4.11 Flights and bookings

Schedules are **generated, not stored**: a deterministic function of the sim
date and a route's pack-declared frequency, seeded by `seedFromString(route +
date)` using the RNG that already exists in `packages/sim`. That gives every
player the same timetable without a flights table, and it regenerates for any
future date for free.

A **booking** is stored, because it is a commitment.

```ts
export interface Booking {
  readonly id: string;
  readonly playerId: string;
  readonly routeId: string; // 'ng.lagos->gb.london'
  readonly departsAtSimMinute: number;
  readonly cabin: 'economy' | 'premium' | 'business' | 'first';
  readonly pricePaid: number; // coins
  readonly refundable: boolean;
  readonly baggageAllowanceKg: number;
  readonly status: 'held' | 'confirmed' | 'flown' | 'missed' | 'refunded' | 'rebooked';
  readonly carrierId: string; // fictional, from the pack
}
```

Carriers are invented per pack. No real airline is ever named, drawn or
suggested. See `07` and `16`.

### 4.12 World loading

The hard problem on a phone. Three rules.

1. **Nothing country-specific is in the main bundle.** The client ships the
   engine, the UI kit, the raccoons and the loader. First load target stays
   under 8 MB and does not grow with the catalogue.
2. **A pack is fetched in two parts.** The _card_ (≈8 KB: name, cities,
   palette, one thumbnail) is what the world map needs, and all hundred cards
   together are a single ≈400 KB index file, cached. The _body_ (the full
   pack plus the city's asset bundle) is fetched only when the player commits
   to travelling there, and the flight is the loading screen — a two to four
   minute window in which to download a 10–20 MB city, with a real progress
   bar and something to do.
3. **Budgets per city, enforced in CI.** Proposal: ≤ 18 MB total per city
   bundle, ≤ 6 MB of meshes, ≤ 8 MB of KTX2 textures, ≤ 3 MB of audio,
   ≤ 40 draw calls in a street scene, ≤ 150k triangles on screen. A city that
   misses a budget cannot be published. `tools/packs` checks it.

Assets are addressed through one helper so a CDN prefix can be swapped in:

```ts
export function assetUrl(ref: PackRef, path: string): string {
  return `${ref.assetBase}/${path}`; // never a bare string literal in a component
}
```

### 4.13 Content management

Supabase Postgres is the authoring store; published packs are immutable JSON
on a CDN. The flow is draft → review → approval → publish → rollback, with the
publish step writing a new immutable version and flipping a pointer. Rollback
is flipping the pointer back, which is instant and total. Full design in
`11-ADMIN-PANEL.md`.

The key architectural choice: **the game never reads the authoring database.**
It reads published JSON. An admin mistake cannot take the game down mid-edit,
and the game keeps working if the admin panel is offline.

### 4.14 Analytics

PostHog, as the stack already names, with two rules the global layer adds.

- **Place is a dimension on every event.** `country`, `city`, `neighbourhood`,
  `venue`, `packVersion`. Without `packVersion` you cannot tell whether a
  country's retention dropped because of the content or the build.
- **No personal data leaves the game.** A player is a `playerId`, never a
  name. Country of residence is not inferred from an IP for analytics
  purposes; the in-game home country is used.

The metrics that decide whether a country is worth finishing: minutes played
per session in that city, day-7 return rate of players whose home is that
country, completion rate of the travel journey into it, and the proportion of
players who travel there a second time. Those four say more than a download
count.

---

## 5. Server-authority, restated for the global layer

Everything in section 4 is decided by the server. The client sends intents.
Specifically, the client may never decide: that a visa was approved, that a
flight departed, that a booking was paid for, that an item arrived in a
country, that a leaderboard score changed, or where a player is. Every new
intent gets a zod schema in `packages/shared` and is validated before it
reaches the simulation, exactly as `HouseRoom` does today.

The one exception stays the one exception: the local player's predicted
movement.

---

## 6. What Gate 1 must get right NOW

Short and cheap, as asked. Every item is under an hour, none changes what the
founder sees, and each one is a multi-week rewrite if it is skipped.

| #   | Do this during Gate 1                                                                                                           | Cost   | Cost of not doing it                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Add `playerId: string` to `PlayerState` and to `joinOptionsSchema`, generated client-side and stored in `localStorage` for now. | 20 min | Every persisted system later needs a migration and a re-login.                                                                        |
| 2   | Funnel sim tuning through one object. Give each sim entry point a `ruleset` parameter defaulting to the current constants.      | 2 h    | Touching twelve sim modules and their tests later, with determinism to re-prove.                                                      |
| 3   | Add `placeKey: string` to join options and room metadata. Hard-code `'seed/home/flat-3b/flat-3b'` for now.                      | 15 min | The matchmaker keys on `code` only; adding a second dimension later rewrites room creation, the HTTP routes and the client net layer. |
| 4   | Add `schemaVersion: number` and `id` to `ApartmentDef`.                                                                         | 10 min | No way to tell an old venue from a new one when packs start versioning.                                                               |
| 5   | Replace inline player-visible strings in components with keys from `packages/content/src/copy.ts`.                              | 3 h    | Localisation becomes a sweep of every screen, and it is the sweep that introduces bugs.                                               |
| 6   | Call money `coins` everywhere, store it as an integer, and never format it with a hard-coded symbol — use one `formatCoins()`.  | 30 min | A currency symbol baked into thirty components.                                                                                       |
| 7   | Resolve every asset path through `assetUrl()`.                                                                                  | 1 h    | Every mesh and sound reference has to be found and changed to load from a CDN.                                                        |
| 8   | Keep `apps/client` from importing `FLAT_3B` directly — put it behind a `useVenue()` hook that today returns the constant.       | 45 min | The scene is wired to one hard-coded world.                                                                                           |

Total: about one working day. Everything else in this document can wait.

**Explicitly not now:** Supabase, Redis, the admin panel, any second country,
any travel screen, any pack loader. Those are Gate 2 and later. Adding them
during Gate 1 would break the founder's own rule and risk the demo.

---

## 7. What cannot be built in the fixed stack, and the nearest thing that can

Honesty, as asked.

| Wanted                                     | Why it does not fit                                                                                                                                        | Nearest buildable thing                                                                                                                      |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Seamless streaming open-world cities       | Three.js with no physics engine and a 30 fps floor on a 2021 mid-range Android. A streamed city needs an LOD and occlusion pipeline the stack has not got. | Discrete blocks with a short load between them, like the founder's reference 04. A neighbourhood is three to six blocks, each its own scene. |
| Real-time voice chat between countries     | Not in the stack, and moderation across borders is a serious liability (`16`).                                                                             | Emotes, a curated phrase wheel per pack, and text chat with a server-side filter.                                                            |
| True physics for vehicles, crowds, luggage | "No physics engine" is fixed in CLAUDE.md section 7.                                                                                                       | Scripted motion on splines, kinematic colliders, and the existing grid collision. It reads fine at this art scale.                           |
| Hundreds of players in one city scene      | Colyseus state size and the phone's draw-call budget.                                                                                                      | 24–40 per street shard with friend-aware seating (4.9), plus a "busy" crowd of non-networked ambient raccoons.                               |
| Live real-world exchange rates             | A research and operations burden with no end, and no studio control.                                                                                       | One coin plus a per-city price index (4.6).                                                                                                  |

---

## 8. Open questions for the founder

These change what the founder sees and the spec does not settle them.

1. **One coin or true multi-currency?** Section 4.6 recommends one coin. This
   is the biggest single economy decision in the expansion.
2. **How many countries are _open_ at launch?** The recommendation is ten open
   and ninety listed. A hundred open is not reachable (`16`).
3. **Does a player have one home, or can they change it?** Relocation is in
   the brief; whether the _first_ home is permanent changes identity design.
4. **Is travel real-time or compressed?** A compressed six-minute flight is a
   good loading screen. A real-time eleven-hour flight is a different game and
   some players would love it. The design assumes compressed with an opt-in
   "slow travel" mode.
5. **Does the game ever charge money?** The gate plan assumes cosmetics and
   seasonal passes from Gate 7. If it is premium-paid or ad-funded instead,
   Gate 7 changes shape.
