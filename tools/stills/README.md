# The photographer

`shoot.ts` opens a page of the running game with `film=still`, stands the cast where a plan says, and saves the frame. `encode.ts` cuts the sizes the site serves and writes `apps/client/src/site/media/album.json`.

```
npx tsx tools/stills/shoot.ts plan.json --size 640x360 --out raw
npx tsx tools/stills/encode.ts final --only flat,flat-tall
```

A plan is `{ page, query, shots: [{ name, spec, size, steps }] }`; `spec` is `StillSpec` in `apps/client/src/stills/stillStage.ts`. `--live 120` keeps the page open and shoots the plan again each time it is saved. A shot with `film: { seconds, beats }` saves 24 frames a second in place of one picture, and picks up where it stopped.

## The rule for pictures

The site shows real pictures of the real game.

**Allowed**

- Choosing the camera, the lens, the time of day and the weather.
- Staging and posing before the shot, and taking an object off the set.
- Extra lights on the set. The picture's row says so.
- Cropping, scaling the whole picture, and one colour grade applied evenly to the whole frame.

**Not allowed**

- Painting anything in or out, or reshaping or shading by hand.
- Darkening or lightening one character or one part of the picture.
- Photographing characters separately and putting them together on a plate.
- Changing a character's size, against the scene or against another character.
- Switching off part of a character's face, unless the game does it itself.
- A shadow painted into the file. Under a cut-out, the shadow is one the game drew in the same shot, or there is none and the page draws a soft one that is plainly page design.

A fault in the frame means another frame, and the fault goes to whoever owns that part of the game.

`apps/client/src/site/media/pictureRecord.json` says of every picture whether it is untouched, graded, retouched or a drawing. `pictureRecord.test.ts` beside it fails when a picture is not on record, or when a retouched one is not already waiting to be shot again.
