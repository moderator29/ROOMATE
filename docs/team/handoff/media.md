# Media lane: handing over (22 December 2026)

For the landing builder. The lane made the website's pictures. Branch `d21-media`; everything named here is on it.

## Know these three things first

1. **The stage code is a patch, not merged code.** `docs/team/handoff/media/stage.patch` holds it. It needs the finger joints of `d22-everyday` (`scene/handheld/pawFit.ts`, `palm.ts`), and the evening needs the sky of `d21-frame`. Neither was on the base at 15:59 on 22 December.
2. **The page tests every single pixel under the headline, in the compressed file.** Three things nearly failed the evening: a lit sign, roof smoke, and WebP noise. ImageMagick here ignores WebP quality; use `sizes.py`. Run `exact.py` on every size you will serve.
3. **The picture rule.** Allowed: camera, lens, hour, weather, posing, taking objects off the set, extra lamps, cropping, one even grade over the whole frame. Not allowed: painting, shading one area, changing someone's size, putting separate photographs together. Say in the record exactly what was dressed.

## Done

| What                                                                  | Where                                                | Score, lowest line                         |
| --------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------ |
| Morning, upright 1200x2400 and wide 2880x1620, accepted               | `docs/screens/d21-media/hero/hero-morning-*`         | 8 (the coordinator's)                      |
| Evening, upright and wide, with smaller sizes. **Not yet reviewed**   | `docs/screens/d21-media/hero/hero-evening-*-1*.webp` | 7.5 (mine): the cast's fur is dim and flat |
| How each was made, with words for `pictureRecord.json`                | `docs/design/HERO-STILLS.md`                         |                                            |
| The Crumbs box: "NOW WITH LESS IN IT" in two wide lines (`41ccc8256`) | `labelArt.ts`. The goods lane has **not** been told  |                                            |

Evening files: upright 182 KB, 828 wide 78 KB, 640 wide 53 KB; wide 246 KB, 1920 wide 176 KB, 1280 wide 101 KB. Worst pixel under the line of text 4.85 to 1 (4.5 needed), under the headline 3.87 (3 needed), across all six files. Focal points, in per cent of the frame: the Freeloader's face, upright 50 across and 51 down, wide 58 and 53. The type over it is snow, `#f3f7fc`.

## Not done, in the agreed order

1. **Grip** (the fridge arm). Pose found, no final. See below.
2. **Rent day**. Set built and seen once; nothing final.
3. **One retake of today's flat at 07:30.** Not started.
4. **Night and afternoon heroes.** Lights written, never shot.
5. **News props, the fridge render, the sleeping neighbour, the clips.** Not started.
6. **Morning retake** with the quiet loop, the cyclist and the new box, once finger joints and the new sky are on the base. The game is grey at half past seven where the picture is blue: my sky colours are `SKY['m']` in `heroset.py`, for the frame lane to compare.
7. **The flat, 07:30, in Loft 3B**, when its kitchen is furnished and players walk into it.

Older: the mall concourse, Market Row, the cast's cut-outs, and the list `AWAITING_A_RESHOOT` in `pictureRecord.test.ts`.

## The method

### Set up

Start from a branch that has `d22-everyday` and `d21-frame`, then `git apply docs/team/handoff/media/stage.patch`. The patch is made against `d21-media`, so expect to settle a few lines if the stills folder has moved on.

Copy the scripts from `docs/team/handoff/media/` to a scratch folder with room for raw frames:

```
export STILLS_DIR=<scratch folder>  STILLS_TREE=<your worktree>
mkdir -p $STILLS_DIR/raw
python3 heroset.py                       # writes hero-m.json and hero-e.json
CLOCK= ./try.sh hero-e 345               # waits for the render lock, starts a server on 5207, shoots, stops it
./g3.sh raw/hte2.png t.png 1200x2400 94  # one even grade; the evening took 94, the morning 100
python3 sizes.py t.png hero-evening-tall-1 t
python3 exact.py hero-evening-tall-1.webp t snow
```

- **A plan is live.** While a hold runs, save the plan again and it shoots the new version. Shoot small first (500x1000), look, then the full size. `stop: true` in a plan ends the hold and frees the lock.
- **Run the generator after editing it.** Editing `heroset.py` alone changes nothing.
- **Delete old raw files before a take**, or you will look at yesterday's.
- One page load is one hour of the day. A street hold needs 5 GB free and may run up to 350 seconds; other holds stay under 180.
- Do not edit page code while a hold is loading.

### Stage

`heroset.py`, function `one`. Street position `home-kerb`, camera looking along -x, so the camera's right is -z. `WAY['t']` and `WAY['w']` hold the lens, the distance and where each of the four stands; **these are locked**, the page's type is laid round them. Ear tops stay under 40 per cent of the height upright, 39 wide.

`WO` lists what is taken off the set. `walkers` is the neighbours and the cyclist. `NECK`, `HOLD` and `GRIP` are the two posed arms and the box. Someone moved between two shots of one hold can stretch a leg: give them a slightly new x or z, which mounts them afresh, and 8 to 12 steps to settle.

### Light

- **Morning:** painted sky dome (`SKY['m']`), warm key from the front left, low sun behind, and in the wide picture that sun is three weak lamps, or the wet road shows a hard bright column.
- **Evening:** the game's own sky (`sky=False`, clock 18.55, clear weather). A plain lamp lights the whole city after dark, so these are spots with `reach`; the rear one is `soft`, or it throws hard shadows on the road. `DIM` turns the city's lights down.
- **Night and afternoon:** `put('n', ...)` and `put('d', ...)` with `h='n'` and `h='d'`, clocks 22.6 and 13.0, following the evening's lines at the bottom of the file. The `n` lamps are the first guess and its smoke is still .45; use .28. Try the game's own sky first in both. Afternoon type is ink (`exact.py ... ink`), night is snow. Send upright first and each one alone.

### Rent day

`?set=rent` (`RentSet.tsx`, `rentJar.ts`), plan `rentset.py`. First look: `docs/screens/d21-media/rent/rent-set-first-look.jpg`. What it needs:

- **It is far too orange.** Try the wall `#fff0de`, sun `#ffcf9c` at 3.1, sky light `#fff3e6` over `#e2b491` at 2.1, the two fills `#ffc9a4` at .6 and `#ffe0c0` at 1. Not tried yet.
- **The table is the gallery's oak one, and the wall is a plain plastered one.** The order asks for the flat's own table (white, `kind: 'table'`) and the flat's wall. Decide which, and record what was used.
- The window's shadow falls on the floor plane too when `floor=` is on: leave the window out for cut-outs.
- **The game has no rent jar.** This one is modelled in code for the page; the record must say so. The label's letters fell back to a plain face: load Mona Sans before drawing it.
- The jar's shadow is cut by the frame at the right: move the camera a little right, or widen.
- Cut-outs keep the canvas and feet of today's files in `media/landing/cast/`. The Boss is last, after the bodies lane's colour for each kind of place.
- The order is `docs/team/t23/landing-props.md` on `t23-lead`. The version on `t23-landing` is older and speaks of a sofa.

### Today's flat, 07:30

One take, `StillStage` with the flat (`?set=` list in `stills/main.tsx`). The brief is the first section of the same order: camera at a raccoon's eye height, 35 to 40 mm, low sun from the left, the fridge's cold light second. No burnt-out white shirt, nobody's back to the lens, fridge, cooker and table all clear, the Freeloader's face between 25 and 60 across and 38 and 56 down.

### The grip, and the shard of skin

`?set=fridge`, plan `gripset.py`. The hand is right: three fingertips over the lid, thumb at the pot's side. The fault: **a brown shard of the arm shows through the yellow sleeve near the right edge** (`docs/screens/d21-media/rent/grip-shard.jpg`). His upper arm's skin pokes out where the sleeve folds. Six twists of the arm move it and none remove it.

The plan now in `gripset.py`, never run, keeps more of the arm (`alone`, a lower share) and turns the sleeve another way. If that fails, two honest ways out: crop so the arm leaves the frame before the shard, by moving the camera and keeping the lid where the page needs it, or let the bodies lane pull the skin in under the sleeve, which would mend it in the game too. **Do not paint it out.**

Then cut two layers: `arm-grip-front` is the arm's pixels inside the pot's outline, `arm-grip-behind` is the rest.

## Tests

| Check                                                             | Result                                                    |
| ----------------------------------------------------------------- | --------------------------------------------------------- |
| Landing's contrast rule, every pixel, all six evening files       | Pass (with `exact.py`, my copy of `heroContrast.test.ts`) |
| eslint and prettier on the stills folder with the patch           | Pass                                                      |
| Client type check with the patch, on both unlanded branches       | Pass                                                      |
| Landing's own `heroContrast.test.ts` with the evening in the page | **Not run**: the evening is not wired in                  |
| Site tests, end-to-end tests, a phone                             | **Not run**                                               |

## Where things are

The worktree `.claude/worktrees/fix-sit-clip-knock` stays, on the local branch `media-hands-local`, which merges two other lanes and **must not be pushed**. Every raw frame of today is in the session's scratch folder under `d21/media/raw` and will not outlive the machine.

Nothing on the page uses these any more, and nobody has deleted them: `landing/hero-*-empty`, `landing/hero-*-cast`, `news-bosslady`, `news-upright`, `news-upright-tall`, and the fields `HERO_SCENE`, `HERO_CAST`, `CAST_PIECES`.
