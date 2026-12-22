# Homes: what the loft still needs outside its own files

Kept by the homes lane (`t22-world`). Loft 3B stays shut (`HOME_FLAG.live: 'flat'`, held by `tools/guards/loftShut.test.ts`) until every line here is done.

## Opening day

Nothing else is done by this lane until this list is (coordinator, 22 December). Roommates' rooms, kitchen polish, night drinks and a box a day come after.

1. [ ] Your room, bathroom, hall, living room and kitchen, good at every playing size, nothing empty or see-through in reach. The hall still has no front door to go out by.
2. [ ] Eight locked doors with a note each (four roommates', study, utility, store, terrace), and the gallery's missing rung. A door that is only ever locked needs no new code: `PORTALS` has `to: null` with a `shutLine`.
3. [ ] The game reads the home the player lives in. The Loft takes over the address the flat has (`HOME_UNIT`), so the map, journeys, story and landing stay as they are and only what is behind the door changes. That leaves the files below, and the words "Flat 3B" where they are said.
4. [ ] The roommates go home at night: their real beds stand behind their doors, their own walls have those doors open, and the player's have them shut (`localGame.ts` already hands each their own). A knock gets a funny answer.
5. [ ] Backend's steps, and from `t22-backend` only `servedHomes.ts`, its test and what they need, as one commit once the next base is out.
6. [ ] Sleeping and sitting judged on the base after next, which measures every raccoon from the idle's first frame. No furniture is moved to suit what is seen before it.
7. [ ] The move: a new player starts in the Loft; one with a save is asked and loses nothing either way. Coin, things, needs, day and friends belong to the player already. What he has placed is kept by its spot in the old flat, so it goes to his bag.
8. [ ] The rent: `tierForHome` does not know `loft-3b` and falls back to the shared flat's, which is right, and should be said.
9. [ ] A whole day lived there in a browser, upright, with a save made in the flat.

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
