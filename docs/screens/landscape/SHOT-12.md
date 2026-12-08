# Shot 12 — the landscape HUD at the four playing sizes

> `docs/GRAPHICS.md` §8 asks for the HUD photographed at each playing size,
> with what is visibly wrong named before it is fixed. Lane F, 8 December.
> Frames: `flat-844x390.png`, `flat-780x360.png`, `flat-1180x820.png`,
> `flat-1440x900.png` (and `flat-390x844.png`, which only proves the rotate
> card). All at `deviceScaleFactor: 2`.

## §1 — is the interface text sharp at every resolution?

Yes, and it is sharp for a structural reason rather than a lucky one. Every
word in the HUD is DOM text on its own layer: nothing in `apps/client/src/hud`
draws type into the canvas, and the only `transform: scale` in the HUD
stylesheet is in the press and breathe keyframes, which never rest on a
fractional scale. The 3D render resolution is capped separately
(`dpr={[1, 2]}` on the Canvas in `scene/HouseScene.tsx`, lowered further by
the ladder in `perf/AdaptiveQuality.tsx` when frames drop), so the room can
drop to a lower pixel ratio on a tired phone without the readings going soft
with it. Checked in the frames above at 2x: the meter labels, the clock and
the action pill's second line are all crisp.

## §6 — is the world ever buried under the interface?

**Before: on a tablet and a desktop, yes.** A seven-item tab bar was docked
across the bottom of the room — Home, Shop, Bag, Map, Friends, Ranks, Events
— and the quest card sat on top of it. Two faults in one: it broke CLAUDE.md
§3 ("panels are side sheets, not bottom sheets", "the middle of the screen is
the game"), and it was a second, duplicate navigation for the seven
destinations the phone had just taken over. **Fixed:** the bar is gone, the
phone is the one hub at every size, and the cards sit back down on the bottom
edge.

## What was visibly wrong, size by size

### 844x390 — the main target
1. Nothing collided, but Ranks had no door on the phone: it was the one
   in-flat destination reachable only from the pause map. *Fixed — Ranks is
   now the ninth app, in the You group.*
2. The ninth app pushed Events below the fold. *Fixed — on a short screen
   each group lays its apps out in one row and the whole grid fits again.*

### 780x360 — the small phone, worst case
3. **The household pill shrank under its own contents** and "3/4" slid out
   past its edge onto the daylight icon. The meters held a fixed 300px
   column and left the readings beside them 450px to stand in when they
   needed nearer 480. *Fixed — the meters take 32% of the bar instead.*
4. **The pause button and the wheel overlapped by sixteen pixels.** Four
   rungs at full size do not fit in 360px of height. *Fixed — the wheel's
   button comes down to 56px on short screens (still well over the 44px
   floor), its rung drops, the action cluster tightens, and the pause button
   tucks up under the bar.*
5. **No rule was watching those two circles.** The layout spec measured nine
   pairs and not that one. *Fixed — two rules added, pause against the wheel
   and pause against the ways out, and both were proved to fail by moving
   the pause button into the wheel before they were committed.*

### 1180x820 and 1440x900 — tablet and desktop
6. The docked tab bar, above.
7. **The quest card lay across the tab bar's top edge** at both sizes, and on
   desktop the bar's last tab nearly touched the gold action pill. *Fixed
   with the bar: the cards return to the bottom edge, clear of the stick.*

## Still open, named rather than quietly left

- The top bar is a full-bleed slab roughly 17% of a 390px screen. It is the
  founder's own board (`refs/brand/11-roomate-ingame-hud-board.png`) and it
  is not being changed on lane F's judgement, but it is the single heaviest
  thing between the player and the room, and it is worth his eye.
- `apps/client/src/hud/FlatTabs.tsx` has no importer left now that the bar is
  gone. Lane F did not write it and does not delete files it did not write:
  flagged for the coordinator.
