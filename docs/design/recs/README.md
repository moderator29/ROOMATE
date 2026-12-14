# Recommendation modules (Lane 31)

One note per item Lane 31 built from the W-list in `docs/IDEAS.md`. Each module is
new files only. An owning lane adopts it by the lines its note names; nothing in
an owner's file was edited to build it.

| Item | What                              | Data                                  | Rules                                   | Note      |
| ---- | --------------------------------- | ------------------------------------- | --------------------------------------- | --------- |
| W-01 | Review harness                    | `packages/content/src/recs/review.ts` | `packages/sim/src/recs/reviewCamera.ts` | `W-01.md` |
| W-02 | Lot recipes and the no-twins test | `recs/lots.ts`                        | `recs/lotRules.ts`                      | `W-02.md` |
| W-03 | Planter slot and glass threshold  | `recs/slots.ts`, `recs/threshold.ts`  | `recs/threshold.ts`                     | `W-03.md` |
| W-05 | Blue hour and light slots         | `recs/slots.ts`                       | `recs/blueHour.ts`                      | `W-05.md` |
| W-06 | Pool kit                          | `recs/pool.ts`                        | `recs/pool.ts`                          | `W-06.md` |
| W-11 | Roof park                         | `recs/roof.ts`                        | `recs/roof.ts`                          | `W-11.md` |
| W-12 | Estate gate and clubhouse         | `recs/estate.ts`                      | `recs/estate.ts`                        | `W-12.md` |
| W-18 | Street sections by district       | `recs/sections.ts`                    | `recs/sections.ts`                      | `W-18.md` |

Everything is exported from `@roomate/content` and `@roomate/sim`. The view code is
in `apps/client/src/world/recs/` and is seen at `/recs.html` (a developer page,
not in the production build).

**One convention for all of them.** A module is data in, three things out:

1. **Colliders** as the sim's own `Bounds`, to append to a place's obstacles.
2. **Anchors** (where to stand, sit, swim, ask) as `{ x, z, facing }`, facing in
   radians, 0 towards +Z, as `MoverState.facing` has it.
3. **Parts** for drawing, through `PartsView` in `apps/client/src/world/recs/kit/`.

Positions are in the owning place's own metres, the same space `InteriorObjectDef`
uses. Centres, not corners, as `ObjectDef` has them.
