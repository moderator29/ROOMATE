# Sheet build status — 9 December (INCOMPLETE: lane stopped)

The sheets lane was stopped by the coordinator part-way through. This table
is the audit as far as it got. **"Built" means a builder exists in
`apps/client/src/scene/props/kinds/`. "Placed" means some place's data puts
it in the world.** Rows marked *unplaced* are built but nobody sees them
yet. Silhouette checks against the sheets were not yet done by screenshot
for the new builders.

## `bonus-games-room-and-living.png`
| Cell | Built | Placed |
|---|---|---|
| Bar counter | `venue.ts` barCounter | The Long Night |
| Bottle shelf | `lounge.ts` bottleShelf (new) | *unplaced* |
| Pool table | `games.ts` | The Long Night, games end |
| Table football | `games.ts` | The Long Night, games end |
| Dartboard cabinet | `games.ts` (invented target, per review) | The Long Night |
| Fridge | `kitchen.ts` (flat's own form, not the sheet's) | Flat 3B kitchen |
| Vending machine | `lounge.ts` (new, no brand) | *unplaced* |
| Beanbag | `venue.ts` | The Long Night |
| Hanging egg chair | `lounge.ts` (new) | *unplaced* |
| TV unit | `living.ts` tv + tvStand | Flat 3B living room |
| Bookcase | `lounge.ts` (new) | *unplaced* |
| Sofa | `living.ts` | Flat 3B |
| Ottoman | `lounge.ts` (new) | *unplaced* |
| Rug | `living.ts` | Flat 3B |
| Wall shelf | `lounge.ts` wallShelf (new) | *unplaced* |
| Side table | `lounge.ts` (new) | *unplaced* |
| Pouf | `lounge.ts` (new, blue or green by id) | *unplaced* |
| Fan | `lounge.ts` deskFan (new) | *unplaced* |
| Clothes rail | `lounge.ts` (new) | *unplaced* |
| Speaker | `venue.ts` | The Long Night |

## `bonus-venue-entertainment.png`
DJ desk, pool, darts, jukebox, foosball, popcorn cart, drinks dispenser
(`drinks-machine`), rope barrier, beanbag, fireplace, barrel table, round
table (`cafe-table`), plant, folding screen, speaker: **built and placed**
in The Long Night. Bookcase, projector screen, mic stand, stage lights, pouf:
**built (new, `lounge.ts`), unplaced**.

## `batch-2A-social-venue-kit.png`
Built and placed (venue or square terrace): bar stool, banquette, armchair,
pendant, stage, speaker, DJ desk, round table, plant, coat stand, cake
display (`display-case`), A-board (`menu-board`, blank), cup station
(`bin-station`, no recycling symbol). Built new in `cafe.ts`, unplaced:
café counter with till, coffee machine (invented, per review), table lamp,
tray with cups. Tables-and-chairs sets: `table` + `chair` exist; no café
placement yet. **No café exists yet** — the plan was a terrace on the paved
ground south of The Long Night on Fairlight Square.

## `batch-2D-park-and-square.png`
16 of 20 built and placed on Fairlight Square (`square.ts`): bench, picnic
table, fountain, tree, flower bed, bin, lamp post, gazebo (`bandstand`),
noticeboard (blank), playground, swing, drinking fountain, bike rack, fence,
arch, sculpture. Built new in `recreation.ts`, unplaced: park chair, potted
tree, round stage, outdoor gym.

## `2026-12-09-tools-kit.png` — NOT BUILT
None of the fifteen tools has geometry. The catalogue already sells them
(`catalogue/gear.ts` TOOLS) and the hardware stall stocks them, but a carried
tool draws as a generic carton (`scene/things/thingParts.ts`). An uncommitted
draft `packages/content/src/itemLooks.ts` maps catalogue ids to looks.

## Icon sheets
- `batch-C-floor-marks.png`: all 15 built (`scene/feel/floorMarkParts.ts`),
  centres opened out as the review asks.
- `batch-A-reaction-marks-REDO.png`: 4 glyphs drawn (`ui/ReactionMark.tsx`:
  heart, alert, question, zzz — drawn shapes, not type). The other cells are
  NOT built; the mark set is fixed by `EmoteMark` in the protocol.
- `batch-D-chip-icons-REDO.png`: 4 drawn (`ui/ChipIcon.tsx`), mitten paws.
- `2026-12-09-glossy-icons-render-2.png`: NOT built.

## Added late, NOT started
Bedroom, kitchen, cleaning and electronics kits (except arcade cabinet,
projector and speaker set, built in `lounge.ts`, unplaced). Mess-and-repairs:
all 15 states already built (`kinds/mess.ts`, `apartment/mess.ts`); the five
faults (drip, crack, pipe, chair, bulb) have no sim system raising them.
