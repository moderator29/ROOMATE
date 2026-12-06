# SAVE SYSTEM

What survives a refresh, a reconnection and a release.

---

## 1. Today

Two `localStorage` keys and nothing else.

| Key                  | Owner                              | Shape                                                                                                                                                                                   | Validation                                                                         |
| -------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `roomate.profile.v2` | `apps/client/src/state/profile.ts` | name, `characterId`, `personality`, `created`, `coinsMinor`, `level`, `xp`, settings (volumes, muted, quality, reduced motion), stats (days survived, chores, rent paid, snacks stolen) | zod `persistedSchema` on read; on failure the whole profile falls back to defaults |
| audio settings       | `apps/client/src/audio/bus.ts`     | volumes and mute                                                                                                                                                                        | JSON parse in a try/catch                                                          |

Properties worth keeping:

- **Writes and reads are wrapped in try/catch.** Private browsing on iOS can
  refuse storage outright; the game plays on rather than throwing. That is the
  correct behaviour and it is already there.
- **Money is stored as `coinsMinor`, an integer.** Matches the rule in
  `DATABASE.md` §2.
- **The key is versioned** (`.v2`).

Properties that are wrong:

| Problem                                           | Consequence                                                                                                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A failed parse discards _everything_              | One new required field in a future build wipes a player's name, character and coins. Silently.                                                        |
| No migration path, only a version bump in the key | Every shape change is a data loss event, and `.v2` already implies `.v1` was abandoned.                                                               |
| Two separate keys, written independently          | Audio settings and profile settings can disagree; `profile.settings` already holds volumes too.                                                       |
| Nothing in the flat is saved                      | Needs, clock, household balance, cleanliness, quest state and director state all die on refresh. A player who reloads mid-demo starts the week again. |
| No save on the server                             | Nothing to restore from if the browser is cleared.                                                                                                    |

---

## 2. What a save must contain

Split by owner, because the two halves have different authorities and
different lifetimes.

### Personal (the player's, portable across households and later across countries)

```
identity      name, characterId, personality, createdAt
progression   level, xp, coinsMinor, currency
inventory     item ids and quantities
settings      sound, music, muted, quality, reducedMotion, language
stats         daysSurvived, choresDone, rentPaid, snacksStolen
```

### Shared (the household's, one per flat)

```
seed                 the RNG seed: same seed, same week
clock                day, minuteOfDay
household            balanceMinor, cleanliness, rentPaidThroughDay, choresDone
per-player needs     hunger, energy, hygiene, social, sanity
quests               completed[], failed[]
director             rng state, day, firedToday, lastFiredDay{}
objects              per-object runtime state (dirty, occupied, broken)  [Gate 2]
agents               goal, plan cursor, mood, memory, relationships       [Gate 2]
```

Every one of those already exists as a plain serialisable value in
`packages/sim` — `DirectorState`, `QuestState`, `HouseholdState`, `Needs`,
`SimClock`, `RngState`. **The sim was written so that its state is the save.**
That is the single biggest head start this project has, and nothing added
later may break it: no class instances, no `Map`, no `Date`, no functions in
sim state.

---

## 3. Gate 1: fix the format, keep it local

No server, no database. Three changes:

1. **One key, one envelope.**

   ```ts
   interface SaveEnvelope {
     readonly schema: 3; // integer, bumped only by a migration
     readonly savedAt: string; // ISO, for the player's benefit only
     readonly personal: PersonalSave;
     readonly household: HouseholdSave | null; // null before the first session
   }
   ```

   Key: `roomate.save`. The version lives **in** the envelope, not in the key,
   so a migration can read the old value instead of missing it.

2. **Field-level recovery instead of all-or-nothing.** Parse the envelope,
   then parse each section. A section that fails validation is replaced with
   its default and the rest is kept. A player who loses their quest state
   should not lose their name.

3. **A migration ladder.**

   ```ts
   const MIGRATIONS: Record<number, (v: unknown) => unknown> = {
     2: fromV2, // the current roomate.profile.v2 shape
   };
   ```

   `fromV2` reads the existing key, maps it into `personal`, and deletes the
   old key once the new one is written. Tested with a fixture of the real v2
   payload — a migration without a fixture test is a guess.

Also at Gate 1: **save the household on an interval and on `visibilitychange`,
not on every change.** Every 10 real seconds, plus on hide, plus on the
`pagehide` event. `beforeunload` is unreliable on iOS; `pagehide` is not.

---

## 4. Gate 2: the server owns the save

Once the simulation runs in `HouseRoom` (`MULTIPLAYER.md` §3), a client-side
household save is a lie — it is one tab's opinion. The authority moves:

| Save      | Written by                | Where                                                   | When                                                                                          |
| --------- | ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Personal  | game server, service role | `player`, `inventory_item`                              | on change, debounced to at most once per 5 s per player                                       |
| Household | game server, service role | `household`, `player_state`, `quest_state`, `event_log` | every 30 sim minutes, on every rent day, on the last player leaving, and on graceful shutdown |
| Settings  | client                    | `localStorage` only                                     | immediately; these are device preferences, not game state                                     |
| Ledger    | game server               | `ledger`, append-only                                   | every money movement                                                                          |

The client keeps a **local mirror** of its personal save so the app opens
instantly offline and so a Supabase outage degrades to the Gate 1 behaviour
rather than a blank screen. On reconnect the server's copy wins for anything
in the shared half; for the personal half the server wins on money and
progression, and the client wins on settings.

### Restoring a house

A household is restored by loading the row and **resuming the sim from its
stored state**, not by replaying the week. Replay is attractive because the
sim is deterministic, but it is only safe if every input is also stored; it is
not, and storing them is more expensive than storing the state. Determinism
buys us testing and anti-cheat, not storage.

---

## 5. Autosave, shutdown and crash

| Trigger                    | Behaviour                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Interval                   | Household every 30 sim minutes (about 45 real seconds at the demo clock).                                                                                     |
| Significant moment         | Rent charged, quest completed, event resolved, level gained: write immediately. These are the things a player would be upset to lose.                         |
| Last player leaves         | Final write, then the room disposes.                                                                                                                          |
| `SIGTERM` (Railway deploy) | The existing `gracefullyShutdown` handler flushes every room's save before exiting. **Not implemented today** — the handler exists, the flush does not.       |
| Crash                      | Lose at most 30 sim minutes. Acceptable. The ledger is append-only and written synchronously with money movements, so a crash cannot create or destroy coins. |

---

## 6. Rules

1. Sim state stays plain JSON: no classes, no `Map`, no `Set`, no `Date`.
2. Money in integer minor units, everywhere, always.
3. Every schema version has a migration and a fixture test of the real
   previous payload.
4. A save is validated with zod before it is trusted — from `localStorage`
   _and_ from the database. A row can be stale or hand-edited too.
5. Never silently discard a whole save. Recover what parses, log what did not.
6. The seed is part of the save. Without it the same house would live a
   different week after a restore, and the determinism guarantee is void.
7. No save contains player-visible copy — only ids. Copy lives in
   `packages/content` and must be changeable in a patch.
