# Homes: what the loft still needs outside its own files

Kept by the homes lane (`t22-world`). Loft 3B stays shut (`HOME_FLAG.live: 'flat'`, held by `tools/guards/loftShut.test.ts`) until every line here is done.

## Client files that name the old flat

Each reads `FLAT_3B` itself, so in the loft it would act on the wrong home. To be done by this lane once the base with motion and the loft is out. All paths are under `apps/client/src/`.

| File                                | What it takes from the old flat                                                       | What a loft player would see              |
| ----------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------- |
| `game/FlatGame.tsx`                 | the spawn point, the floor's seed, the cat, the floor's clutter, the doors' cut       | starts inside a wall; no cat              |
| `game/localGame.ts`                 | the default home, the home's state and insulation, which room the air is in, the bill | the bill and the cold of another home     |
| `game/household.ts`                 | how many it sleeps and who gets which place                                           | a household cut to the old number of beds |
| `game/FocusRing.tsx`                | the object under the gold ring                                                        | no ring on anything                       |
| `game/StandSpot.tsx`                | where he stands to use a thing                                                        | walks to nowhere                          |
| `game/WorldTagLayer.tsx`            | the object a tag hangs on                                                             | no action tags                            |
| `net/NetGame.tsx`                   | the fridge, the walls, the spawn point                                                | walks through walls when online           |
| `state/things.ts`                   | the floor and rooms furniture may be placed in                                        | cannot place anything he buys             |
| `hud/RoommatePanel.tsx`             | the number of beds                                                                    | the wrong count                           |
| `screens/FriendsScreen.tsx`         | whose bed is in which room                                                            | no room beside a name                     |
| `screens/PlaceScreen.tsx`           | the rooms and their names                                                             | the old flat's plan                       |
| `world/landlord/LandlordAtDoor.tsx` | the front door's wall                                                                 | knocks in mid air                         |
| `audio/surface.ts`                  | the rugs and the floors                                                               | footsteps for another floor               |
| `audio/roomTone.ts`                 | the rooms, and where the bathroom is                                                  | the wrong hum                             |
| `audio/objectPoint.ts`              | where a thing is, to be heard from                                                    | sounds from the wrong side                |

`scene/HouseScene.tsx` takes the home as a prop and only falls back to the flat: nothing to do.

## The rooms

| Room                                                        | State                                                                      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| Living room, kitchen                                        | furnished, accepted                                                        |
| Yours                                                       | being built                                                                |
| Bathroom, hall, Bill-Payer, the Boss, Freeloader, Boss Lady | next, in that order                                                        |
| Study, utility, store, terrace                              | stay locked, each with its own note on the door (coordinator, 22 December) |
| Gallery over the library                                    | shut: the ladder's missing rung                                            |

Backend's own list is in `docs/team/handoff/backend.md` on `t22-backend`.
