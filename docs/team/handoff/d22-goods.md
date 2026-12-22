# Goods lane hand-off (d22-goods, 22 December 2026)

## Done and proven

- 311 goods in the registry (32 before): 24 bath, 18 desk, 46 plug-in, 17 home, 21 kitchen, 14 bedding, 8 plants,
  14 cleaning, 32 tools, 21 travel, 31 hobby, 23 oddments, 10 floor pieces, plus the first 32. No downloads, no generator.
- `pnpm goods:measure` on the pushed code: 941 passed, 311 skipped (the skips are the "row matches the measure" test, off
  while it writes; run plainly, it passes too). It proves near is at most 2,000 triangles, far at most 300, every
  good stands on zero, and size and weight are the same in every colourway.
- Rows are split: `goodsRow.ts` (types), `goodsRowsHome.ts`, `goodsRowsShop.ts`. 13 corner-shop ids were added to `SAME_AS`.
- Earlier commit c9d125e7: priced tickets, grips, `goods-bay-<name>` objects, the `general` bay.
- Pictures: `docs/screens/d22-goods/preview-*.jpg` are from a small software renderer, not the game: shapes, colours and
  labels are true; light, shadow and gloss are not. All 13 were looked at. `real-*` are the game's renderer, before this batch.

## Not proven / not run

- None of the 279 new goods has been seen in the real renderer, or at play distance. No score is claimed for them.
- Whole-repo typecheck: NOT RUN. The scoped `tsc` over goods and content is clean on the pushed code.
- eslint on the new files: NOT RUN.
- Guards and the plain goods test were run together: 1,394 passed, 1 failed. The failure is `ledger` (A-078,
  `docs/screens/t22-design/kit/`), a folder this sparse checkout leaves out. `oneLook` failed on c9d125e7 (two
  `.toUpperCase()` calls I pushed) and passes now.
- Far versions have only been counted, not looked at. Grips (`GRIP_AT`) are defaults for every new good: handles need places.

## Faults seen in the previews

- bedding: floor cushion's corner tassels float clear of it; bean bag seams dip in and out of the cloth; the pair of
  pillows does not touch; fitted sheet's elastic floats; eye mask covers its label (also the travel one).
- plants: potting soil label is buried in the bag (only "LE" shows).
- bath: the white mirror faces read blank; toothpaste label is on its side or hidden; shower-gel label edge is ragged.
- kitchen: bin liner and foil labels are cut or crossed by shadow. cleaning: "WHO WAS IT" and "HAIR AGAIN" are cramped.
- tools: screws, nails and puncture tins print dark on dark in blue and red ways; the puncture tin's lid is shut over its patches.
- travel: beach towel stripes only cover a patch. hobby: tent door pole crosses the opening; fishing rod's boot hangs oddly.
- oddments: old key was hidden behind another good, not seen; wind chime clapper touches the base; gnome's rod is hard to read.
- floor: storage trunk's rear corner cap shows through; sofa bed blanket is a slab; coat stand's coat is stiff.

## Commands

Copies of my scratch tools are in `docs/team/handoff/d22-goods-tools/` (`.txt` so nothing lints or runs them). They carry
absolute paths to this machine's scratchpad and worktree: change those first.

- `tsconfig.local-goods.json` goes in `apps/client/` untracked. tsx needs it: content has no dist, so
  `npx tsx --tsconfig apps/client/tsconfig.local-goods.json <script>`. Scoped check: `npx tsc -p` the same file
  (three node-type errors in goods.test.ts are the config's, not the code's).
- Preview without a lock or GPU: `run.sh atlas out.jpg <ids|all|bay:general> [way] [cols] [far] [turn] [cell] [WxH]`,
  about 15 s. `atlas` re-exports the label sheet first and needs vite on 5199.
- Weights over budget, by piece: `tsx weigh.ts`. Measure and test: `pnpm goods:measure`.
- Real shots: `cd apps/client && npx vite --port 5199 --strictPort`, then
  `flock -w 2400 /tmp/roomate-render.lock npx tsx tools/goods/shoot.ts http://localhost:5199 <outdir> "name=query@WxHxDPR"`.
  `?bay=general` is the bay. Use a background run with a long limit: the lock queue once took 15 minutes.

## Traps

- `pnpm goods:measure` writes an unformatted file: run prettier on `goodsMeasures.ts` after it.
- vite reloads on first visit, so the atlas script can fail once; `run.sh` retries.
- A shelf is clear for about 0.30 m; taller things belong on the floor or the top shelf.
- The sheet holds 128 priced tickets a session. After that a good shares the plain ticket.
- Colourways must not change size or triangle count, or the test fails.
- docs/screens and docs/refs are outside the sparse checkout: add pictures with `git add --sparse`.

## Next three steps

1. Fix the faults above, run eslint, then shoot the real thing at 390x844 (DPR 1) and look at it.
2. Lift the bay to 8: ink back board, charcoal ticket rail, strip light under shelves, coloured header. Add named bays in
   `goodsBays.ts` for mall and Market Row fronts first (bath, tech, books, home, travel), then kitchen, plants, tools, bedding.
3. Write the commerce patch in docs/team (`hasArt` to `fitToSell(itemId) || hasGoodsModel(itemId)` in
   `packages/content/src/art.ts`; a `goodsProp(itemId)` branch in `propShapeFor`, `apps/client/src/thumbs/shapes.ts`), the
   hold adapter to the everyday lane's `paw.ts` (cylinder to `wrapped`, handle to `fisted` or `byHandle`, pinch to `pinched`,
   tray and two-paw to `onPalm`), the note on placing a bay (`kind: 'goods-bay-<name>'`, size from `GOODS_BAY`), and
   update goods-audit.md, DECISIONS (sheet is 2048 px, not 1024), IDEAS and TODO.
