# The lens in public rooms: what the districts lane learned, for session D

The lens and all fading are session D's now. The rooms are built to D's needs; this is what was found on the way, with nothing decided for D.

## Where he is put down

- A door's own spot is not the place's arrival. `landingFor` (`world/place/arrive.ts`) puts him on the spot in front of the door he used; `arrival` in the place file is only the fallback. A cure tried on `arrival` alone misses everybody who comes through a door.
- `stepIn` (same file) now sets him down up to 1.2 m further in, in public rooms of 100 m² or more, off a street door only, and only while the floor ahead is free.

| Room                      | Door's own spot (x, z) | Arrival in the place file |
| ------------------------- | ---------------------- | ------------------------- |
| The Long Night            | 4.2, 10.7              | 4.2, 10.4                 |
| The Mend                  | 4.6, 10.7              | 4.6, 10.4                 |
| The Green Crate           | 5.2, 8.7               | 6, 8.4                    |
| Market Hall               | 12, 12.6               | 12, 12.2                  |
| Forkyard                  | 20, 26.4               | 20, 25.8                  |
| Overnight lobby           | 7.2, 11.7              | 6, 11.6                   |
| The Deep End              | 1.1, 8.5               | 4, 9                      |
| Room 904                  | 1.5, 5.6               | 7, 6                      |
| Number 14, ground         | 13.4, 1.2              | 9, 3                      |
| Glasswharf, from Forkyard | 28.5, 5.8              | 24, 30.4                  |

- No street door in the data, so the arrival counts: the airport, both showrooms, Keyhole Lettings, the landlord's house, Glasswharf from outside.
- Lift landings are the tight ones: the lobby 13.6, 1.4; floor 9 and Tern House 12 about 1.2, 1.4; the hotel roof 1.2, 5.9. There are 1.4 m from him to the lift doors.
- The escalator: he comes off it at Forkyard with 1.6 m to the glass and the stairs behind him, and out of Glasswharf's doors with the shop fronts behind him.

`TIGHT` in `world/rooms/solidRooms.test.ts` names every way in that has less than 2.4 m clear behind him. Today: four lift arrivals in the lobby, Glasswharf from Forkyard, Forkyard from Glasswharf. The hotel roof, floor 9 and the rooms of session C are outside that test.

## Walls and tall things without a box of their own

What the kit does not draw, the kit does not know. The box is the object in the interior's data; these draw more than their box says, or have none:

- **The Deep End and the airport** draw their own walls (`ownGrounds`, `drawsItsOwnWalls`). Nothing of the kit's walls stands there.
- **Glasswharf** (`world/commerce/PlazaParts.tsx`): the podium's upper wall, 7 m high, the gallery slab and its glass, the canopy over the doors. `gw-*` fronts have boxes of 4.5 m; what is above that has none.
- **Shop fronts** (`ShopFront.tsx`): sign band and awning reach out over the pavement past the box.
- **Every object of kind `brand-fitting`** is drawn by the place and has a box, but nothing of the kit's clearing touches it (`camera/unfading.ts`): showroom walls, rollers, Forkyard's counters, the totems. Forkyard's sign blade stands between two counters now, out of the lanes.
- **`fy-escalator`**: a box, but glass sides; he is seen through it.
- **Market Hall's stalls**: a box of 2.5 m for four posts and an awning. Between 1 m and 2.1 m there is only post.
- **Room dress** (`world/rooms/dress.ts`): beams, pipes, lamps, banners and hanging plants are not in the data and have no box. Nothing of them is lower than 2.6 m except within 0.9 m of a wall.
- **Boards** (`ROOM_LIFE[..].boards`): signs on cords and on walls, no box.
- **Tall and marked as not solid**: The Mend's curtains, drip stands and wayfinding signs; every street door (2.1 to 2.4 m).
- **Low on purpose**: `venue-divide` in The Long Night is a rail and not a wall.

## What was measured

- On an upright phone, with him about 18% of the picture's height, a 2.8 m wall behind him is about 36% of it. A lens at 4° down turned bare floor into bare ceiling; 11° was what the lead accepted.
- With the shared branch as it is now, in rooms with four full walls, the lens stands outside the wall whenever he is within about 5 m of it. The wall is then taken away and what is in it is not: a front window's glass stays in the air. Glass is in one mesh for the whole room, so it cannot leave with one wall. The glass is a 3% tint now and hardly seen, where it was a milky pane across the whole first look. A lens that stays inside never meets it.
- Number 14's gold door digits stay in the air the same way: they are `glow`, and `glow` is not in `fades` (`props/materials.ts`, `paintedMaterialFor`).
- Market Hall draws 24 by 14 m, The Long Night 16 by 12, The Green Crate 12 by 10: from the middle of the last two, the camera of today is always outside.

## Which test holds what

- `world/rooms/solidRooms.test.ts`: four walls to the ceiling, doors of 1 m, something on the wall he came in by, 2.4 m behind him, lanes, everything tall solid, nothing hanging under 2.6 m, every seat drawn, nothing floating. Nine public rooms.
- `world/rooms/peopleFromTheDoor.test.ts`: people before him from the door; the gold key on every seat, walked to and sat on; two seats left free.
- `scene/camera/arrival.test.ts`: the first look, for every way in to every public place.
- `scene/camera/insideHall.test.ts`: the lens inside the halls that draw their own walls, along the edge of the floor every 25 cm.

## At their limit

Turned round inside the room, upright, some views pass 300,000 triangles: The Mend up to 316,420, The Green Crate 312,628, Market Hall 314,111, Forkyard 401,675 with 212 calls. From the door they are under it. Open: the next piece of work there takes something away first. The next thing put there must do so too.
