# The camera and the world: one seam

The camera answers **what am I looking at**. The map answers **where am I and
where could I go**, and tapping a place there starts travel. They are
parallel ladders over the same address and never the same system: the camera
never initiates travel, and nothing on the map moves the camera as its
purpose. Arriving somewhere sets the camera to that place's default level,
and that is the only crossing.

This file is the written half of `apps/client/src/scene/cameraView.ts`,
agreed between the camera lane and the world lane. Both halves are small on
purpose.

## The camera's five levels

| #   | Level           | What it frames                                  | Near walls   | Live today    |
| --- | --------------- | ----------------------------------------------- | ------------ | ------------- |
| 1   | `character`     | An expression, a clip, a pair of hands          | cut to a lip | yes           |
| 2   | `room`          | The room around the player — the resting camera | cut to a lip | yes           |
| 3   | `building`      | The whole flat, and the building around it      | roof off     | the flat      |
| 4   | `neighbourhood` | Several buildings, the street, other characters | none         | needs a world |
| 5   | `city`          | The broader layout                              | none         | needs a world |

The numbers behind each stop — framed width, distance bounds, pitch — live in
`CAMERA_LADDER` in `packages/content/src/palette.ts`. A pinch or a wheel moves
through the ladder continuously in log space; when the gesture ends the camera
eases onto the nearest stop. Nothing cuts, at any point, ever.

## Camera → world

`cameraView` is a plain mutable record the rig writes every frame. Read it
like a uniform: no React, no store, no subscription cost.

```ts
import { cameraView, subscribeCameraLevel } from '../scene/cameraView.ts';

cameraView.level; // 'character' | 'room' | 'building' | 'neighbourhood' | 'city'
cameraView.position; // where it is between stops: 1.4 is most of the way to the building
cameraView.distance; // metres back from the point it watches
cameraView.x; // the point it watches, in world metres
cameraView.z;
```

`subscribeCameraLevel(fn)` calls back when the camera arrives at a different
stop, for anything that should swap detail or start streaming rather than
poll. It returns its own unsubscribe. `useCameraLevel()` is the React form.

## World → camera

```ts
import { registerWorldFrame } from '../scene/cameraView.ts';

registerWorldFrame({ topLevel: 'city' });
registerWorldFrame(null); // back to the flat alone
```

`topLevel` is the highest stop there is anything to see from. The rig will not
let a pinch climb past it, which is what stops a player ending up in an empty
sky before the city exists. With nothing registered the ceiling is
`building`: the whole flat in frame, which is as far out as this project has
anything to show.

Register as soon as the geometry for a level can be streamed, and drop back
down (or pass `null`) if it goes away again. The change takes effect on the
rig's next frame; a camera already above the new ceiling eases down rather
than cutting.

## What each side promises

The camera will: publish its level, position, distance and aim every frame;
never climb past the registered ceiling; never move itself because of
anything but the player's gesture, a caller's named framing, or arrival at a
new place; and never start travel.

The world will: register a ceiling it can actually draw; read `cameraView`
rather than ask the camera for anything; and keep its own streaming decisions
out of the rig.
