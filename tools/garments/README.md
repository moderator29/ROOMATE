# Garments lifted off the cast

The cast's approved models already wear real, fitted clothes. This tool takes a
garment off one of them as a copy and writes it as a file of its own, so any
raccoon can wear it. Nothing is bought or generated. The cast files are read
and never written.

## How the cast files are built (22 December)

Every raccoon in `apps/client/public/assets/raccoon/` is **one welded skinned
mesh under one material and one 1024 colour map**, about 10,000 triangles, on
the same 28 joints (the names match; where the joints stand differs a little
from raccoon to raccoon). There is no mesh or material to split by. Cloth is
told from fur the way an eye does it: by colour in the map, and by which
joint moves the triangle. On the Banker that gives a clean cut: the suit is
2,733 of his 10,016 triangles, with the head, tail, paws and shoes left behind.

## Lifting a garment

1. Add a row to `specs.ts` under the item's id in the catalogue. Name the
   source raccoon and, region by region, the colours that are the cloth and
   the colours on the same joints that are not (fur, a paw, another garment).
   Read the colours off the source's colour map with any picture viewer.
2. Look at the cut without a browser:

   ```
   pnpm tsx tools/garments/lift.ts <item id> --preview /tmp/cut.jpg
   ```

   Everything not taken is drawn pink. Add or move a colour until the line is
   where a tailor would put it.

3. The same command writes `apps/client/public/assets/garments/<item id>.glb`:
   the cloth's own triangles and vertices, the 28 joints at the source's
   rest, and the source's colour map with everything that is not this garment
   blanked out. Meshopt geometry and a WebP map, the same as the cast files.
4. Add the row to `LIFTED_MODELS` in `packages/content/src/liftedModels.ts`
   (the game draws it from there) and a line to `ASSETS.csv` (source: the cast
   file; our own derived asset). It goes on sale only when its row is moved
   into `WORN_MODELS`, after it has been seen on the cast.
5. Look at it standing on any of the cast without a browser:
   `pnpm tsx tools/garments/fit.ts <item id> /tmp/fit.jpg student boss freeloader`.
   It prints what a dressed raccoon costs in triangles.
6. Look at it in the game: `/?garments=<item id>&on=<raccoon>&beside=<source>`
   (`&close=1` for two big three-quarter views, `&pose=walk&moving=1` for
   motion). `shoot.ts` photographs that page under the render lock and
   `crops.ts` cuts close crops out of a `dsf=3` still.

## What the game does with the file

`apps/client/src/scene/liftedFit.ts` (pure arithmetic, shared with this tool)
and `LiftedGarment.tsx`:

- **The fit.** Each vertex is carried from the source's skeleton to the
  wearer's by the joints that move it: to the wearer's joint, turned to lie
  along the wearer's bone, and let out or taken up along that bone where a
  limb is longer or shorter. Never wider or narrower, and no model is scaled.
- **The cover** (`liftedTuck.ts`). The wearer is tucked under the cloth corner
  by corner and nothing of him is cut open at its edge; his own collar, cuffs
  and turn-ups go in with him (`meshPart(id, 'clothes')`, by colour, from
  `markSpecs.ts`). His model is untouched: it is a second set of numbers.
- **The hem** (`liftedHem.ts`). Trousers are lifted only to under the knee
  (`legCut` in the spec, where the leg is one clean ring); the rest of the leg
  is built on each wearer, level and closed over his own shoe.
- **The material.** The wearer's own material with the garment's map: the one
  character program, one more draw, no new shader.

## Files

- `lift.ts`: the command. `fit.ts`: a garment on any raccoon, drawn and counted.
  `shoot.ts`, `crops.ts`: the proof pictures. `closeups.ts`: collar, cuffs and
  hems of many models at scale 2, each labelled: look at this before calling a fit clean.
- `mark.ts`, `markSpecs.ts`: what a model wears as part of his own mesh.
- `specs.ts`: one row a garment.
- `lib/segment.ts`: cloth from fur. `lib/tailor.ts`, `lib/cap.ts`: cutting and closing its ends.
  `lib/dress.ts`: a garment on a wearer, as the game does it. `lib/skin.ts`: a cast file as plain arrays.
  `lib/preview.ts`: the picture without a browser.
