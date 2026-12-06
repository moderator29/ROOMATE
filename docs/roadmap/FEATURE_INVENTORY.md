# Feature inventory

Everything that exists in the repository today, where it lives, and whether a
player can reach it. Built from the code, not from memory. Re-read it before
planning; it goes stale the moment someone lands a feature without adding a row.

## Simulation — `packages/sim`, pure and deterministic

| System                                                | Path        | State                          |
| ----------------------------------------------------- | ----------- | ------------------------------ |
| Clock, day phases                                     | `clock/`    | Done                           |
| Needs: hunger, energy, hygiene, mood                  | `needs/`    | Done                           |
| Interactions and gating                               | `interact/` | Done                           |
| Economy, household balance, rent                      | `economy/`  | Done                           |
| Quests                                                | `quests/`   | Done                           |
| Events and the event director                         | `events/`   | Done                           |
| Speech lines by trigger                               | `speech/`   | Done                           |
| Roommate AI: schedules, utility, reservations, memory | `ai/`       | Done                           |
| Navigation and collision                              | `world/`    | Done, with a reachability test |
| Seeded RNG, movement                                  | `core/`     | Done                           |

## Content — `packages/content`, data and tuning only

Apartment layout, characters and builds, destinations, economy numbers,
events, interactions, needs, personalities, quests, roommate schedules,
speech, the palette, the stage tuning, the type and spacing tokens, and all
player-facing copy behind `t()`.

## Client — `apps/client`

| Area                              | Path                       | Reachable           |
| --------------------------------- | -------------------------- | ------------------- |
| Shell router and 14 screens       | `src/screens/`, `src/app/` | Yes                 |
| The flat, HUD, controls           | `src/game/`, `src/hud/`    | Yes                 |
| 3D scene, lighting, cutaway       | `src/scene/`               | Yes                 |
| Character studio stage            | `src/scene/studio/`        | Yes                 |
| Networking, join gate, nameplates | `src/net/`                 | Only via `net.html` |
| Audio bus, nine generated sounds  | `src/audio/`               | Yes                 |
| Design tokens and primitives      | `src/styles/`, `src/ui/`   | Yes                 |

## Server — `apps/server`

Colyseus room, zod validation on every message, room codes, rate limiting,
origin checks on the websocket upgrade and the matchmaking route, trust-proxy
hop count, reconnection window, host crown, fridge state.

## Not built

Persistence of any kind, accounts, a second location, shops that transact,
real friends, anything outside one in-game week.
