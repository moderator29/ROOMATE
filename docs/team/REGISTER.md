# Agent register (both sessions)

The founder asked for more hands on 22 December; the count moves as lanes finish and start. State as of 22 December, 08:00 UTC.

| Session | Lane          | Branch          | State                                                          |
| ------- | ------------- | --------------- | -------------------------------------------------------------- |
| A       | frame         | `d21-frame`     | running: street cuts, input response, budget notes             |
| A       | load          | `d21-load`      | running: arrival fade (in review), shader program count        |
| A       | upright (HUD) | `d21-upright`   | running: HUD finish, live proofs owed                          |
| A       | bodies        | `d21-bodies`    | running: raccoon-size seats, Boss colour, doors                |
| A       | media         | `d21-media`     | running: clean pictures of places, then hero                   |
| A       | places        | `d22-places`    | running: public interiors, mall first                          |
| A       | districts     | `d22-districts` | running: district kits, Market Row, roads                      |
| A       | drive         | `d22-drive`     | running: cars and bikes the player drives                      |
| A       | everyday      | `d22-everyday`  | running: hand-held actions, bottle first                       |
| A       | walk          | `d22-walk`      | running: no foot slide, starts, stops, turns, look and react   |
| A       | goods         | `d22-goods`     | running: models for the shop's catalogue                       |
| A       | ledger        | `d22-ledger`    | finished and merged (`docs/founder/ASKS-LEDGER.md`)            |
| A       | recs          | `d22-recs`      | finished and merged (`docs/recommendations/UPGRADES-22DEC.md`) |
| A       | landing       | `d22-landing2`  | finished and merged (round two, 7.5; waits for clean pictures) |
| A       | slop auditor  | `d21-slop`      | finished; branch not merged (guide and audit)                  |
| A       | films         | `d21-films`     | paused on the founder's word, work kept                        |
| B       | motion        | `t22-motion`    | running: sleep, sofa sit, action contract                      |
| B       | world         | `t22-world`     | running: Loft 3B kit and living room                           |
| B       | design        | `t22-design`    | running: creation, first screens                               |
| B       | commerce      | `t22-commerce`  | running: shop, purse, specs on tip                             |
| B       | controls      | `t22-controls`  | running: camera, input                                         |
| B       | backend       | `t22-backend`   | running: rooms, purse, lands last                              |
| B       | garments      | `t22-garments`  | running: fit, stage sheets                                     |

Session A is coordinated from the main session; session B by its lead (`session_01M1K9utdNpUoM9hPhTN3Pq5`).

## Who is running, 22 December 11:00 UTC (this replaces the lists below where they differ)

All on one model family, four sessions, 29 with the leads.

- **Coordinator session (1 + 7):** frame, HUD (`d21-upright`), bodies, media, load (`d21-*`); walk, everyday (`d22-*`).
- **Session C (1 + 7)**, replaces session B, which a usage limit stopped: motion, world, design, commerce, controls, backend, garments (`t22-*`), lead `t22-lead`.
- **Session D (1 + 7):** map, nav, life, games, games2, areas, landing (`t23-*`), lead `t23-lead`.
- **Session E (1 + 4):** places, districts, drive, goods (`d22-*`), lead `t24-lead`.

**One owner each**

| What                                                                              | Owner                     |
| --------------------------------------------------------------------------------- | ------------------------- |
| The map (`apps/client/src/map`)                                                   | map                       |
| The landing page (`apps/client/src/site`); its pictures and clips                 | landing; media            |
| Fingers and grips, held or empty (`scene/handheld`)                               | everyday                  |
| Tail and ears in the shader (`scene/furLife.ts`); the seated tail's `tuck` values | walk; motion              |
| Seat fit (`rest.ts`, `restFit.ts`, `seatMeasure.ts`)                              | motion, checked by bodies |
| Faces and mouths                                                                  | bodies                    |
| Sky, sun, tower edges, the hours of the day                                       | frame                     |
| Outdoor and indoor camera                                                         | controls                  |
| Sending Coin, off by default: one shared flag                                     | commerce, backend         |

**Merge order still to come**

1. Controls, HUD and bodies as one tree; then design, motion, world, garments; commerce with its `outer` slot; backend last.
2. Districts, then map, drive, nav, then the HUD's mount lines for the map slots.
3. Walk before motion's change to `furLife.ts`; everyday when its bottle is proven; goods as one finished hash.

Nothing joins the base under 8 on the eight lines of `docs/design/THE-LEVEL.md` if a player can see it.
