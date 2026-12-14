# Backend–frontend parity

**Kept by Lane 9.** First walk: 14 December 2026, late night, at `claude/audit-2026-12-09`
b493cc6, plus the cloud branches fetched the same hour.

The founder: _"update all frontend part to update to date same as backend"_
(`docs/refs/chat-prompts/2026-12-14-load-more-work-frontend-matches-backend.md`). The rule
is in `docs/LANES.md`, "Deep queues, and the frontend keeps up with the backend": a
backend feature is done only when a player can see and use it in the running game, on the
new look, with its prompt, feedback, sound, loading, empty and error states.

## How this was walked

Every module in each of these was read and matched against the client:

- `packages/sim/src`;
- `apps/server/src`;
- `packages/content/src`;
- `supabase/migrations`.

For each module, every exported function and constant was searched for in
`apps/client/src` (tests left out). Hits only in `dev/`, `perf/`, `world/preview/` or a
harness count as **dev only**.

Reachability was traced from `app/Router.tsx` and its callers:

- the Home menu (`screens/navigation.tsx`);
- the pause way map (`screens/pause/wayBindings.ts`);
- the phone (`hud/phone/Phone.tsx`);
- the world itself (`game/FlatGame.tsx`, `world/StreetScene.tsx`).

Every routed screen is reachable in normal play from at least one of these. The new-look
column comes from `docs/design/FRONTEND-INVENTORY.md`, where **no row is New yet**.

The cloud branches were read with `git log` and `git diff` against this merge.

**Status key**

- **Surfaced:** a player can reach and use it in normal play. The new-look column says how
  far it is from done.
- **Partial:** some of it is surfaced and some is not. The next item names the missing
  part.
- **Hidden:** built and tested in the backend, with no player surface at all.
- **Dev only:** visible only on a developer page or harness.
- **Internal:** engine plumbing with no surface of its own; its effect shows through
  another row.
- **Unmerged:** on a cloud branch, not yet in `claude/audit-2026-12-09`.
- **Ruling:** waits for the founder.

**New look** uses the inventory's words: Old, v2 kit, New, plus "—" where no surface
exists.

---

## 1. The sim: `packages/sim/src`

| System                                                                         | Backend                                                                                     | Player surface                                                                                                | Reachable                | New look                 | Owner                                         | Status                                                             | Next item                                                                                                                                        |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------ | --------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Activities: sessions, skill, practice                                          | `activity/session.ts`, `skill.ts`                                                           | `state/activity.ts` books, pays and collects, but **no component imports it**. Only `state/wipe.ts` reads it. | No                       | —                        | Lane 18 (`ACTIVITIES.md`), screens L36        | **Hidden**                                                         | An activity card (book, pay, under way, collect) and a skill line in Profile, wired to `useActivity`                                             |
| Activity stations, the parachute jump                                          | `activity/station.ts`, `parachute.ts`, content `activity/stations.ts`                       | none                                                                                                          | No                       | —                        | Lane 18                                       | **Hidden**                                                         | A station prompt in the world for each content station, starting with one; the jump as its first run                                             |
| Roommate minds: decide, greet, respond, memory, reason, standing               | `ai/*.ts`                                                                                   | Pair chips, roommate panel, action prompt, remarks                                                            | Yes                      | v2 kit (3.9), Old (3.12) | Lane 3 (behaviour), L5 (HUD)                  | Surfaced                                                           | Show standing changes as a reaction mark (inventory 3.16), so the number is felt                                                                 |
| Roommate schedules and staging                                                 | `ai/schedule.ts`, `ai/staging.ts`, `ai/navigate.ts`                                         | no client reader                                                                                              | —                        | —                        | Lane 3                                        | **Hidden**                                                         | Decide whether the flat uses them. If so, show "where is X" on the roommate panel. If not, record them as unused                                 |
| Crowd: motion, weather, spacing                                                | `ai/crowd/crowd.ts`, `weather.ts`, `routine.ts`                                             | City life on the street                                                                                       | Yes                      | — (world)                | Lane 17                                       | Surfaced                                                           | —                                                                                                                                                |
| Crowd: citizens and errands                                                    | `ai/crowd/citizens.ts`, `errands.ts`, `ground.ts`                                           | no client reader                                                                                              | —                        | —                        | Lane 17                                       | **Hidden**                                                         | Townsfolk run their errands visibly: enter a shop, queue, leave with a bag                                                                       |
| Seat reservations                                                              | `ai/reservations.ts`                                                                        | Crowd, tags, server `rooms/reservations.ts`                                                                   | Yes                      | —                        | Lane 1                                        | Surfaced                                                           | —                                                                                                                                                |
| People at work: rota and audit                                                 | `atwork/rota.ts`, `audit.ts`, content `atwork/*`                                            | none                                                                                                          | No                       | —                        | Lane 22                                       | **Hidden**                                                         | Staff appear by rota at each venue counter. "Who's on" goes on the counter panel (3.22)                                                          |
| Sim clock                                                                      | `clock/clock.ts`, `stepper.ts`                                                              | Clock pill, phone, trail                                                                                      | Yes                      | v2 kit (3.2)             | L5                                            | Surfaced. Saved by `state/flatSave.ts`, so R-21 and W-09 are built | —                                                                                                                                                |
| Calendar (day, date, season)                                                   | `clock/calendar.ts`                                                                         | Server only: the house room publishes `state.calendar`, and **no client reads it**                            | No                       | —                        | Lane 5 (world calendar, `LANES.md` Lane 5 §4) | **Hidden**                                                         | A date and day line on the clock pill's sheet and the phone lock screen, read from `state.calendar` online and the flat save offline             |
| Containers and shelves                                                         | `containers/shelf.ts`                                                                       | Fridge and cupboard contents                                                                                  | Yes                      | — (world)                | Lane 7                                        | Surfaced                                                           | —                                                                                                                                                |
| Copilot knowledge: answer, suggest, places, questions                          | `copilot/*`, content `copilot/*`                                                            | none (inventory 4.5: not built)                                                                               | No                       | —                        | Lane 24                                       | **Hidden**                                                         | The Nosy sheet and confirm card in the HUD slot (3.5), answering from `copilot/answer.ts` offline before the API route lands                     |
| Movement, RNG                                                                  | `core/*`                                                                                    | Player movement                                                                                               | Yes                      | —                        | Lane 3                                        | Internal                                                           | —                                                                                                                                                |
| Wallet, household, banking, goals, history, safety                             | `economy/*`                                                                                 | Jar, Trail, Stash, Send, Ask, coin pill                                                                       | Yes                      | Old (6.1, 6.2)           | L36 (screens), content L4                     | Surfaced                                                           | —                                                                                                                                                |
| Bill split                                                                     | `economy/split.ts`                                                                          | no client reader                                                                                              | No                       | —                        | L36 with L4                                   | **Hidden**                                                         | A "split it" step on the bill sheet: who owes what, sent as asks                                                                                 |
| Event director                                                                 | `events/director.ts`                                                                        | Event sheet, alert card                                                                                       | Yes                      | Old (3.14)               | L5                                            | Surfaced                                                           | —                                                                                                                                                |
| Nightlife: programme, entry, occupancy, bar, tickets, time                     | `events/night/*`, content `nightlife/*`, server `buyTicket`                                 | none. The box office runs on the server, and the client never sends `buyTicket`                               | No                       | —                        | Lane 13 (rules), L36 (screens)                | **Hidden**                                                         | A box-office sheet (tonight's programme, price, sold-out state), a ticket in Papers, the door check at entry, and the bar menu                   |
| Flights: schedule                                                              | `flight/schedule.ts`                                                                        | Departure board at the venue counters                                                                         | Yes, in the street scene | Old (3.22)               | Lane 1                                        | **Partial**                                                        | Buy a ticket (`flight/ticket.ts` is unused): a ticket sheet, a boarding pass in Papers, gate time on the clock                                   |
| Mend care                                                                      | `hospital/care.ts`                                                                          | Mend visit                                                                                                    | Yes                      | v2 kit (3.23)            | Lane 1                                        | Surfaced                                                           | —                                                                                                                                                |
| Collapse and pharmacy                                                          | `hospital/collapse.ts`, `pharmacy.ts`                                                       | none                                                                                                          | No                       | —                        | Lane 1                                        | **Hidden**                                                         | Collapse: a fade, the ambulance, waking at the Mend. Pharmacy: a counter that fills the Mend's prescription                                      |
| Humour, speech                                                                 | `humour/*`, `speech/*`                                                                      | Remarks, speech bubbles                                                                                       | Yes                      | Old (3.18)               | L5                                            | Surfaced                                                           | —                                                                                                                                                |
| Interaction: approach, feet, gesture, pair, rest, targets                      | `interact/*`                                                                                | Action prompt, tags, pair chips. The footwear filter runs through `feetOf`                                    | Yes                      | v2 kit / Old             | L5, Lane 3                                    | Surfaced                                                           | —                                                                                                                                                |
| Items: owned, placement, purchase, use                                         | `items/*`                                                                                   | Inventory, shop, pockets, placing                                                                             | Yes                      | Old (6.3, 6.4)           | L36                                           | Surfaced                                                           | —                                                                                                                                                |
| Journey: confront, eviction, aspirations                                       | `journey/*`                                                                                 | Confrontation, journey card                                                                                   | Yes                      | Old (3.24, 7.2)          | L5, L36                                       | Surfaced                                                           | Eviction runs in `localGame.ts`. Check it has its own warning and final card, and is not only an alert                                           |
| Larder: kitchen, cooking, spoilage, list                                       | `larder/*`                                                                                  | Larder: buy, cook                                                                                             | Yes                      | Old (6.6)                | L36                                           | Surfaced                                                           | —                                                                                                                                                |
| Eating                                                                         | `larder/eating.ts`                                                                          | no client reader                                                                                              | —                        | —                        | L36                                           | **Hidden**                                                         | Confirm that eating goes through it. If it does not, route the eat action through it so portions and fullness show                               |
| Life: bills, burden, drift, night, risk, spells                                | `life/*`                                                                                    | Life screen: well, night, spells                                                                              | Yes                      | Old (6.7)                | L36                                           | Surfaced                                                           | —                                                                                                                                                |
| Navigation: discovery, opening hours                                           | `navigation/discover.ts`, `hours.ts`                                                        | Counter prompt and panel show hours; discovery in boot and pause                                              | Yes                      | Old (3.22)               | L15, L36                                      | Surfaced                                                           | —                                                                                                                                                |
| Navigation: the destination registry (search, nearest-first, distance, checks) | `navigation/registry.ts`, `places.ts`, `distance.ts`, `check.ts`, content `destinations.ts` | **The map does not read it.** Only `screens/transit/rides.ts` reads `KERB_DESTINATIONS`                       | No                       | —                        | Lane 15 (rules), L36 (map screen)             | **Partial**                                                        | `MapScreen` reads the registry: search box, nearest-first list, the founder's eight filters, real distances, open or shut (`docs/design/MAP.md`) |
| Needs                                                                          | `needs/*`                                                                                   | Status chip, needs panel                                                                                      | Yes                      | v2 kit, Old (3.11)       | L5                                            | Surfaced                                                           | —                                                                                                                                                |
| The cat: behaviour, grievance, jobs, upkeep                                    | `pet/*`, content `pet/*`                                                                    | none                                                                                                          | No                       | —                        | Unassigned (`PET.md` waits for his ruling)    | **Ruling**                                                         | Founder ruling on `PET.md`, then an owner                                                                                                        |
| Papers, progress, levels, streaks, wrap                                        | `profile/*`                                                                                 | Den, Mileposts, Lights Out. The streak shows in the Den                                                       | Yes                      | Old (5.3, 5.4)           | L35                                           | Surfaced                                                           | A streak chip on the day recap (5.6) the morning it grows, so it is seen without opening the Den                                                 |
| Quests                                                                         | `quests/*`                                                                                  | Quest chip, pause cards                                                                                       | Yes                      | v2 kit (3.3)             | L5                                            | Surfaced                                                           | —                                                                                                                                                |
| Character spin                                                                 | `spin/draw.ts`, content `spin/*`                                                            | none                                                                                                          | No                       | —                        | Unassigned (`SPIN.md` is a proposal)          | **Ruling**                                                         | Founder ruling on `SPIN.md`                                                                                                                      |
| Story missions                                                                 | `story/missions.ts`                                                                         | Story card, sheet, stage                                                                                      | Yes                      | Old (8.x)                | Lane 8                                        | Surfaced                                                           | —                                                                                                                                                |
| Driving, fares, owning, rides, timetable, traffic                              | `transit/*.ts`                                                                              | Kerb, Forecourt, drive prompt, traffic                                                                        | Yes                      | Old (7.3, 7.4)           | L36, Lane 12                                  | Surfaced                                                           | —                                                                                                                                                |
| Tailway rail: board, fares, gates, planner, timetable, tickets, vehicles       | `transit/network/*`, content `rail/*`                                                       | none                                                                                                          | No                       | —                        | Lane 14 (rules), L36 (screens)                | **Hidden**                                                         | Station board, ticket machine, gate, and a planner card on the travel sheet that offers the train when it connects                               |
| Travel: arrival, journey, story                                                | `travel/*`                                                                                  | Map travel, story runs                                                                                        | Yes                      | Old (7.2)                | L36                                           | Surfaced                                                           | —                                                                                                                                                |
| Wardrobe outfits                                                               | `wardrobe/outfit.ts`                                                                        | Outfit rail                                                                                                   | Yes                      | Old (2.3)                | L35                                           | Surfaced                                                           | —                                                                                                                                                |
| Work: roster, shifts, standing                                                 | `work/*`                                                                                    | Work: jobs, shift run, pay slip                                                                               | Yes                      | Old (6.5)                | L36                                           | Surfaced                                                           | —                                                                                                                                                |
| World: collision, discovery, obstacles                                         | `world/*`                                                                                   | Map discoveries, walls                                                                                        | Yes                      | —                        | Lane 6, Lane 15                               | Surfaced, partly internal                                          | —                                                                                                                                                |

## 2. The server: `apps/server/src`

| Room or intent                                                                                   | File                                 | Client sender or reader                   | Reachable        | Owner                 | Status              | Next item                                                                                                       |
| ------------------------------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------- | ---------------- | --------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `move`, `pose`, `interact`, `emote`, `reach`, `ping`                                             | `rooms/HouseRoom.ts`, `pose.ts`      | `net/connection.ts`                       | Yes, online play | Lane 4                | Surfaced            | —                                                                                                               |
| `chat`, `say`, `chatPrefs`, `mute`, `report`, `voiceStart`, `voiceChunk`, `liveMic`, `rtcSignal` | `rooms/chat.ts`, `HouseRoom.ts`      | `hud/chat/*`                              | Yes              | Lane 4                | Surfaced, Old (4.4) | —                                                                                                               |
| `gift`, `coinSend`                                                                               | `rooms/social.ts`, `coin.ts`         | Person panel, send-coin sheet             | Yes              | Lane 4                | Surfaced, Old       | —                                                                                                               |
| `buyTicket`, with `ticketBought` and `ticketRefused` back                                        | `rooms/nightTickets.ts`              | **none**                                  | No               | Lane 13, L36          | **Hidden**          | Send `buyTicket` from the box-office sheet (row in §1). Show the refusal reasons as friendly lines with a retry |
| `buyVehicle`, with `vehicleBought` and `vehicleRefused` back                                     | `HouseRoom.ts`, PlaceRoom tests      | **none**. The Forecourt buys offline only | Online: no       | Lane 12, Lane 30, L36 | **Partial**         | Online, the Forecourt sends `buyVehicle` and waits for the server's answer before showing the key               |
| `state.calendar`                                                                                 | `HouseRoom.ts`, `schema.ts`          | none                                      | No               | Lane 5                | **Hidden**          | See the calendar row in §1                                                                                      |
| Seat reservations                                                                                | `rooms/reservations.ts`              | Crowd and tags                            | Yes              | Lane 1                | Surfaced            | —                                                                                                               |
| Place rooms (presence, coin results)                                                             | `rooms/PlaceRoom.ts`                 | `net/play/*`                              | Yes              | Lane 4                | Surfaced            | —                                                                                                               |
| Copilot route                                                                                    | not on the server yet (`COPILOT.md`) | —                                         | No               | Lane 24               | **Not built**       | The zod-checked, rate-limited route with `ANTHROPIC_API_KEY` from the environment                               |

## 3. Content: `packages/content/src`

Only the sets with a gap or a question are listed. Every other set is read by the
surfaced rows above:

- apartment, building, buyables and the catalogue (through `buyables.ts`);
- character, city, larder, life, money, needs, profile, quests;
- shop, social, story, transit, wardrobe, wearables, work;
- and the rest of the small sets.

| Data set                                                                                                                                              | Who reads it                                                                  | Owner                    | Status              | Next item                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `brands/*`: the brand bible (food, shops, night, leisure, makers, independents, rivals, the mark pipeline). Includes **opening hours** in `schema.ts` | Nothing in the client or the server. Counter hours come from `city/venues.ts` | Lane 11                  | **Hidden**          | Venues take their name, sign, menu, staff and opening hours from the brand record. The counter panel shows the brand's hours |
| `nightlife/*`: quarter, venues, programme                                                                                                             | Server only (`nightTickets.ts`)                                               | Lane 13                  | **Hidden**          | Read by the box office and by the quarter's signs                                                                            |
| `rail/*`: network, fares, show, copy                                                                                                                  | Nothing                                                                       | Lane 14                  | **Hidden**          | Read by the station board and the ticket machine                                                                             |
| `copilot/*`: actions, controls, topics, tuning, voice                                                                                                 | Nothing                                                                       | Lane 24                  | **Hidden**          | Read by the Nosy sheet                                                                                                       |
| `activity/stations.ts`                                                                                                                                | Nothing                                                                       | Lane 18                  | **Hidden**          | See the activities rows in §1                                                                                                |
| `atwork/*`: duties, workers, workplaces                                                                                                               | Nothing                                                                       | Lane 22                  | **Hidden**          | See the rota row in §1                                                                                                       |
| `pet/*`, `spin/*`                                                                                                                                     | Nothing                                                                       | Unassigned               | **Ruling**          | His rulings on `PET.md` and `SPIN.md`                                                                                        |
| `destinations.ts`                                                                                                                                     | Only `KERB_DESTINATIONS`, through `screens/transit/rides.ts`                  | Lane 15                  | **Partial**         | See the registry row in §1                                                                                                   |
| `journey/achievements.ts`                                                                                                                             | Nothing                                                                       | Lane 4                   | **Hidden**          | Show them with the Mileposts (5.4). Write earned ones to `profile_achievements` when signed in (§4)                          |
| `footwear.ts`                                                                                                                                         | The sim (`interact/feet.ts`) filters options by what is on the feet           | Lane 3                   | Surfaced (indirect) | —                                                                                                                            |
| `tabs.ts`, `staging.ts`, `city/social-venue.ts`, `city/grocer.ts`, `building/number-14.ts`, `life/laid-in.ts`                                         | Nothing found in the client or server                                         | Lane 6 (dead-code check) | Unknown             | The owner confirms each one is used or removes it, per `CLAUDE.md` §8                                                        |
| `*/copy.ts` not read: `pause`, `net`, `social`, `journey`, `work`, `life`, `rail`                                                                     | Nothing by exported name. The strings may be read by key                      | Lane 5 (copy)            | Unknown             | Confirm through the i18n path, or remove                                                                                     |
| `perf/budgets.ts`, `perf/vehicleBudgets.ts`                                                                                                           | `tools/perf`                                                                  | Lane 23                  | Internal (tooling)  | —                                                                                                                            |

## 4. The database: `supabase/migrations`

| Table or function                                                                                     | Client reader                                                                        | Reachable       | Owner                                              | Status                            | Next item                                                                                                         |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------- | -------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `profiles`, `handle_new_user`                                                                         | `auth/session.ts`                                                                    | Yes, on sign-in | L35 (account)                                      | Surfaced, Old (1.6)               | —                                                                                                                 |
| `wallets`, `ledger`, `notifications`, `shop_items`, `inventory`, `buy_item`, `sell_item`, `send_coin` | `lib/economy.ts`, `lib/wallet.ts`; Jar, live shop, Events (notices), send-coin sheet | Yes, signed in  | L36                                                | Surfaced, Old (6.1, 6.2, 6.8)     | —                                                                                                                 |
| `save_states`                                                                                         | Nothing. The game saves locally (`state/flatSave.ts`, `storySave.ts`, `things.ts`)   | No              | Lane 6 (data), L35 ("saved to your account" state) | **Hidden**                        | A signed-in player's local saves sync to `save_states`, with a "saved" mark, a conflict card and an offline state |
| `households`, `household_members`, `invites`, `seat_household_owner`, `is_household_member`           | Nothing. Friends and the household are local content                                 | No              | Lane 4                                             | **Hidden**                        | Invite a friend into your household from Friends (6.8): send, accept, leave, all with states                      |
| `friendships`                                                                                         | Nothing                                                                              | No              | Lane 4                                             | **Hidden**                        | The Friends screen reads and writes real friendships when signed in                                               |
| `memories`                                                                                            | Nothing                                                                              | No              | Lane 4 with Lane 8                                 | **Hidden**                        | Decide its use (shared moments, photos). Then a memories strip on the Profile                                     |
| `achievements`, `profile_achievements`                                                                | Nothing                                                                              | No              | Lane 4                                             | **Hidden**                        | See `journey/achievements.ts` in §3                                                                               |
| `events` (table)                                                                                      | Nothing. The Events screen reads `content/events.ts`                                 | No              | Lane 4                                             | **Hidden**                        | Live events from the table override content when signed in                                                        |
| `economy_settings`, `open_wallet_for_profile`, `touch_updated_at`                                     | Database internal                                                                    | —               | Lane 6                                             | Internal                          | —                                                                                                                 |
| `support_tickets`, `support_ticket_events`, `submit_support_ticket`                                   | Nothing                                                                              | No              | Lane 6 (flow), L35 (Help, 5.5)                     | **Hidden**                        | "Report a problem" in Help sends a ticket, shows its reference, and lists the player's tickets with their status  |
| `staff_*` (members, roles, audit, overview, player ledger, ticket status)                             | Nothing; there is no admin app                                                       | Staff only      | Lane 6 (`ADMIN.md`)                                | **Hidden** (not a player surface) | An admin page behind staff sign-in, outside the player build: tickets, players, ledger, roles                     |

## 5. The cloud branches, not yet merged

| Branch (head)                                               | What it holds                                                                                                                                                                                                                                    | Player surface                               | Owner                      | Status                 | Next item                                                                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | -------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `claude/cloud-a-city` (c5fe954), 10 commits ahead           | Vehicle makers and two Solenne models (`content/vehicle/*`), a procedural vehicle builder (`world/vehicle/design/*`), a showroom harness                                                                                                         | `apps/client/vehicles.html` only, a dev page | Lane 19, handed to Lane 30 | **Unmerged, dev only** | Lane 30 decides builder or sourced models. The chosen car appears on the Forecourt (7.4) and in the 360 showroom |
| `claude/cloud-b-life` (d1f1cd4)                             | Nothing ahead                                                                                                                                                                                                                                    | —                                            | —                          | Merged                 | —                                                                                                                |
| `claude/cloud-c-identity-homes` (de9a608), 11 commits ahead | Lane 25: icon family, control family, motion, flow veil, game reveal; about 100 screens restyled onto it. Lane 29: sound catalogue (`content/sound/*`) and 37 sourced sounds, with placement (appliance, square and outdoor tones, surface pads) | Every inventory row it touches               | Lanes 25 and 29            | **Unmerged**           | Merge through the main coordinator. Then Lanes 35 and 36 re-shoot every touched row for "New"                    |
| `claude/cloud-d-assets-vehicles` (f26bc2b), 5 commits ahead | Lane 30: vehicle audit, contract, 37 shortlist candidates with previews. Docs and images only                                                                                                                                                    | None (research)                              | Lane 30                    | Unmerged, docs         | Paid candidates go to the founder for his word                                                                   |
| `claude/cloud-e-frontend` (e05820a)                         | Nothing ahead                                                                                                                                                                                                                                    | —                                            | —                          | Merged                 | —                                                                                                                |

## 6. Corrections this walk found

- **R-21 / W-09 (the saved sim clock) is built.** `state/flatSave.ts` saves the clock, the
  household and the needs, and says it answers R-21. It arrived with the cloud-b-life
  merge (d5ea829). It is marked implemented in `docs/IDEAS.md`. Lane 32 can drop it from
  its queue and keep only the end-to-end hotel-night test.
- **The registry (R-04) is built but not surfaced.** The map screen does not use it yet
  (§1). R-04's "implemented" holds for the data only.

---

## 7. New queue items, by lane

Each item is one row above. Proof for every surface item follows the inventory:

- shots at 844x390, 780x360, 1180x820 and 1440x900, day and night where the hour
  changes it;
- the loading, empty and error states shown;
- the action used in the running game.

**Lane 1 (travel, hospital, people in a place)**

1. Flight tickets: a ticket sheet, a boarding pass in Papers, the gate time
   (`flight/ticket.ts`).
2. Collapse to the Mend: fade, ambulance, wake in a bed (`hospital/collapse.ts`).
3. The pharmacy counter that fills a Mend prescription (`hospital/pharmacy.ts`).

**Lane 3 (characters)**

1. Rule on `ai/schedule.ts`, `staging.ts` and `navigate.ts`: wire them to a "where is X"
   line, or record them as unused.

**Lane 4 (phone and social)**

1. Households online: invite, accept, leave (`households`, `invites`).
2. Real friendships on the Friends screen (`friendships`).
3. Achievements beside the Mileposts, written to `profile_achievements`.
4. Live events from the `events` table on the Events screen.
5. Decide what `memories` is for, then build its strip.

**Lane 5 (HUD, calendar)**

1. Date and day on the clock sheet and the phone, from `state.calendar` online and the
   flat save offline.
2. Confirm the unread `*/copy.ts` sets through the i18n path, or remove them.

**Lane 6 (bugs, help, admin)**

1. Support tickets from Help: send, see the reference, see the status
   (`submit_support_ticket`).
2. Cloud save: sync local saves to `save_states`, with saved, conflict and offline states.
3. An admin page outside the player build on the `staff_*` functions (`ADMIN.md`).
4. The dead-data check on `tabs.ts`, `staging.ts`, `social-venue.ts`, `grocer.ts`,
   `number-14.ts` and `laid-in.ts`.

**Lane 8 (story)**

1. With Lane 4, decide whether story moments are stored in `memories`.

**Lane 11 (brands)**

1. Venues read their name, sign, menu, staff and opening hours from the brand bible. The
   counter panel shows the brand's hours.

**Lane 12 and Lane 30 (vehicles)**

1. Online purchase through `buyVehicle`, waiting for the server's answer, with the
   refusal reasons shown.
2. Lane 30: the chosen model from cloud A or the shortlist on the Forecourt and in the
   360 showroom (a player surface, not `vehicles.html`).

**Lane 13 (nightlife)**

1. The box-office sheet sends `buyTicket` and shows the programme, price, sold-out state
   and refusals.
2. The ticket in Papers, and the door check at entry.
3. The bar menu from `events/night/bar.ts`.

**Lane 14 (rail)**

1. Station board, ticket machine and gate on the Tailway network.
2. The train offered on the travel sheet when it connects.

**Lane 15 (map)**

1. The map reads the registry: search, nearest-first, the eight filters, real distance,
   open or shut.

**Lane 17 (city life)**

1. Townsfolk run their errands visibly (`ai/crowd/citizens.ts`, `errands.ts`).

**Lane 18 (recreation)**

1. The activity card on `useActivity`: book, pay, under way, collect. A skill line in
   Profile.
2. One activity station in the world, with the parachute jump as the first run.

**Lane 22 (people at work)**

1. Staff by rota at every counter, with "who's on" on the counter panel.

**Lane 24 (copilot)**

1. The Nosy sheet and confirm card in the HUD slot, answering offline from
   `copilot/answer.ts`.
2. The server route on `ANTHROPIC_API_KEY`.

**Lanes 25 and 29 (cloud C)**

1. Merge through the main coordinator. Then Lanes 35 and 36 re-shoot every row it
   touches.

**Lane 35 (shell, settings, help)**

1. The Help "report a problem" screen (with Lane 6).
2. The "saved to your account" mark and conflict card (with Lane 6).
3. A streak chip on the morning day recap.

**Lane 36 (life screens and places)**

1. The box-office, rail ticket and flight ticket sheets (with Lanes 13, 14 and 1).
2. The activity card (with Lane 18).
3. "Split it" on the bill sheet (`economy/split.ts`).
4. The map's registry search and filters (with Lane 15).
5. Confirm eating goes through `larder/eating.ts`.
6. The eviction warning and final card.

**Founder rulings needed**

- `PET.md` (the cat).
- `SPIN.md` (the character spin).

Both are built in the sim and content, with no owner until he rules.

---

**Re-walk:** Lane 9 runs this walk again after each merge round. A row leaves the gap
lists when its surface is New in the inventory and has been used in the running game.
