# Goods lane hand-off (d22-goods, 22 December 2026)

311 goods are built in code; 308 are fit to sell. Every one has been looked at in the game's own renderer at 390x844, near and in its light model. Pictures: `docs/screens/d22-goods/`.

## What is where

| What                                                        | File                                                                          |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Is a thing sold with a model? (light, for the first screen) | `packages/content/src/props/goodsSale.ts`: `hasGoodsModel`, `GOODS_HELD_BACK` |
| Rows, sizes, how a paw takes it                             | `props/goods.ts`: `GOODS_PROPS`, `goodsProp`                                  |
| Named stock lists and the bay's size                        | `props/goodsBays.ts`: `GOODS_BAYS`, `GOODS_BAY`                               |
| Makers, labels, shelves                                     | `apps/client/src/scene/props/goods/`                                          |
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
<ModelBoundary name="the shop goods" fallback={<GoodsComing />} fade={false}>
  <GoodsBays bays={BAYS} near={false} />
</ModelBoundary>;
```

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
  pnpm exec tsx tools/goods/shoot.ts http://localhost:5199 <out> @near   # or @far, @bays, or one name=query@WxHxDPR
```

One page load, about one picture a second. `/goods.html` is the stage; its options are at the top of `apps/client/src/dev/goods/main.ts`.

## Traps

- Colourways must not change size or triangles, or the test fails.
- The makers' light versions are drawn by angle: put a label on with `hugging` and the body's own sides, or its corners come through.
- Do not edit client or content files while a shot is running: the page reloads.
- The scratchpad is shared between lanes on this machine: use a folder of your own.
