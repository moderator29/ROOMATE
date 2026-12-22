# The camera and a building: what `world` builds to

From lane `controls` (branch `t22-controls`), 22 December 2026. `controls` owns the rig (`apps/client/src/scene/CameraRig.tsx`), the zoom ladder and every control that moves the camera. `world` owns what is drawn. `bodies` (`d21-bodies`) owns what blocks a body and the indoor arm's sweep (`scene/camera/indoorArm.ts`). `docs/CAMERA_WORLD_CONTRACT.md` (the ladder, `cameraView`, `registerWorldFrame`) still stands; this file adds the rules for walls and roofs.

Metres; degrees for angles; y is up.

## The two cameras a building meets

| Where                       | Camera                                                                                                                                     | What it needs from the building                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| Inside                      | Low three-quarter, inside the room, under the ceiling, 30 to 40 degrees down. Orbit held within 70 degrees each way of the room's bearing. | Rooms as spans, walls that fade, a ceiling height. |
| Outside                     | Behind the raccoon, low, horizon in frame, all the way round.                                                                              | Blockers: one box per solid mass.                  |
| Map stops (building and up) | High three-quarter, roof off.                                                                                                              | A roof that is its own mesh and can be hidden.     |

## Rules for anything with walls

1. **Give the rig the rooms.** `<CameraRig indoors rooms={rooms} />`, `rooms: readonly RoomSpan[]` (`scene/roomFrame.ts`): one axis-aligned span per room, touching where rooms join. They frame the room he is in.
2. **The lens may stand outside the building (changed 22 December).** The arm is held under the ceiling and by nothing else: it used to be kept inside the outer walls, and in every room on the south or east edge it collapsed to 1.3 m and his face filled a phone. So every wall, outer walls included, and everything fixed to a wall takes the shared fade: `fadeNearCamera(material)` from `scene/camera/wallFade.ts`. One call per material, no draw call added, no per-wall id. A wall is gone entirely where it stands between him and the lens (from 0.1 m in front of him, over 0.35 m); behind him and level with him it is whole.
   - What counts as fixed to a wall: the kinds in `WALL_MOUNTED` (`scene/props/wallMounts.ts`), and anything else whose `elevation` is 1.2 m or more and is not hung from the ceiling. Add a new wall-mounted kind to that set, or it will hang in the air with its back to the lens.
   - **Nothing may stand within 5 m outside an outer wall except what the window view already draws** (sky, the baked street, the horizon). A neighbour's box, a facade shell round the flat or a void will be seen through the faded wall from the south and east sides.
3. **Build walls full height, both faces, with thickness.** The fade shows the far side and the top of a wall. A single-sided plane shows a hole.
4. **Split long walls at room joins.** The fade is per fragment, so this is not needed for the fade; it is needed so a wall's shadow and its far face belong to the room they are in.
5. **Ceiling height** is `INTERIOR_KIT.ceiling` for the kit. A room with a different height (a double-height hall, an attic) must say so before it is built: the arm keeps the lens 0.3 m under the ceiling it is told about, and a lower real ceiling will be in front of the lens. Tell `controls`; the span gets a `ceiling` field.
6. **Smallest room: 2.4 m on its short side.** The arm cannot go under 1.2 m (`CAMERA_INDOOR.minArm`) without him filling the lens. Corridors: 1.2 m wide or more, and no longer than 6 m without a room opening off them.
7. **Furniture in the way goes to a ghost, whole.** A piece drawn from a model that stands between the lens and him and would cover part of him, or stands right under the lens, is drawn at 14% (`scene/camera/foregroundFade.ts`, `CAMERA_FOREGROUND`). It needs nothing from you if it is placed through `FurnitureModelView`. Furniture built from code parts and merged cannot do this: keep such pieces under 0.5 m high, or give them a model. Pieces over 1.2 m also take the cutaway tube.
8. **Doorways: 0.9 m clear or more, 2.0 m high or more.** The camera follows through a doorway on the arm; the lintel takes the fade.

## Rules for roofs and upper floors

1. **A roof is its own mesh (or instanced group), named, never merged into walls.** It is drawn from outside and at the map stops' far end; it is hidden whenever the player is inside that building, and at the building stop of the ladder (whole home in frame, roof off).
2. **Hiding is a fade over 260 ms** (`CAMERA_INDOOR.fadeEaseMs`), never a pop. Use `visible = false` only once the fade has finished, so it costs nothing while hidden.
3. **An upper floor is a roof to the floor under it.** In a duplex, the storey above the player hides with the same rule; the storey below stays. Stairs belong to the lower storey.
4. **Read the camera, do not ask it.** `cameraView.level` and `cameraView.position` say where the ladder is; `subscribeCameraLevel` calls back on a change of stop. Whether the player is inside is the place store's answer, not the camera's.
5. **Eaves and porches** that overhang a door by more than 0.6 m take the wall fade, or the chase camera loses him for the last step to the door.

## Rules for the outside

1. **Blockers.** `<CameraRig blockers={blockers} />`, `CameraBlocker[]` from `@roomate/world`: one box per building mass, down to the ground. The lens comes in before a box and eases out after it; it is never inside one, checked every frame.
2. **A street is 9 m or more between facing blockers**, a lane 5 m. Narrower and the chase camera lives pulled in against the raccoon's back.
3. **Canopies, arcades, bridges and trees over a pavement** lower than 4 m either take the wall fade or are given as blockers. Pick blockers only if a body cannot walk under them.
4. **Entering and leaving** is a crossing (the place store). The camera cuts under the crossing's curtain and nowhere else. A door a player walks through without a curtain needs both cameras to hand over, which does not exist yet: ask `controls` before building one.

## What the camera promises back

- It moves for four reasons only: the player's gesture; following the player; a shot another lane names through `cameraDirector`; arrival at a place. Anything else is a bug: report it to `controls`.
- Indoors the lens is never inside a wall's thickness for more than the frame it crosses it, and the wall it has crossed is already gone. Outdoors it is never inside a blocker.
- It never rescales a model to change how large he reads. Size on screen is distance, lens and framing.
- Zoom limits, per device and hold, are published in `packages/content` (`CAMERA_LADDER`, `CAMERA_INDOOR`, `CAMERA_STREET`), and the raccoon's height on screen at each resting stop is recorded in `docs/team/controls-report.md` once milestone 2 measures it.

## Checks `controls` will run on a new building

Walk every room with the lens on all four quarter bearings and at both ends of the zoom: the raccoon is in frame, no wall fills more than half the frame unfaded, the lens is never outside the spans. Send the place id when a building is ready.
