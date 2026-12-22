# The frame budget, on one page

New here, or building a place? Start with `docs/perf/STAY-IN-BUDGET.md`: how to build it cheap. This page is the numbers and the rules.

Kept by lane `frame`. For anyone adding a place, a movement, a button or a person. The founder's rule is that the game must not get slower again, so a change to what is drawn or run each frame comes with before and after numbers, taken with the same command.

The scene budgets are the product's own (`packages/content/src/perf/budgets.ts`). The allowances under them are set by this lane, as shares of those budgets. Measured facts are marked **measured**.

## What a scene may cost, all in

Gate tier is `mid`, an ordinary phone. Every pass counts: the picture, the shadow map and the post stack.

| One frame, tier `mid` | Draw calls | Triangles | Textures | Geometry | Heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Outdoors | 150 | 300,000 | 150 MB | 64 MB | 300 MB |
| Indoors | 120 | 220,000 | 110 MB | 48 MB | 300 MB |

Market Row is still over on triangles, and on calls by night (`docs/perf/FRAME.md`), so a change there must take away at least what it adds. Raising a budget is a dated line in `docs/DECISIONS.md`.

## What one new thing may add

| New thing | Draw calls | Triangles | Per frame, in script |
| --- | ---: | ---: | --- |
| A place | the scene budget, less 40 calls and 70,000 triangles kept for people | same | nothing for what stands still |
| A person seen close | 6, shadow included | 24,000, shadow included (model under 12,000) | one mixer, one skeleton update |
| A person in a crowd | 0: a copy in the shared far draw | a few hundred | no React, no mixer |
| An animation layer | 0 | 0 | writes to the bones the rig already updates; no second `updateMatrixWorld`, no second mixer |
| A HUD element | 0 | 0 | 0 React renders while the player only walks |
| A prop | 0: merged or a copy | under 1,500 | nothing |
| A lamp | 0: painted light or the road's shared lights | 0 | never a new shadow-casting light |

A closer person, a better pose or a richer room is welcome. Pay for it with something nobody sees.

## Measure it, with one command

Start your own dev server, then take the render lock for one scene, under 3 minutes:

    flock -w 1500 /tmp/roomate-render.lock pnpm perf:frame --base-url http://127.0.0.1:<port> --scenes flat

It waits until the place has stopped arriving, walks a raccoon on an upright phone for 120 frames, and prints the average, the least and the most. If it says NOT STEADY, run it again. It gives calls and triangles for each pass, bytes uploaded, which React components rendered, and where the script time went. Run it before and after, and quote both. New place: add it to `tools/perf/scenes.ts` first.

- `pnpm perf:memory --scene <id>`: geometry by component, heap by function. `--snapshot` lists the heap by constructor.
- `pnpm exec tsx tools/perf/sameFrame.ts`: draws one stopped frame with and without the culling and shadow shortcuts, and counts the pixels that differ.
- There is no GPU here. Report calls, triangles, bytes and script time, never a frame rate. Script time is only comparable with itself, on a quiet machine.
- Dev-server memory reads high. **Measured**: the same street is 331 MB of heap on the dev server and 222 MB in a production-mode build.

## Banned, and what to do instead

1. **`setState` or a store write in `useFrame`.** Keep it in a ref and write to the object.
2. **Reading the clock or the needs in a component that holds a scene.** They change eight times a second, and everything under that component renders again. The nearer the root, the worse: the router once followed the clock to step an illness, and drew the whole app on every tick. What only has to run, not draw, subscribes outside React (`followClock` in `screens/life/lifeStore.ts`). Wrap the small part in `Live` (`game/Live.tsx`), or select a yes/no or a rounded step.
3. **Making things each frame**: `map`, `filter`, `sort`, spreads, `new Vector3`, `new Set`. Make them once and reuse them (`world/road/nearestLights.ts` shows how).
4. **A `useMemo` keyed on a number that drifts.** The flat's furniture was built again whenever cleanliness ticked down. Key it on what really changes (`game/useMess.ts`).
5. **A new shadow caster that never moves and is not registered.** Pass its mesh to `stillCaster` (`render/stillCasters.ts`) and its shadow is kept between frames. Never register something that moves, bends or dissolves. Small or flat things cast nothing.
6. **Many small meshes.** Merge what shares a material, or draw copies with one `InstancedMesh`.
7. **One huge merged mesh.** It is never off screen. Cut it with `perf/tileGeometry.ts` and draw the tiles with `render/TileBatch.tsx`: one draw call, and only the tiles in view. An `InstancedMesh` spread down a street has the same fault, since one copy in view draws them all.
8. **`frustumCulled={false}`** without a comment saying why.
9. **Walking the whole skeleton inside a loop.** Update only the limb that moved. **Measured**: fixing one such loop cut seat fitting to about a third, with identical clips.
10. **A new full-screen pass, or a second set of edge samples.** The post stack has the only one.

11. **A new list or object each render or push that says the same as the last.** React compares by identity. `items={[]}` rebuilt everything outside the flat's window; the store's `patch` now hands back what did not change (`game/keepSame.ts`), so add a worked-out field to its list.
12. **One size for every device.** How many full raccoons, how near a car is drawn in full, which passes run: all in `GRAPHICS_TIERS` (`packages/content/src/graphics.ts`).
13. **Cutting a straight line into metres.** `bendsOf` (`world/road/geometry2d.ts`) keeps the ends and the bends. **Measured**: the roads went from 181,000 triangles to 64,000 with the same ground covered.

`perf:frame` names both ends of it: "set off by" is the state that began a render, with its old and new value, and "drawn" is the component behind each draw.

## Before you hand back

Quote before and after from `perf:frame` for the scene you touched, and say what paid for anything that went up. If a scene is over budget, name it; this lane will help find the cost.
