/**
 * The Mend: the hospital on the Row.
 *
 * Built from the founder's clinic kit, `docs/refs/sheets/2026-12-09-clinic-kit.png`,
 * cell by cell, and from the roster nurse for the raccoon behind the desk.
 * Silhouette and proportion only. The sheet is a glossy render in a blue the
 * game does not own, and `docs/GRAPHICS.md` §0 governs, so every part here
 * is flat matte colour out of `PALETTE`, `PROPS` and the Mend's own few in
 * `MEND_COLOURS`. Four things on the sheet are not reproduced, as
 * `docs/refs/sheets/00-SHEET-REVIEW.md` requires:
 *
 * - **No cross, anywhere.** The red cross on white is a protected emblem.
 *   The Mend's mark is a heart of our own, coral on a cream rounded tile,
 *   and it stands where the sheet puts a cross: over the desk, on the
 *   cabinets, on the first-aid case and on the pill bottle.
 * - **No word over the door.** The building's name is runtime signage.
 * - **No hazard symbol on the bin.** A plain pedal bin with a dark lid.
 * - **No digits on the thermometer.** Its window is a blank pale strip.
 *
 * Front is +Z in every builder, as it is everywhere in the kit.
 */

import {
  CUTAWAY,
  INTERIOR_KIT,
  MEND_COLOURS,
  PALETTE,
  PROPS,
  mendStaffAt,
  type InteriorObjectDef,
} from '@roomate/content';
import { ball, box, cone, cylinder, round, type Part, type Vec3 } from '../shapes.tsx';
import { seatTop } from '../seatTop.ts';

const C = MEND_COLOURS;

/** A thin steel tube between two heights, for frames, legs and poles. */
function pole(at: Vec3, height: number, radius = 0.018, colour: string = PROPS.steel): Part {
  return cylinder(colour, [at[0], at[1] + height / 2, at[2]], [radius, radius, height]);
}

/** A castor: a small dark wheel under a frame corner. */
function castor(x: number, z: number, radius = 0.045): Part {
  return cylinder(PROPS.charcoal, [x, radius, z], [radius, radius, 0.03], {
    turn: [0, 0, Math.PI / 2],
  });
}

/**
 * The Mend's heart, flat on whatever it is fixed to, facing +Z.
 *
 * A square turned through forty-five degrees with a round lobe on each upper
 * edge is a heart — the oldest drawing there is, and nobody's emblem. `size`
 * is the width of the whole heart.
 */
function heart(at: Vec3, size: number, depth: number, colour: string = C.heart): Part[] {
  const side = size * 0.5;
  const lobe = side * 0.5;
  const lift = side * 0.18;
  return [
    box(colour, [at[0], at[1] - lift, at[2]], [side, side, depth], {
      turn: [0, 0, Math.PI / 4],
    }),
    cylinder(colour, [at[0] - side * 0.35, at[1] + side * 0.17, at[2]], [lobe, lobe, depth], {
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(colour, [at[0] + side * 0.35, at[1] + side * 0.17, at[2]], [lobe, lobe, depth], {
      turn: [Math.PI / 2, 0, 0],
    }),
  ];
}

/** The heart on its cream tile: the Mend's whole mark, on a face looking +Z. */
function mark(at: Vec3, size: number, depth = 0.02): Part[] {
  return [
    round(PROPS.applianceWhite, at, [size, size, depth], { turn: [Math.PI / 2, 0, 0] }),
    ...heart([at[0], at[1], at[2] + depth / 2 + 0.006], size * 0.62, 0.012),
  ];
}

/** Clinic kit cell 2 — the front desk: a cream counter, a mint band, the heart on its face. */
export function receptionDesk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.06;
  return [
    round(PROPS.applianceWhite, [0, (h - top) / 2, 0], [w, h - top, d]),
    box(C.scrubs, [0, 0.07, 0], [w + 0.02, 0.14, d + 0.02]),
    round(C.scrubs, [0, h - top / 2, 0], [w + 0.08, top, d + 0.08]),
    // The working shelf on the nurse's side, lower than the counter.
    box(PROPS.woodPale, [0, h * 0.72, -d / 2 - 0.12], [w * 0.9, 0.04, 0.28]),
    ...mark([0, h * 0.5, d / 2 + 0.01], Math.min(0.5, h * 0.5)),
    // The screen and a pot plant, as the sheet has them.
    box(PROPS.charcoal, [w * 0.25, h + 0.04, -d * 0.15], [0.18, 0.04, 0.14]),
    box(PROPS.charcoal, [w * 0.25, h + 0.12, -d * 0.15], [0.04, 0.14, 0.04]),
    box(PROPS.charcoal, [w * 0.25, h + 0.3, -d * 0.12], [0.46, 0.3, 0.04]),
    box(PROPS.screen, [w * 0.25, h + 0.3, -d * 0.12 + 0.025], [0.4, 0.24, 0.01], {
      surface: 'glow',
    }),
    cylinder(PROPS.pot, [-w * 0.36, h + 0.08, -d * 0.1], [0.09, 0.07, 0.16]),
    ball(PROPS.leaf, [-w * 0.36, h + 0.24, -d * 0.1], 0.13),
  ];
}

/** Waiting seats, clinic kit cell 19: joined moulded seats on one steel beam. */
export function waitingBench(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seats = Math.max(1, Math.round(w / 0.62));
  const pitch = w / seats;
  const seatY = seatTop(o, h * 0.52 + 0.04) - 0.04;
  const parts: Part[] = [box(PROPS.steel, [0, seatY - 0.08, 0], [w * 0.96, 0.06, 0.08])];
  for (let i = 0; i < seats; i += 1) {
    const x = -w / 2 + pitch * (i + 0.5);
    parts.push(
      round(PROPS.linenBlue, [x, seatY, 0.02], [pitch - 0.06, 0.08, d * 0.86]),
      round(PROPS.linenBlue, [x, seatY + h * 0.28, -d / 2 + 0.06], [pitch - 0.06, h * 0.5, 0.07], {
        turn: [-0.12, 0, 0],
      }),
    );
  }
  for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) {
    parts.push(
      box(PROPS.steel, [x, (seatY - 0.08) / 2, 0], [0.05, seatY - 0.08, 0.05]),
      box(PROPS.steel, [x, 0.02, 0], [0.06, 0.04, d * 0.8]),
    );
  }
  return parts;
}

/** A water cooler: a pale cabinet and a blue bottle upside down on it. */
export function waterCooler(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const body = h * 0.66;
  return [
    round(PROPS.applianceWhite, [0, body / 2, 0], [w, body, d]),
    box(PROPS.applianceShade, [0, body * 0.6, d / 2 + 0.01], [w * 0.5, 0.12, 0.02]),
    box(PROPS.steel, [0, body * 0.66, d / 2 + 0.03], [0.05, 0.05, 0.05]),
    cylinder(PROPS.water, [0, body + (h - body) * 0.5, 0], [w * 0.36, w * 0.4, h - body], {
      opacity: 1,
    }),
  ];
}

/**
 * The pharmacy counter: the desk's cream and mint, a glass front showing the
 * stock, and the till at the customer's end.
 */
export function pharmacyCounter(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.06;
  const parts: Part[] = [
    round(PROPS.applianceWhite, [0, (h - top) / 2, 0], [w, h - top, d]),
    box(C.scrubs, [0, 0.07, 0], [w + 0.02, 0.14, d + 0.02]),
    round(PROPS.woodPale, [0, h - top / 2, 0], [w + 0.06, top, d + 0.08]),
    box(PROPS.glass, [0, h * 0.58, d / 2 + 0.01], [w * 0.86, h * 0.44, 0.02]),
    round(PROPS.charcoal, [w * 0.36, h + 0.1, 0.05], [0.28, 0.2, 0.22]),
    box(PROPS.screen, [w * 0.36, h + 0.15, 0.17], [0.22, 0.12, 0.02], { surface: 'glow' }),
  ];
  // Boxes behind the glass: the shelf seen through the front.
  const colours = [C.mint, PROPS.paper, C.scrubs, PROPS.linenBlue];
  for (let i = 0; i < 6; i += 1) {
    const x = -w * 0.38 + (i * w * 0.76) / 5;
    parts.push(
      box(colours[i % colours.length] ?? C.mint, [x, h * 0.5, d / 2 - 0.08], [0.16, 0.14, 0.1]),
    );
  }
  return parts;
}

/**
 * Clinic kit cell 8 — the medicine cabinet: a pale carcass, two glass doors,
 * three shelves of boxes behind them and the heart on the side panel.
 */
export function medicineCabinet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    box(PROPS.applianceShade, [0, 0.04, 0], [w + 0.02, 0.08, d + 0.02]),
  ];
  const shelves = [0.42, 0.86, 1.3].map((y) => (y / 1.8) * h);
  const colours = [PROPS.paper, C.mint, PROPS.pot, PROPS.linenBlue, PROPS.applianceShade];
  shelves.forEach((y, row) => {
    parts.push(box(PROPS.applianceShade, [0, y, 0.02], [w - 0.1, 0.02, d - 0.08]));
    for (let i = 0; i < 4; i += 1) {
      const x = -w * 0.34 + (i * w * 0.68) / 3;
      const tall = i % 2 === 0 ? 0.16 : 0.11;
      parts.push(
        box(
          colours[(i + row) % colours.length] ?? PROPS.paper,
          [x, y + tall / 2 + 0.01, 0.02],
          [0.14, tall, 0.12],
        ),
      );
    }
  });
  // The two glass doors and their pulls, standing proud of the stock.
  for (const side of [-1, 1]) {
    parts.push(
      box(PROPS.glass, [side * w * 0.24, h * 0.52, d / 2 + 0.005], [w * 0.44, h * 0.84, 0.012], {
        opacity: 1,
      }),
      box(PROPS.steel, [side * 0.04, h * 0.52, d / 2 + 0.02], [0.02, 0.16, 0.02]),
    );
  }
  parts.push(...mark([0, h * 0.95, d / 2 + 0.01], Math.min(0.22, w * 0.2), 0.012));
  return parts;
}

/** Clinic kit cell 9 — the first-aid case: a coral case, a dark handle, the heart on its lid. */
export function firstAidCase(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.heart, [0, h / 2, 0], [w, h, d]),
    box(PROPS.charcoal, [0, h + 0.03, 0], [w * 0.4, 0.04, 0.04]),
    box(PROPS.charcoal, [-w * 0.2, h + 0.015, 0], [0.03, 0.03, 0.03]),
    box(PROPS.charcoal, [w * 0.2, h + 0.015, 0], [0.03, 0.03, 0.03]),
    ...heart([0, h * 0.5, d / 2 + 0.006], Math.min(w, h) * 0.6, 0.01, PROPS.applianceWhite),
  ];
}

/** Clinic kit cell 11 — the pill bottle: amber, a white cap, a cream label with the heart. */
export function pillBottle(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  return [
    cylinder(PALETTE.accent, [0, h * 0.4, 0], [r, r, h * 0.8]),
    cylinder(PROPS.applianceWhite, [0, h * 0.9, 0], [r * 1.05, r * 1.05, h * 0.2]),
    cylinder(PROPS.paper, [0, h * 0.4, 0], [r * 1.02, r * 1.02, h * 0.4]),
    ...heart([0, h * 0.4, r * 1.03], r * 0.9, 0.004),
  ];
}

/** Clinic kit cell 12 — the thermometer, with a blank window where the sheet has digits. */
export function thermometer(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w * 0.8, h, 0.05]),
    cone(PROPS.steel, [-w * 0.48, h / 2, 0], [0.012, w * 0.22], { turn: [0, 0, Math.PI / 2] }),
    box(C.mint, [w * 0.05, h + 0.002, 0], [w * 0.3, 0.004, 0.03]),
    round(PROPS.linenBlue, [w * 0.42, h / 2, 0], [w * 0.16, h * 1.1, 0.055]),
  ];
}

/** Clinic kit cell 13 — the syringe: a clear barrel, a blue plunger, a needle. */
export function syringe(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const r = 0.014;
  return [
    cylinder(PROPS.glass, [0, r, 0], [r, r, w * 0.55], { turn: [0, 0, Math.PI / 2] }),
    cylinder(PROPS.linenBlue, [-w * 0.05, r, 0], [r * 0.8, r * 0.8, w * 0.3], {
      turn: [0, 0, Math.PI / 2],
    }),
    cylinder(PROPS.linenBlue, [w * 0.32, r, 0], [r * 0.6, r * 0.6, w * 0.12], {
      turn: [0, 0, Math.PI / 2],
    }),
    cylinder(PROPS.steel, [-w * 0.42, r, 0], [0.003, 0.003, w * 0.22], {
      turn: [0, 0, Math.PI / 2],
    }),
  ];
}

/** Clinic kit cell 14 — the stethoscope, coiled on a surface: a loop of tube and the chest piece. */
export function stethoscope(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [];
  const segments = 8;
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    parts.push(
      box(
        PROPS.charcoal,
        [Math.cos(a) * w * 0.3, 0.008, Math.sin(a) * d * 0.3],
        [w * 0.26, 0.014, 0.016],
        {
          turn: [0, -a + Math.PI / 2, 0],
        },
      ),
    );
  }
  parts.push(cylinder(PROPS.steel, [w * 0.42, 0.012, d * 0.3], [0.04, 0.04, 0.024]));
  return parts;
}

/** Clinic kit cell 15 — the sanitiser dispenser on the wall, a drop on its face. */
export function sanitiser(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h * 0.6, 0], [w, h * 0.8, d]),
    box(PROPS.applianceShade, [0, h * 0.14, d * 0.1], [w * 0.6, h * 0.12, d * 0.8]),
    ball(PROPS.water, [0, h * 0.62, d / 2 + 0.005], w * 0.14, { scale: [1, 1.3, 0.4] }),
  ];
}

/**
 * Clinic kit cell 16 — the ward bed: a steel frame on castors, raised rails,
 * a cream panel at the foot, a blue mattress and a pillow.
 */
export function hospitalBed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const deck = h * 0.7;
  const parts: Part[] = [
    box(PROPS.steel, [0, deck - 0.05, 0], [w, 0.06, d]),
    round(PROPS.linenBlue, [0, deck + 0.06, 0.04], [w - 0.08, 0.14, d - 0.12]),
    round(PROPS.linen, [0, deck + 0.16, -d / 2 + 0.28], [w - 0.24, 0.1, 0.32]),
    round(C.mint, [0, deck + 0.15, d * 0.18], [w - 0.06, 0.05, d * 0.5]),
    // Head and foot panels.
    round(PROPS.applianceWhite, [0, deck + 0.28, -d / 2 + 0.04], [w, 0.5, 0.07]),
    round(PROPS.applianceWhite, [0, deck + 0.14, d / 2 - 0.04], [w, 0.3, 0.07]),
    box(C.scrubs, [0, deck + 0.16, d / 2 - 0.0], [w * 0.4, 0.08, 0.02]),
  ];
  // Side rails along the top half, a pole at each corner, castors underneath.
  for (const side of [-1, 1]) {
    parts.push(
      box(PROPS.steel, [side * (w / 2 - 0.02), deck + 0.22, -d * 0.12], [0.03, 0.03, d * 0.5]),
    );
    parts.push(
      box(PROPS.steel, [side * (w / 2 - 0.02), deck + 0.12, -d * 0.12], [0.02, 0.2, 0.02]),
    );
    for (const end of [-1, 1]) {
      const x = side * (w / 2 - 0.08);
      const z = end * (d / 2 - 0.1);
      parts.push(pole([x, 0.08, z], deck - 0.12), castor(x, z));
    }
  }
  return parts;
}

/**
 * A bay curtain on a ceiling track, as a modern ward hangs them: a slim
 * track at the ceiling, a band of open mesh at the top so light and air
 * pass over the bays, and one colour of fabric falling in soft folds to a
 * hand above the floor. It replaced a striped screen on castors, which read
 * as a playset in the founder's photo of the ward
 * (`docs/refs/founder-bugs/2026-12-14/boss-standing-on-ward-bed.jpg`).
 * The footprint stays the object's, so the collision is unchanged.
 */
export function wardCurtain(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const top = INTERIOR_KIT.ceiling - (o.elevation ?? 0);
  const meshBand = 0.32;
  /*
   * The hem hangs clear of the cutaway's kept floor band: a curtain between
   * the camera and a patient goes whole, rather than leaving its bottom
   * strip standing on the floor like loose pieces.
   */
  const hem = CUTAWAY.floorKeep + 0.05;
  const fabricTop = top - 0.06 - meshBand;
  const parts: Part[] = [
    box(PROPS.steel, [0, top - 0.02, 0], [w, 0.04, 0.05]),
    box(C.mint, [0, top - 0.06 - meshBand / 2, 0], [w - 0.02, meshBand, 0.012], {
      surface: 'soft',
      opacity: 0.55,
    }),
  ];
  const folds = Math.max(6, Math.round(w / 0.16));
  const pitch = (w - 0.04) / folds;
  for (let i = 0; i < folds; i += 1) {
    const x = -w / 2 + 0.02 + pitch * (i + 0.5);
    parts.push(
      box(
        C.curtain,
        [x, (fabricTop + hem) / 2, i % 2 === 0 ? 0.025 : -0.025],
        [pitch + 0.012, fabricTop - hem, 0.022],
        {
          surface: 'leaf',
        },
      ),
    );
  }
  return parts;
}

/** Clinic kit cell 7 — the drip stand: a five-footed base, a pole, a hook and a bag. */
export function dripStand(o: InteriorObjectDef): Part[] {
  const { height: h } = o;
  const parts: Part[] = [pole([0, 0.05, 0], h - 0.05, 0.016)];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(
      box(PROPS.steel, [Math.sin(a) * 0.1, 0.05, Math.cos(a) * 0.1], [0.025, 0.025, 0.22], {
        turn: [0, a, 0],
      }),
      castor(Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.03),
    );
  }
  parts.push(
    box(PROPS.steel, [0, h, 0], [0.3, 0.02, 0.02]),
    round(PROPS.water, [0.12, h - 0.16, 0], [0.12, 0.2, 0.05]),
    pole([0.12, h - 0.62, 0], 0.36, 0.004, PROPS.glass),
  );
  return parts;
}

/** A bedside cabinet: a mint box, a drawer line and a cup of water on top. */
export function bedCabinet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.mint, [0, h / 2, 0], [w, h, d]),
    box(PROPS.applianceShade, [0, h * 0.72, d / 2 + 0.006], [w * 0.8, 0.02, 0.01]),
    box(PROPS.steel, [0, h * 0.82, d / 2 + 0.012], [0.08, 0.02, 0.02]),
    cylinder(PROPS.glass, [w * 0.18, h + 0.06, 0], [0.035, 0.03, 0.12]),
  ];
}

/** The Mend's mark on a wall: a cream rounded tile with the coral heart. */
export function mendEmblem(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return mark([0, h / 2, 0], Math.min(w, h), d);
}

/**
 * Clinic kit cell 3 — the exam bed: a padded couch on a steel frame with a
 * raised back, a paper roll down the middle, on castors.
 */
export function examBed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const deck = h - 0.1;
  const parts: Part[] = [
    box(PROPS.steel, [0, deck - 0.06, 0], [w * 0.94, 0.05, d * 0.8]),
    round(PROPS.linenBlue, [w * 0.1, deck, 0], [w * 0.78, 0.12, d]),
    round(PROPS.linenBlue, [-w * 0.38, deck + 0.14, 0], [w * 0.28, 0.12, d], {
      turn: [0, 0, -0.45],
    }),
    box(PROPS.paper, [w * 0.1, deck + 0.065, 0], [w * 0.74, 0.01, d * 0.5]),
    box(PROPS.steel, [0, 0.12, 0], [w * 0.9, 0.03, 0.04]),
  ];
  for (const x of [-w * 0.42, w * 0.42]) {
    for (const z of [-d * 0.36, d * 0.36])
      parts.push(pole([x, 0.08, z], deck - 0.14), castor(x, z));
  }
  return parts;
}

/** The exam bed's stool: a round blue seat on a post and a five-wheeled foot. */
export function examStool(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [
    cylinder(PROPS.linenBlue, [0, h - 0.04, 0], [w * 0.46, w * 0.44, 0.08]),
    pole([0, 0.06, 0], h - 0.1, 0.025, PROPS.charcoal),
  ];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(
      box(
        PROPS.charcoal,
        [Math.sin(a) * w * 0.22, 0.06, Math.cos(a) * w * 0.22],
        [0.03, 0.03, w * 0.44],
        {
          turn: [0, a, 0],
        },
      ),
      castor(Math.sin(a) * w * 0.44, Math.cos(a) * w * 0.44, 0.025),
    );
  }
  return parts;
}

/**
 * Clinic kit cell 5 — the monitor cart: a pale trolley with drawers, a
 * screen on top showing a trace, on castors. The trace is a painted line,
 * not a number.
 */
export function monitorCart(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const body = h * 0.58;
  const parts: Part[] = [
    round(PROPS.applianceWhite, [0, body / 2 + 0.06, 0], [w, body - 0.04, d]),
    ...[0.3, 0.55, 0.8].map((f) =>
      box(PROPS.applianceShade, [0, 0.06 + body * f, d / 2 + 0.006], [w * 0.8, 0.012, 0.01]),
    ),
    round(PROPS.applianceShade, [0, body + 0.24, -0.02], [w * 0.9, 0.42, d * 0.6]),
    box(PROPS.screen, [0, body + 0.26, d * 0.28], [w * 0.72, 0.3, 0.02]),
  ];
  // The trace: a few strokes of green light, rising and falling.
  const strokes: readonly [number, number, number][] = [
    [-0.2, 0, 0],
    [-0.06, 0.05, 0.9],
    [0.02, -0.03, -0.9],
    [0.16, 0, 0],
  ];
  for (const [x, y, tilt] of strokes) {
    parts.push(
      box(C.curtain, [x * w * 2, body + 0.26 + y, d * 0.29 + 0.002], [w * 0.2, 0.012, 0.004], {
        turn: [0, 0, tilt],
        surface: 'glow',
      }),
    );
  }
  for (const x of [-w * 0.4, w * 0.4])
    for (const z of [-d * 0.4, d * 0.4]) parts.push(castor(x, z, 0.035));
  return parts;
}

/**
 * Clinic kit cell 6 — the wheelchair: two big wheels, a dark sling seat and
 * back, push handles and footrests on a steel frame.
 */
export function wheelchair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = h * 0.5;
  const big = h * 0.32;
  const parts: Part[] = [
    box(PROPS.charcoal, [0, seat, 0], [w * 0.7, 0.05, d * 0.45]),
    box(PROPS.charcoal, [0, seat + h * 0.24, -d * 0.24], [w * 0.7, h * 0.42, 0.04], {
      turn: [-0.12, 0, 0],
    }),
    box(PROPS.steel, [0, seat - 0.05, 0], [w * 0.74, 0.03, d * 0.5]),
  ];
  for (const side of [-1, 1]) {
    const x = side * w * 0.44;
    parts.push(
      cylinder(PROPS.charcoal, [x, big, -d * 0.05], [big, big, 0.04], {
        turn: [0, 0, Math.PI / 2],
      }),
      cylinder(PROPS.steel, [x, big, -d * 0.05], [big * 0.25, big * 0.25, 0.05], {
        turn: [0, 0, Math.PI / 2],
      }),
      castor(side * w * 0.3, d * 0.36, 0.05),
      box(PROPS.steel, [side * w * 0.36, seat + h * 0.46, -d * 0.3], [0.03, 0.03, 0.14]),
      box(PROPS.steel, [side * w * 0.36, seat + h * 0.22, -d * 0.27], [0.025, h * 0.5, 0.025]),
      box(PROPS.charcoal, [side * w * 0.36, seat + 0.14, 0], [0.04, 0.04, d * 0.36]),
      box(PROPS.charcoal, [side * w * 0.18, 0.1, d * 0.44], [w * 0.26, 0.02, 0.12]),
      box(PROPS.steel, [side * w * 0.3, seat * 0.5, d * 0.36], [0.025, seat * 0.8, 0.025], {
        turn: [0.3, 0, 0],
      }),
    );
  }
  return parts;
}

/**
 * Clinic kit cell 10 — the supply trolley: two steel shelves, drawers on the
 * lower one, a tray and bottles on the top, on castors.
 */
export function supplyTrolley(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(PROPS.steel, [0, h - 0.02, 0], [w, 0.04, d]),
    box(PROPS.steel, [0, h * 0.18, 0], [w, 0.03, d]),
    round(PROPS.applianceWhite, [0, h * 0.42, 0], [w * 0.9, h * 0.4, d * 0.86]),
    box(PROPS.applianceShade, [0, h * 0.42, d * 0.44], [w * 0.8, 0.012, 0.01]),
    box(PROPS.steel, [-w * 0.18, h + 0.02, 0], [w * 0.42, 0.03, d * 0.7]),
    cylinder(PROPS.linenBlue, [w * 0.32, h + 0.08, -d * 0.2], [0.035, 0.035, 0.16]),
    cylinder(PALETTE.accent, [w * 0.4, h + 0.07, -d * 0.05], [0.03, 0.03, 0.14]),
  ];
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) {
    for (const z of [-d / 2 + 0.03, d / 2 - 0.03])
      parts.push(pole([x, 0.08, z], h - 0.1), castor(x, z, 0.035));
  }
  return parts;
}

/** Clinic kit cell 18 — the weighing scales: a platform, a column and a head with a blank face. */
export function weighingScales(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceShade, [0, 0.04, 0.05], [w, 0.08, d * 0.8]),
    box(PROPS.charcoal, [0, 0.085, 0.07], [w * 0.8, 0.01, d * 0.6]),
    round(PROPS.steel, [0, h * 0.5, -d * 0.36], [0.08, h * 0.9, 0.08]),
    round(PROPS.applianceWhite, [0, h - 0.06, -d * 0.3], [w * 0.5, 0.14, 0.14]),
    box(C.mint, [0, h - 0.06, -d * 0.3 + 0.075], [w * 0.36, 0.07, 0.01]),
  ];
}

/** Clinic kit cell 19's neighbour — the pedal bin: a coral body, a dark lid, a pedal. No symbol. */
export function pedalBin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PALETTE.accent, [0, (h - 0.06) / 2, 0], [w, h - 0.06, d]),
    round(PROPS.charcoal, [0, h - 0.03, 0], [w + 0.02, 0.06, d + 0.02]),
    box(PROPS.charcoal, [0, 0.03, d / 2 + 0.03], [w * 0.4, 0.03, 0.08]),
  ];
}

/**
 * A member of staff, standing behind the furniture: the roster nurse's
 * proportions — a chunky body in their own outfit, a round head in their
 * fur with the darker mask across the eyes, ears, round glasses, and for the
 * nurse a stethoscope and a badge. Built out of the kit, never traced.
 */
export function staff(o: InteriorObjectDef): Part[] {
  const who = mendStaffAt(o.id);
  const fur = who?.look.fur ?? PROPS.steel;
  const maskColour = who?.look.mask ?? PROPS.charcoal;
  const outfit = who?.look.outfit ?? C.scrubs;
  const trim = who?.look.trim ?? PROPS.applianceWhite;
  const nurse = who?.id === 'wren';
  const { height: h } = o;
  const legs = h * 0.34;
  const body = h * 0.34;
  const headR = h * 0.15;
  const headY = legs + body + headR * 0.95;
  const parts: Part[] = [
    // Legs and shoes.
    round(outfit, [-0.08, legs / 2, 0], [0.13, legs, 0.15]),
    round(outfit, [0.08, legs / 2, 0], [0.13, legs, 0.15]),
    round(trim, [-0.08, 0.03, 0.03], [0.14, 0.06, 0.2]),
    round(trim, [0.08, 0.03, 0.03], [0.14, 0.06, 0.2]),
    // Body, the V of fur at the neck, arms.
    round(outfit, [0, legs + body / 2, 0], [0.36, body, 0.24]),
    box(fur, [0, legs + body * 0.86, 0.121], [0.1, body * 0.24, 0.01], {
      turn: [0, 0, Math.PI / 4],
    }),
    round(outfit, [-0.22, legs + body * 0.68, 0], [0.1, body * 0.5, 0.12]),
    round(outfit, [0.22, legs + body * 0.68, 0], [0.1, body * 0.5, 0.12]),
    round(fur, [-0.23, legs + body * 0.3, 0.02], [0.08, body * 0.36, 0.1]),
    round(fur, [0.23, legs + body * 0.3, 0.02], [0.08, body * 0.36, 0.1]),
    // Head: fur, a pale muzzle, the mask, the nose, the ears.
    ball(fur, [0, headY, 0], headR, { scale: [1.15, 0.95, 1] }),
    ball(
      trim === PROPS.paper ? PROPS.linen : PROPS.linen,
      [0, headY - headR * 0.35, headR * 0.7],
      headR * 0.42,
      {
        scale: [1.2, 0.8, 0.8],
      },
    ),
    box(maskColour, [0, headY + headR * 0.08, headR * 0.86], [headR * 1.8, headR * 0.42, 0.03]),
    ball(PROPS.charcoal, [0, headY - headR * 0.2, headR * 1.02], headR * 0.12),
    cone(fur, [-headR * 0.72, headY + headR * 0.9, 0], [headR * 0.34, headR * 0.6]),
    cone(fur, [headR * 0.72, headY + headR * 0.9, 0], [headR * 0.34, headR * 0.6]),
    // Round dark glasses over the mask, as the roster nurse wears them.
    cylinder(
      PROPS.charcoal,
      [-headR * 0.4, headY + headR * 0.1, headR * 0.92],
      [headR * 0.3, headR * 0.3, 0.02],
      {
        turn: [Math.PI / 2, 0, 0],
      },
    ),
    cylinder(
      PROPS.charcoal,
      [headR * 0.4, headY + headR * 0.1, headR * 0.92],
      [headR * 0.3, headR * 0.3, 0.02],
      {
        turn: [Math.PI / 2, 0, 0],
      },
    ),
    // The ringed tail, off to one side behind.
    round(fur, [0.2, legs * 0.8, -0.16], [0.12, 0.12, 0.3], { turn: [0.5, 0.5, 0] }),
    round(maskColour, [0.24, legs * 0.95, -0.24], [0.125, 0.06, 0.125], { turn: [0.5, 0.5, 0] }),
  ];
  if (nurse) {
    parts.push(
      // The stethoscope round the neck, and its chest piece.
      box(PROPS.charcoal, [-0.09, legs + body * 0.78, 0.125], [0.02, body * 0.4, 0.01], {
        turn: [0, 0, 0.3],
      }),
      box(PROPS.charcoal, [0.09, legs + body * 0.78, 0.125], [0.02, body * 0.4, 0.01], {
        turn: [0, 0, -0.3],
      }),
      cylinder(PROPS.steel, [0.12, legs + body * 0.52, 0.13], [0.03, 0.03, 0.02], {
        turn: [Math.PI / 2, 0, 0],
      }),
      // The badge on the chest.
      box(PROPS.applianceWhite, [-0.1, legs + body * 0.5, 0.125], [0.07, 0.09, 0.01]),
    );
  }
  return parts;
}

/**
 * A sharps bin: a gold tub with a coral lid and the slot in it. Real ones
 * carry a hazard symbol; this carries none, on the sheet review's note.
 */
export function sharpsBin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const lid = h * 0.22;
  return [
    round(PROPS.gold, [0, (h - lid) / 2, 0], [w, h - lid, d]),
    round(C.heart, [0, h - lid / 2, 0], [w * 1.04, lid, d * 1.04]),
    box(PROPS.charcoal, [0, h + 0.002, d * 0.08], [w * 0.5, 0.01, d * 0.22]),
  ];
}

/** A box of gloves, a pale blue cuff of one poking out of the slot on top. */
export function gloveBox(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    box(C.scrubs, [0, h / 2, d / 2 + 0.003], [w * 0.86, h * 0.34, 0.006]),
    ball(PROPS.linenBlue, [0, h + 0.012, 0], Math.min(w, d) * 0.32, { scale: [1.6, 0.7, 1] }),
  ];
}

/** A clipboard hung on the bed's foot panel: board, paper, steel clip. */
export function clipboard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PROPS.woodPale, [0, h / 2, 0], [w, h, d]),
    box(PROPS.paper, [0, h * 0.46, d / 2 + 0.003], [w * 0.84, h * 0.78, 0.004]),
    box(PROPS.steel, [0, h * 0.92, d / 2 + 0.01], [w * 0.4, h * 0.08, 0.02]),
    // Three ruled lines of somebody's handwriting, no words.
    ...[0.62, 0.5, 0.38].map((y) =>
      box(PROPS.linenDeep, [0, h * y, d / 2 + 0.007], [w * 0.6, 0.008, 0.002]),
    ),
  ];
}

/**
 * A health poster with a picture and no words and no logo: a paw under two
 * drops for the wash poster, a bed under a moon for the rest poster, and the
 * Mend's own heart over a glass of water in the ward. Which picture is read
 * off the object's id, so the data stays one kind.
 */
export function healthPoster(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const face = 0.02;
  const parts: Part[] = [
    box(PROPS.applianceWhite, [0, h / 2, 0], [w, h, 0.02]),
    box(C.mint, [0, h * 0.56, face], [w * 0.84, h * 0.66, 0.004]),
    box(C.scrubs, [0, h * 0.14, face], [w * 0.84, h * 0.12, 0.004]),
  ];
  const cx = 0;
  const cy = h * 0.56;
  const z = face + 0.012;
  if (o.id.endsWith('rest')) {
    parts.push(
      box(PROPS.linenBlue, [cx, cy - h * 0.14, z], [w * 0.56, h * 0.08, 0.01]),
      box(PROPS.linen, [cx - w * 0.2, cy - h * 0.07, z], [w * 0.14, h * 0.07, 0.012]),
      ball(PROPS.gold, [cx + w * 0.16, cy + h * 0.14, z], w * 0.1, { scale: [1, 1, 0.2] }),
    );
  } else if (o.id.endsWith('ward')) {
    parts.push(
      ...heart([cx, cy + h * 0.1, z], w * 0.36, 0.01),
      box(PROPS.water, [cx, cy - h * 0.15, z], [w * 0.16, h * 0.16, 0.012]),
    );
  } else {
    parts.push(
      ball(PROPS.rail, [cx, cy - h * 0.1, z], w * 0.14, { scale: [1, 0.9, 0.2] }),
      ...[-1, -0.35, 0.35, 1].map((k) =>
        ball(PROPS.rail, [cx + k * w * 0.13, cy + h * 0.02 - Math.abs(k) * h * 0.02, z], w * 0.05, {
          scale: [1, 1, 0.2],
        }),
      ),
      ...[-1, 1].map((k) =>
        ball(PROPS.water, [cx + k * w * 0.16, cy + h * 0.17, z], w * 0.06, {
          scale: [0.8, 1.2, 0.2],
        }),
      ),
    );
  }
  return parts;
}

/** Hand gel on a stand by the door: a weighted foot, a pole, a bottle and a drip tray. */
export function gelStand(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.steel, [0, 0.015, 0], [w * 0.5, w * 0.5, 0.03]),
    pole([0, 0.03, 0], h - 0.25, 0.022),
    round(PROPS.applianceWhite, [0, h - 0.12, 0], [w * 0.62, 0.24, w * 0.5]),
    ball(PROPS.water, [0, h - 0.1, w * 0.25 + 0.004], w * 0.08, { scale: [1, 1.3, 0.4] }),
    box(PROPS.applianceShade, [0, h - 0.3, w * 0.12], [w * 0.4, 0.02, w * 0.3]),
  ];
}

/**
 * The ticket machine at the head of the queue: a cream kiosk on a steel
 * foot, a lit screen tilted up at a raccoon's eye, one big gold button and
 * the slot the paper number comes out of. The heart on top, no words.
 */
export function ticketMachine(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const head = h * 0.42;
  return [
    box(PROPS.steel, [0, 0.02, 0], [w * 0.9, 0.04, d * 0.9]),
    round(PROPS.applianceWhite, [0, (h - head) / 2, -d * 0.1], [w * 0.62, h - head, d * 0.5]),
    round(PROPS.applianceWhite, [0, h - head / 2, 0], [w, head, d * 0.8]),
    box(C.scrubs, [0, h - head - 0.02, d * 0.3], [w * 1.01, 0.05, d * 0.22]),
    box(PROPS.charcoal, [0, h - head * 0.42, d * 0.41], [w * 0.78, head * 0.5, 0.02], {
      turn: [-0.25, 0, 0],
    }),
    box(C.mint, [0, h - head * 0.42, d * 0.425], [w * 0.68, head * 0.4, 0.01], {
      turn: [-0.25, 0, 0],
      surface: 'glow',
    }),
    cylinder(PROPS.gold, [w * 0.22, h - head * 0.86, d * 0.4], [0.035, 0.035, 0.03], {
      turn: [Math.PI / 2, 0, 0],
    }),
    box(PROPS.charcoal, [-w * 0.15, h - head * 0.86, d * 0.405], [w * 0.3, 0.018, 0.01]),
    box(PROPS.paper, [-w * 0.15, h - head * 0.86 - 0.025, d * 0.42], [w * 0.16, 0.05, 0.004]),
    ...mark([0, h + 0.13, 0], 0.22),
  ];
}

/**
 * A queue lane: two weighted posts and the teal belt between them, at a
 * raccoon's waist. Length on X.
 */
export function queueBelt(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [];
  for (const x of [-w / 2, w / 2]) {
    parts.push(
      cylinder(PROPS.charcoal, [x, 0.015, 0], [0.13, 0.13, 0.03]),
      pole([x, 0.03, 0], h - 0.03, 0.022),
      cylinder(PROPS.steel, [x, h, 0], [0.034, 0.034, 0.05]),
    );
  }
  parts.push(box(C.scrubsDeep, [0, h - 0.04, 0], [w - 0.06, 0.05, 0.012]));
  return parts;
}

/**
 * The "now serving" board over the desk: a dark screen with three gold
 * number blocks, the middle one lit, and the heart beside them. A shape of a
 * number and never a word, so it reads the same in every language.
 */
export function queueDisplay(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const face = 0.03;
  const parts: Part[] = [
    round(PROPS.charcoal, [0, h / 2, 0], [w, h, 0.06]),
    box(PROPS.screen, [0, h / 2, face + 0.002], [w * 0.92, h * 0.82, 0.004]),
  ];
  [-0.2, 0, 0.2].forEach((k, i) => {
    parts.push(
      box(
        i === 1 ? PROPS.gold : PROPS.applianceShade,
        [w * k + w * 0.1, h / 2, face + 0.008],
        [w * 0.14, h * 0.5, 0.006],
        i === 1 ? { surface: 'glow' } : {},
      ),
    );
  });
  parts.push(...heart([-w * 0.32, h / 2, face + 0.01], h * 0.5, 0.008));
  return parts;
}

/**
 * A wayfinding post: a weighted foot, a pole, and a plaque at eye height
 * with a picture and an arrow on both faces. The picture is read off the
 * id: a bed for the ward, a capsule for the pharmacy, an open door for the
 * way out. Pictures only, so every visitor reads it. The arrow points along
 * the plaque's local +X; turn the object to aim it.
 */
export function wayfindingSign(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const plaque = w * 0.55;
  const y = h - plaque / 2;
  const parts: Part[] = [
    cylinder(PROPS.charcoal, [0, 0.02, 0], [0.18, 0.18, 0.04]),
    pole([0, 0.04, 0], h - plaque - 0.04, 0.025),
    round(C.scrubs, [0, y, 0], [w, plaque, 0.05]),
  ];
  for (const side of [1, -1]) {
    /* Both faces carry the same picture at the same place in the world, so
       the arrow points the same way whichever side it is read from. */
    const z = side * 0.03;
    const iconX = -w * 0.22;
    const arrowX = w * 0.24;
    const id = o.id;
    if (id.endsWith('ward')) {
      parts.push(
        box(PROPS.applianceWhite, [iconX, y - plaque * 0.12, z], [w * 0.3, plaque * 0.12, 0.01]),
        box(
          PROPS.applianceWhite,
          [iconX - w * 0.13, y - plaque * 0.02, z],
          [w * 0.06, plaque * 0.3, 0.01],
        ),
        ball(PROPS.applianceWhite, [iconX - w * 0.07, y + plaque * 0.02, z], plaque * 0.07, {
          scale: [1, 1, 0.2],
        }),
      );
    } else if (id.endsWith('pharmacy')) {
      parts.push(
        cylinder(PROPS.applianceWhite, [iconX, y, z], [plaque * 0.1, plaque * 0.1, w * 0.26], {
          turn: [0, 0, Math.PI / 2 + 0.6],
        }),
        ball(PROPS.applianceWhite, [iconX + w * 0.105, y + plaque * 0.155, z], plaque * 0.1),
        ball(C.heart, [iconX - w * 0.105, y - plaque * 0.155, z], plaque * 0.1),
      );
    } else {
      parts.push(
        box(PROPS.applianceWhite, [iconX, y, z], [w * 0.2, plaque * 0.62, 0.01]),
        box(C.scrubsDeep, [iconX + w * 0.02, y, z + 0.004 * side], [w * 0.12, plaque * 0.5, 0.01]),
      );
    }
    // The arrow: a shaft and two short strokes for the head.
    parts.push(
      box(PROPS.gold, [arrowX, y, z], [w * 0.22, plaque * 0.08, 0.012]),
      box(PROPS.gold, [arrowX + w * 0.07, y + plaque * 0.07, z], [w * 0.11, plaque * 0.08, 0.012], {
        turn: [0, 0, -Math.PI / 4],
      }),
      box(PROPS.gold, [arrowX + w * 0.07, y - plaque * 0.07, z], [w * 0.11, plaque * 0.08, 0.012], {
        turn: [0, 0, Math.PI / 4],
      }),
    );
  }
  return parts;
}
