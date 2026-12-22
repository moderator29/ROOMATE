# Loading: from tapping Play to walking around

Lane `load`, 22 December 2026. The rules behind these are in [LOADING-RULES](../perf/LOADING-RULES.md).

## Built

| What                                                                                | Why                                                                                | Size |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---- |
| The world is got ready behind its card: files, shaders, textures, two drawn frames. | The card used to lift onto a frozen picture.                                       | M    |
| Places outside the flat are separate downloads.                                     | A player waited for the whole city's code to stand in a kitchen.                   | M    |
| Props are baked once per shape, and kept between merges.                            | Building the flat was the longest stall there was.                                 | M    |
| The flat is merged again only when something in it changes.                         | It was rebuilt every couple of seconds for as long as anybody played.              | S    |
| A raccoon's moves are worked out the first time he makes them.                      | Every raccoon paid for every move at the door.                                     | M    |
| The street is got ready in pieces, in quiet moments.                                | A second's stall during the first walk.                                            | S    |
| Every script file is opened by a check, against a size budget.                      | A build can pass every test and still not open.                                    | S    |
| An old 3D canvas is let go when its place is left.                                  | Shared materials kept every past canvas in memory, one more each trip.             | S    |
| A street's roads are laid out once.                                                 | Six parts of the street each worked out the same roads on arrival.                 | S    |
| A street is lit by a stand-in sky until its own file lands.                         | At night the shopfronts were black, and the file landing rebuilt every lit shader. | S    |
| A late raccoon fades up however long his first frame is.                            | That frame used up the whole fade, so he popped.                                   | S    |
| Each place is waited for at its own door, which opens onto it already drawn.        | A wait is part of the trip, never a card over it.                                  | M    |
| Something different is on the floor at a door on some days.                         | A reason to look twice at a wait.                                                  | S    |
| A door offers Try again only when nothing at all has arrived for a while.           | It used to throw away a place that was still coming.                               | S    |
| The street builds 127 shaders where it built 164, and two checks keep it so.        | Each is built on first use.                                                        | M    |

## Next

| What                                                                                                                          | Why                                                                                                                 | Size   |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------ |
| Keep one 3D canvas for the flat and the street ([plan](../perf/ONE-CANVAS.md)).                                               | Each trip outside starts a new graphics context, so every shader and texture is made again. The largest thing left. | L      |
| Split the landing page's live 3D scene from its first view, or show a picture until it is asked for.                          | It brings three.js to people who are only reading. Belongs to the landing lane.                                     | M      |
| Move floor and wall painting to a worker.                                                                                     | The maps are drawn on the main thread while the card is up.                                                         | M      |
| Fetch the shop, phone and film words when first opened.                                                                       | They are in the flat's own code and most first visits never see them.                                               | M      |
| Take the street from 127 shaders to 100 to 110: patched standard materials 25, plain basic 21, plain standard 10, shadows 10. | A phone builds every one the first time it is used.                                                                 | L      |
| Give one face shader to every raccoon (`-face`, not one a key, in `scene/face/faceMesh.ts`).                                  | About seven shaders fewer on a busy street. Belongs to bodies.                                                      | S      |
| A door of its own for the hospital, the food hall and each new home.                                                          | They share the red hall doors now.                                                                                  | S each |
| The season chooses the picture at every outdoor door, as it does at Gull Point.                                               | One more picture a door, and the city's weather reaches the wait.                                                   | M      |
| Join the flat's small materials into fewer kinds.                                                                             | Every kind is a shader the phone has to build before the card lifts.                                                | M      |
| Report time to playable from real phones.                                                                                     | Nothing here has been measured on one.                                                                              | S      |

## Needs the founder

| What                                                                 | Why                                                                            | Size |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---- |
| Open the next preview on his own iPhone and say how long Play takes. | This machine has no graphics card; only his phone can say what his phone does. | S    |
