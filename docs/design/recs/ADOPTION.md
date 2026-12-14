# The adoption seam, as a patch

`docs/design/recs/adoption.patch` puts the first module into normal play: Flat
3B's living room gains a glass threshold onto a balcony. It is **not applied**.
It touches three files Lane 31 does not own, and waits for their owners'
agreement through the coordinators.

**Apply:** `git apply docs/design/recs/adoption.patch`

**What it changes:**

| File                                        | Owner   | Change                                                                |
| ------------------------------------------- | ------- | --------------------------------------------------------------------- |
| `apps/client/src/scene/HouseScene.tsx`      | Lane 7  | Mounts `<InteriorModules interiorId night />` beside `<Apartment />`  |
| `packages/sim/src/world/obstacles.ts`       | Lane 7  | `buildObstacles` returns `withThresholds(..., thresholdsIn(id))`      |
| `packages/content/src/apartment/flat-3b.ts` | Lane 7  | `wall-north` gains the opening for the glass: `{ at: 5.5, width: 3 }` |
| `packages/content/src/recs/placed.ts`       | Lane 31 | `PLACED_THRESHOLDS['flat-3b']`: 3 m of sliding glass, a 1.8 m balcony |

`InteriorModules` and `thresholdsIn` are already on the branch and draw nothing
until a threshold is placed, so the first two changes alter no place by
themselves.

**What was checked with it applied (14 December), then reverted:** `pnpm
typecheck` passed, and `vitest run packages/sim/src/world packages/sim/src/recs
packages/content/src/apartment` passed (the one failure in that run was Lane 31's
own review-board test, since fixed, and not from the patch).

**What was not checked, and is the owner's to look at before it lands:**

- It has not been run in the game or photographed. Nobody has walked through it.
- Flat 3B's north wall already carries objects along it (a shelf and the kitchen
  window near x = 11.4). Anything standing between x = 4 and x = 7 at z < 0.5 is
  now in a doorway and must move.
- Outside the north wall is the building `Surround` draws. The balcony reaches
  1.8 m beyond the wall and may meet it; `Surround` may need a gap there.
- The room camera's cutaway and the `?void` test (`tests/e2e/no-void.spec.ts`)
  have not been run against the new opening.
- The full `pnpm test` was not run with the patch applied.
