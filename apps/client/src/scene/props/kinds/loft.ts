/**
 * The rebuilt home's own pieces (`look: 'loft'`), built to a raccoon's sizes.
 *
 * Real construction, softened: joinery with thickness and shadow gaps,
 * stuffed upholstery, cloth that folds, a fire with logs in it. Each is a
 * list of parts merged with the room, so a whole living room of them costs
 * one draw for each surface. In the object's own space: x along its width,
 * z towards the room, the floor at 0.
 */

import type { InteriorObjectDef, ObjectKind } from '@roomate/content';
import { ball, box, cylinder, type Part } from '../shapes.tsx';
import { cloth } from '../softForms.ts';
import { trailing } from './loft/odds.ts';
import {
  beanBag,
  bigScreen,
  coatRail,
  hallBike,
  hallMirror,
  oddChair,
  puzzleTable,
  recordCrate,
  roundFridge,
} from './loft/corners.ts';
import { hearth } from './loft/hearth.ts';
import { C, CLOTH, made, TIMBER } from './loft/kit.ts';
import { bootRow, catBed, floorSeat, pizzaBox } from './loft/left.ts';
import {
  bigSink,
  catBowls,
  copperHood,
  dirtyStack,
  domeRow,
  flourPrints,
  flourSpill,
  groceries,
  island,
  islandStool,
  jarShelf,
  kitchenRun,
  range,
  sillHerbs,
  skateboard,
  stoolBay,
  tailClock,
  tiles,
} from './loft/kitchen.ts';
import { gallery, library } from './loft/library.ts';
import {
  clubChair,
  coffeeTable,
  drumTable,
  gourdLamp,
  knitPouf,
  logBasket,
  recordCabinet,
  velvetSofa,
} from './loft/seating.ts';

import {
  bedsideCrate,
  clipLamp,
  colanderLamp,
  flatPack,
  freshPaint,
  goodMug,
  hallPlant,
  movedBox,
  openBox,
  paintTins,
  pinnedSheet,
  stringLights,
  suitcase,
  trestleDesk,
  yourBed,
  yourDoor,
  yourWardrobe,
} from './loft/yours.ts';

type Builder = (object: InteriorObjectDef) => Part[];

/** A steel-framed mill window: slim bars in a grid, a deep oak sill inside. */
function millWindow(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const frame = 0.055;
  const bar = 0.024;
  const columns = Math.max(2, Math.round(w / 0.5));
  const rows = Math.max(3, Math.round(h / 0.62));
  const parts: Part[] = [
    ...[-1, 1].map((s) => box(C.iron, [(s * (w - frame)) / 2, h / 2, 0], [frame, h, 0.07])),
    ...[-1, 1].map((s) => box(C.iron, [0, h / 2 + (s * (h - frame)) / 2, 0], [w, frame, 0.07])),
    box('#cfe0e6', [0, h / 2, 0], [w - frame, h - frame, 0.008], { surface: 'pane' }),
    box(C.oak, [0, -0.03, 0.13], [w + 0.06, 0.05, 0.24], TIMBER),
  ];
  for (let i = 1; i < columns; i += 1) {
    parts.push(box(C.iron, [-w / 2 + (i * w) / columns, h / 2, 0], [bar, h - frame, 0.045]));
  }
  for (let i = 1; i < rows; i += 1) {
    parts.push(box(C.iron, [0, (i * h) / rows, 0], [w - frame, bar, 0.045]));
  }
  return parts;
}

/** Linen drapes drawn back either side of a window, on an iron pole. */
function drapes(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const pole = h - 0.03;
  const each = 0.5;
  return [
    cylinder(C.iron, [0, pole, 0], [0.013, 0.013, w], { turn: [0, 0, Math.PI / 2] }),
    ...[-1, 1].flatMap((s) => [
      ball(C.iron, [(s * w) / 2, pole, 0], 0.032),
      made(
        C.linen,
        [s * (w / 2 - each / 2 - 0.04), 0, 0],
        cloth(
          [
            [0, pole - 0.03, 0],
            [0, h * 0.5, 0.005],
            [0, 0.015, 0.02],
          ],
          each,
          { folds: 5, depth: 0.032, flare: 1.12, steps: 6, oneSided: true },
        ),
        CLOTH,
      ),
    ]),
  ];
}

/**
 * The mill's own clock, off the tower: a white dial as wide as he is tall.
 * Its hands move, so they are drawn apart (`home/MillClockHands.tsx`).
 */
function millClock(o: InteriorObjectDef): Part[] {
  const r = o.width / 2;
  const mid = o.height / 2;
  const face = { turn: [Math.PI / 2, 0, 0] as const };
  const parts: Part[] = [
    {
      ...cylinder(C.iron, [0, mid, 0], [r, r, 0.07], face),
      shape: { form: 'cylinder', top: r, bottom: r, height: 0.07, sides: 40 },
    },
    {
      ...cylinder('#e6dcc4', [0, mid, 0.02], [r, r, 0.05], face),
      shape: { form: 'cylinder', top: r * 0.93, bottom: r * 0.93, height: 0.06, sides: 40 },
    },
  ];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const long = i % 3 === 0 ? 0.2 : 0.12;
    const at = r * 0.86 - (long * r) / 2;
    parts.push(
      box(
        C.iron,
        [Math.sin(a) * at, mid + Math.cos(a) * at, 0.052],
        [i % 3 === 0 ? 0.05 : 0.03, long * r, 0.008],
        {
          turn: [0, 0, -a],
        },
      ),
    );
  }
  parts.push({ ...cylinder(C.brass, [0, mid, 0.075], [0.05, 0.05, 0.02], face), surface: 'gloss' });
  return parts;
}

/** The plant beside supper, spilling down past the table's edge. */
const spillingPlant = (o: InteriorObjectDef): Part[] =>
  trailing([0, 0, 0], 63, { pot: o.width * 0.3, fall: 0.46, round: true });

/** The kinds the loft builds for itself. */
const LOFT_BUILDERS: Readonly<Partial<Record<ObjectKind, Builder>>> = {
  glazing: millWindow,
  curtains: drapes,
  bookcase: library,
  sideboard: recordCabinet,
  clock: millClock,
  sofa: velvetSofa,
  fireplace: hearth,
  'coffee-table': coffeeTable,
  'side-table': drumTable,
  'table-lamp': gourdLamp,
  pouf: knitPouf,
  basket: logBasket,
  armchair: clubChair,
  plant: spillingPlant,
  rail: gallery,
  fridge: roundFridge,
  cooker: range,
  sink: bigSink,
  bed: yourBed,
  wardrobe: yourWardrobe,
  desk: trestleDesk,
};

/** Pieces told apart by name, where one kind has several in the room (`kit: 'loft/...'`). */
const LOFT_PIECES: Readonly<Record<string, Builder>> = {
  'loft/floor-seat': floorSeat,
  'loft/pizza-box': pizzaBox,
  'loft/kitchen-run': kitchenRun,
  'loft/stool-bay': stoolBay,
  'loft/hood': copperHood,
  'loft/tiles': tiles,
  'loft/jar-shelf': jarShelf,
  'loft/sill-herbs': sillHerbs,
  'loft/dirty-stack': dirtyStack,
  'loft/flour-spill': flourSpill,
  'loft/flour-prints': flourPrints,
  'loft/island': island,
  'loft/island-stool': islandStool,
  'loft/dome-row': domeRow,
  'loft/cat-bowls': catBowls,
  'loft/groceries': groceries,
  'loft/tail-clock': tailClock,
  'loft/skateboard': skateboard,
  'loft/cat-bed': catBed,
  'loft/boot-row': bootRow,
  'loft/puzzle-table': puzzleTable,
  'loft/chair-spindle': oddChair,
  'loft/chair-school': oddChair,
  'loft/chair-stool': oddChair,
  'loft/chair-cafe': oddChair,
  'loft/big-screen': bigScreen,
  'loft/bean-bag-rust': beanBag,
  'loft/bean-bag-teal': beanBag,
  'loft/record-crate': recordCrate,
  'loft/coat-rail': coatRail,
  'loft/hall-mirror': hallMirror,
  'loft/hall-bike': hallBike,
  'loft/fresh-paint': freshPaint,
  'loft/crate': bedsideCrate,
  'loft/flat-pack': flatPack,
  'loft/good-mug': goodMug,
  'loft/clip-lamp': clipLamp,
  'loft/your-door': yourDoor,
  'loft/moved-box': movedBox,
  'loft/open-box': openBox,
  'loft/hall-plant': hallPlant,
  'loft/suitcase': suitcase,
  'loft/paint-tins': paintTins,
  'loft/string-lights': stringLights,
  'loft/pinned-sheet': pinnedSheet,
  'loft/colander-lamp': colanderLamp,
};

/** The loft's own build of an object that asks for one, or nothing: rugs and notes are print alone. */
export function loftPiece(object: InteriorObjectDef): Part[] {
  const build = LOFT_PIECES[object.kit ?? ''] ?? LOFT_BUILDERS[object.kind];
  return build?.(object) ?? [];
}
