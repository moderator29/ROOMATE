# Goods lane hand-off (d22-goods, 22 December 2026)

311 goods are built in code; 308 are fit to sell. Every one has been looked at in the game's own renderer at 390x844, near and in its light model. Pictures: `docs/screens/d22-goods/`.

## The final round, for whoever takes this lane over

You need nothing but this branch. Do it in this order.

1. **Merge the base** that carries load's door fix (7969b0d4f in the coordinator's tree; `git log -S"fillingComing" -- apps/client/src/perf/worldLoad.ts` must find it). Expect conflicts in `docs/DECISIONS.md` and `docs/IDEAS.md` only: keep both sides. For anything under `apps/client/src/perf`, the base wins: this lane changes nothing there.
2. **Make the switch:** `git apply docs/team/handoff/d22-goods-switch.patch`. Today the goods are announced with `PlaceComing`, so they count as the place itself, and after load's fix a lost download would keep a player outside. The patch adds `scene/props/GoodsComing.tsx` (`fillingComing()`), uses it in `Prop.tsx`, and brings four tests: goods fill the place and are not the place; they landed; they were lost; he left first. All four pass against load's 3153732cf. Then delete the patch file.
3. **Check that exact commit,** each its own call: `/home/user/lanes/heavy.sh pnpm exec tsc --build`, then `pnpm lint` (`NODE_OPTIONS=--max-old-space-size=6144`: it dies at 4 GB), `pnpm test`, `pnpm build:client`.
4. **First load** (render lock): `pnpm perf:first-load`. It must pass 8 MB (6.52 on e314589f8) and `docs/perf/first-load.json` must not name a `ShopGoods` chunk of the goods' own. Then `git checkout docs/perf`.
5. **Shaders:** `pnpm perf:shaders --build --dist <folder>` through heavy.sh, then `pnpm perf:shaders --dist <folder>` under the render lock. The base stood at 123 of 127. This lane adds no material.
6. **The door, three ways.** `git apply docs/team/handoff/d22-goods-green-crate.patch`; in `packages/content/src/city/grocer.ts` stand him at the mat for the picture (the counter's `interactAt` to `{ x: 5.2, z: 8.3, facing: 20 }`); start a fresh server; then `tools/goods/door.ts` with `late`, `never` and `fail` (its header has the command; one hold each). Wanted: `late` opens within a few seconds on bare shelves and the goods ease in; `never` and `fail` open on bare shelves and he can walk; none says STILL SHUT. `door.ts` is a tidied copy of the script used here and has not itself been run. Put `grocer.ts` back.
7. **Film the shelf life** in that same shop, with at most two bays so that they are near: the price card on `general` swings when he walks past within 1.1 m, the fly on `home` circles the fruit bowl every 6.5 s. Nobody has seen either move. Both must be still with reduced motion on.
8. **Hand the hash to commerce and places**, with the two install patches (the Green Crate, the mall's windows).

After that, in this order: the windows seen in the mall; session D's eight foods (below); toy and sport bays.

## Where it stands

| Commit    | What                                                                  | Ran and passed                                                                                                             | Not run on it                                                |
| --------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| e314589f8 | Goods, ten bays, held data, late loading                              | typecheck, lint, 11,337 tests, build, first load 6.52 MB                                                                   | shaders                                                      |
| d7bf3e89c | With base 2a251fca1 and the door's own wait                           | typecheck, lint, 11,477 tests, build, door late, never and fail in the game                                                | first load, shaders                                          |
| 64b9313a4 | Bare shelves, windows, life, the six household models, base 3b3db7284 | typecheck, lint, 11,655 tests                                                                                              | build, first load, shaders, door                             |
| 61c24cc13 | Lit bays and windows, real pictures                                   | 6,055 scene, content and guard tests                                                                                       | typecheck, lint, all tests                                   |
| the tip   | A stand of its own for every shop, the modern basin's upstand         | whole-repo typecheck (before `tools/goods/door.ts` was added), eslint on the files changed, the window, wall and kit tests | whole-repo lint, all tests, build, first load, shaders, door |

**Bay scores:** first glance 8, density 8.5, material 7.5, **life 5 (lowest: nobody has seen it move)**, motion not scored, tickets 8.5, identity and humour 8.5, uniform 8. **Windows:** no score until one is seen in the mall.

**The household models:** mug 424 triangles, slippers 788, laundry basket 1,076, toilet 1,364, basin 1,244, sink 804. They are in the flat and the other homes, except the sink: homes draw the approved model file, so ours is only in item pictures. b172d2262 moves the toilet's sit point from 0.42 to 0.30; nothing in the running game reads it yet, and nobody is seated on the pan.

**The modern basin's tap** now comes out of a stone upstand that is part of the piece, so it is never in the air. The drawer still hangs from the wall. `scene/props/wallHung.test.ts` fails any home that places the modern basin or toilet without a wall behind it. No home uses either today.

**Session D's eight foods** (d71328192 on `origin/t23-games2`; take them only once they are on the base): carrot-bunch, white-onion, mushroom-box, potato-sack, sweet-potato, spring-onion, bell-pepper, sweet-banana. Move each row from `PRODUCE_PROPS` to `FOOD_PROPS` and its maker into `MAKERS`, add its picture, measure grip and solid, look at it at shelf distance, then put it on the grocer's shelves. Leave the makers in `food/produce.ts`: the pan's cut pieces build on them. Some near models are over 2,000 triangles (up to 2,284); bring them down with that lane's agreement.

**Other lanes' files changed here:** `scene/ModelBoundary.tsx` (`fade="once open"`), `thumbs/shapes.ts`, `stills/food/stillFood.ts`, `content/props/food.ts` (a type), `content/points/kindPoints.ts` (the toilet), `scene/props/kinds/*` (the six models).

## What is where

| What                                                        | File                                                                          |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Is a thing sold with a model? (light, for the first screen) | `packages/content/src/props/goodsSale.ts`: `hasGoodsModel`, `GOODS_HELD_BACK` |
| Rows, sizes, how a paw takes it                             | `props/goods.ts`: `GOODS_PROPS`, `goodsProp`                                  |
| Named stock lists and the bay's size                        | `props/goodsBays.ts`: `GOODS_BAYS`, `GOODS_BAY`                               |
| The empty shelving, drawn with the room                     | `scene/props/goodsShelving.ts`                                                |
| Makers, labels, stock                                       | `apps/client/src/scene/props/goods/`                                          |
| The only way in from the game                               | `scene/props/LateGoods.tsx`                                                   |
| Written by `pnpm goods:measure`, never by hand              | `goodsMeasures.ts`, `goodsHeld.ts`, `goodsIds.ts`                             |

Held back, code kept: `fishing-rod`, `nail-clippers`, `telescope-small`.

## Placing a bay

A bay is 1.8 wide, 0.4 deep, 1.54 tall, its middle at its own origin, front to +z. Rows of them stand side by side at 1.8 m.

**In a room of objects** (`InteriorDef`), one object each. All the bays and loose goods of a room are joined; with more than two bays in the room, all are drawn light.

```ts
{ id: 'bay-bath-1', kind: 'goods-bay-bath', room: 'shop', x: 2, z: 0.32,
  width: GOODS_BAY.width, depth: GOODS_BAY.depth, height: GOODS_BAY.height, rotation: 0, solid: true }
```

**Anywhere else** (a mall unit, a shop front), fetch the component with the place and give it all the bays of a shop at once. Import it only from a file that is itself fetched late, or the guard fails.

```tsx
const GoodsBays = lazy(async () => ({
  default: (await loadChunk(() => import('../../scene/props/goods/GoodsBays.tsx'))).GoodsBays,
}));
const BAYS = [
  { name: 'bath', at: [0, 0, 0], turn: 0 },
  { name: 'bath', at: [1.8, 0, 0], turn: 0 },
] as const;
<ModelBoundary name="the shop goods" fallback={<GoodsComing />} fade="once open">
  <GoodsBays bays={BAYS} near={false} />
</ModelBoundary>;
```

The room draws the shelving itself, so a shop whose goods are late stands there with bare shelves and their price rail. A few bays have one live thing (`GOODS_BAY_LIFE`: a price card that swings when somebody passes, a fly on the fruit), asleep beyond 4.5 m and still for a player who asked for less motion.

`near` true builds the front row in full: for the bay he stands at, not the whole shop. Several bays of the same or different names cost the calls of one.

| Bay       | Near: calls, triangles | Light: calls, triangles | For                                                          |
| --------- | ---------------------- | ----------------------- | ------------------------------------------------------------ |
| `bath`    | 4, 52,636              | 4, 14,078               | Well Kept, Velvet Hour, Aisle Nine                           |
| `tech`    | 5, 47,878              | 5, 12,300               | Fullbar, Callbox, Case Closed, Pocket Stop                   |
| `books`   | 3, 28,522              | 3, 7,102                | Dog-Ear Books; on the Row, Half Moon Books and Paper Lantern |
| `home`    | 5, 44,893              | 5, 12,040               | Nestwell                                                     |
| `travel`  | 4, 36,754              | 4, 9,140                | the airside shop, a luggage shop                             |
| `kitchen` | 5, 40,626              | 5, 9,331                | Nestwell, Aisle Nine                                         |
| `plants`  | 3, 49,118              | 3, 12,490               | Late Bloom                                                   |
| `tools`   | 5, 39,726              | 5, 11,121               | the hardware stall                                           |
| `bedding` | 3, 24,014              | 3, 3,188                | Nestwell                                                     |
| `general` | 5, 46,133              | 5, 10,804               | corner shops: The Late Shelf, Still Open, Aisle Nine         |

No bay yet for Tumble Box (toys) or Full Stretch (sport): the goods exist (`hobby` aisle), the lists do not. Clothes shops have no goods at all: garments are another lane's.

Each shadow-casting surface is drawn once more into the shadow map. Sizes to plan with: a whole interior is at most 300,000 triangles and a view 150 calls, so one near bay and the rest light.

## The Green Crate, ready to install (for the places lane)

`git apply docs/team/handoff/d22-goods-green-crate.patch`, then `pnpm exec vitest run packages/content/src/city` (it passes with the patch on). It changes one file, `packages/content/src/city/grocer.ts`, and only adds to it: the food shelves, the window, the till and its standing place stay.

It makes an island of three bays just inside the door: `general` across the end, facing the door, with `kitchen` and `bath` back to back behind it. Picture, 390x844, him standing at the door mat: `docs/screens/d22-goods/game-shop-island-390x844.jpg`. The whole view is 38 calls and 132,857 triangles, with the bays light because there are three.

How to place bays in any other shop:

1. The camera looks north-west across a room (towards low x and low z). A bay shows its goods when it faces +z (`rotation: 0`) or +x (`rotation: 90`). One that faces `270` or `180` is seen from its back until he walks round it.
2. Put the first bay 1.5 to 2 m from where he comes in, north-west of him. The same island north-east of the door did not appear in the picture at all; five bays on the far wall were small, behind an empty floor (`game-shop-shelf-390x844.jpg`: 33 calls, 163,245 triangles).
3. Make an island: two bays back to back, their middles 0.4 m apart, and a third across the end nearest the door, its middle 1.1 m from theirs. Leave 1 m or more to walk round it.
4. Put the till further in, so he passes the goods to reach it.

Before it goes to players: the till does not sell these goods yet, and the tickets show the catalogue's price, not this shop's 0.94 (both under "For commerce").

The floor in that shop: `packages/content/src/palette.ts`, `FLOOR.boardRun` is 1.9 m, `boardWidth` 0.34 m and `boardJoint` the orange `#b2865f`, drawn by `roomFloor` in `apps/client/src/scene/Apartment.tsx` for every room whose floor is `board`, the flat's included.

## Shop windows (for the places and districts lanes)

Six to ten chosen things a front, before a lit board: `GOODS_WINDOWS` in `props/goodsWindows.ts`, built by `goods/window.ts`. One list for each side of the door. What they stand on is the shop's own (`GOODS_WINDOW_STANDS`, built by `goods/stand.ts`): ten shapes, no two shops alike, and no shape twice on one floor of the mall. `window.test.ts` reads the mall's real order from `MALL_UNITS` and fails if that changes; on the old window code it finds 1 kind of stand where there must be 16.

| Name                | Shop              | Stand   | Triangles across the walk | He is at the glass |
| ------------------- | ----------------- | ------- | ------------------------- | ------------------ |
| `fullbar`           | Fullbar           | tiers   | 2,236                     | 6,774              |
| `callbox`           | Callbox           | drums   | 1,528                     | 4,504              |
| `late-bloom`        | Late Bloom        | logs    | 2,645                     | 7,446              |
| `tumble-box`        | Tumble Box        | bricks  | 2,177                     | 6,861              |
| `well-kept`         | Well Kept         | slabs   | 1,434                     | 4,550              |
| `velvet-hour`       | Velvet Hour       | cloth   | 1,690                     | 3,816              |
| `dog-ear-books`     | Dog-Ear Books     | books   | 2,418                     | 4,486              |
| `still-open`        | Still Open        | crates  | 1,932                     | 3,802              |
| `aisle-nine`        | Aisle Nine        | shelves | 2,292                     | 6,088              |
| `nestwell`          | Nestwell          | stools  | 2,455                     | 6,832              |
| `late-shelf`        | The Late Shelf    | crates  | 1,775                     | 4,646              |
| `half-moon-books`   | Half Moon Books   | tiers   | 1,620                     | 4,690              |
| `thimble-and-twine` | Thimble and Twine | cloth   | 1,346                     | 4,198              |
| `second-thread`     | Second Thread     | stools  | 1,893                     | 5,354              |
| `penny-loaf`        | Penny Loaf        | slabs   | 1,716                     | 6,022              |
| `copper-kettle`     | The Copper Kettle | shelves | 2,493                     | 7,103              |

Nothing for Glint Case, Off The Rail and Mirror Test: these goods hold no jewellery and no dresses.

**In the mall, ready to install:** `git apply docs/team/handoff/d22-goods-mall-windows.patch`. It adds one file, `scene/props/goods/MallWindows.tsx`, which works out every front's place from `unitContract`. It typechecks; nobody has seen it in the mall yet. Mount it once a floor, inside the group that moves the mall, where the mall is drawn:

```tsx
const MallWindows = lazy(async () => ({
  default: (await loadChunk(() => import('../../scene/props/goods/MallWindows.tsx'))).MallWindows,
}));
<ModelBoundary name="the shop windows" fallback={<GoodsComing />} fade="once open">
  <MallWindows level={level} />
</ModelBoundary>;
```

Then take away what those fronts show behind the glass today (`world/mall/shopFit.ts`, places' file): the display stands from 0.13 to 0.59 m behind the shop line. Look at each front at 390x844, across the walk and at the glass, and run `pnpm perf:frame` on that floor. The windows get no 8 until one has been seen there.

**Drawn for you.** Hand every front of a floor to `GoodsWindows` at once: three calls for all of them (painted things, printed labels, light strips), and at the one front he stands at (3.2 m) the two to four low things nearest the glass are in full: at most 6,000 triangles and two calls more, held by `window.test.ts`. `at` is the middle of the doorway on the floor, `turn` 0 faces +z, `aside` is from there to the middle of each side's glass (2.35 for a 7.5 m front). Fetch it late, as `GoodsBays` above.

```tsx
const WINDOWS = [{ name: 'callbox', at: [x, floorY, z], turn, aside: 2.35 }] as const;
<GoodsWindows windows={WINDOWS} />;
```

**Or poured into your own merge:** `placedWindow({ name, at, turn, aside })` gives placed parts; put them with yours before `paintParts` and only the labels are a new call.

## For commerce

1. `packages/content/src/art.ts`, the last line of `hasArt`: `return fitToSell(itemId) || hasGoodsModel(itemId);`
2. Thumbnails: `renderPicture` is already asynchronous. For `hasGoodsModel(id)`, `const { goodsParts } = await import('../scene/props/goods/index.ts')`, then `paintParts(placeParts(goodsParts(sameGood(id) as GoodsId), new Matrix4()))` as `buildProp` does. Use the `import()`: a plain import puts 89 KB (gzip) in the menus and the guard fails.
3. `canPicture` must say yes for them too. The goods' labels are inked after the typeface loads, so wait for `document.fonts.load('800 40px "Mona Sans"')` before the picture.
4. A ticket shows the catalogue's price. A venue with a `priceMultiplier` (the Green Crate, 0.94) needs that passed to the ticket before a bay stands in it.

## Joining the paws (`docs/team/held-grip.md` on `d22-everyday`)

`GOODS_PROPS[id].held` has `take` (the builder's inputs, and `at`, the point taken) and `solid` in that lane's own shape. What is left, once their `paw.ts` is on the base:

- `wrapped` to `wrapped(take.radius, take.height)`; `fisted` to `fisted(take.height)`; `byHandle` to `byHandle(take.back, take.top)`; `pinched` to `pinched(take.back, take.thick)`; `onPalm` to `onPalm(take.back)`.
- Their builders take the thing at x = 0 (and z = 0 for `wrapped` and `fisted`). Ours is at `take.at`: move the grip by that much, or the thing by minus it.
- `byHandle` wants the handle along z. When `take.along` is `x`, turn the thing a quarter first. `pinched` wants it lying down: when `take.thin` is `z` or `x`, lay it down first.
- `level` is on the row. None of these is food or drink, so none has a `mouth`, `liquid` or `bites`.
- The tools (hammer, spanner, pliers, saw stand, knife, chain, glue) are drawn on the shop card they hang on, and the card comes with them. They need a maker without the card before anybody uses one.
- 151 goods are `two-paw`, and that builder does not exist.

## Commands

```sh
pnpm goods:measure && pnpm exec prettier --write packages/content/src/props/goods*.ts
pnpm exec vitest run apps/client/src/scene/props/goods packages/content/src/props tools/guards/goodsLoadLate.test.ts
cd apps/client && npx vite --port 5199 --strictPort
flock -w 2400 /tmp/roomate-render.lock timeout 175 \
  pnpm exec tsx tools/goods/shoot.ts http://localhost:5199 <out> @near   # or @far, @bays, @windows, or one name=query@WxHxDPR
```

Views worth knowing, each as `name=query@390x844x2` with `+` for `&`: `view=bay+bay=home+cam=close`, `view=bay+bare=1`, `view=window+name=callbox`, `view=window+name=callbox+cam=near+side=left`, `view=household+name=toilet`, `view=household+name=basin+look=modern`.

One page load, about one picture a second. `/goods.html` is the stage; its options are at the top of `apps/client/src/dev/goods/main.ts`.

## Traps

- Colourways must not change size or triangles, or the test fails.
- The makers' light versions are drawn by angle: put a label on with `hugging` and the body's own sides, or its corners come through.
- Do not edit client or content files while a shot is running: the page reloads.
- Start a fresh server after a merge or any change under `packages/`: an old one serves old content beside new code. places' `tools/world/servedFresh.ts` checks for it.
- One hold of the render lock is under three minutes: `@windows` is 48 pictures and just fits.
- The stage has no bloom and its own sun: a colour looks greyer there than in a shop.
- The goods' label sheet is inked after the typeface loads. A picture taken before that has blank labels.
- Anything outside `scene/props/goods/` may only `import()` from it, or `goodsLoadLate.test.ts` fails.
- The scratchpad is shared between lanes on this machine: use a folder of your own.
