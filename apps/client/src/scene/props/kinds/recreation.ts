/**
 * The four park cells the square was still missing.
 *
 * From `docs/refs/sheets/batch-2D-park-and-square.png`: the single park
 * chair (cell 2), the flowering potted tree (cell 6), the round stage
 * (cell 11) and the outdoor exercise machine (cell 15). Same rules as
 * `park.ts` beside it — form from the sheet, colour from the palette,
 * nothing written anywhere, south and east faces the ones detailed.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, round, type Part } from '../shapes.tsx';

/** Dark ironwork, as the park's benches use it. */
const IRON = PROPS.rail;
/** Pale cast stone, as the park's planters use it. */
const STONE = PROPS.applianceShade;

/**
 * Cell 2 — the park chair: one seat's worth of the bench, cast ends with
 * an arm each, three slats on the seat and two up the back.
 */
export function parkChair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seatY = h * 0.47;
  const parts: Part[] = [];
  for (const side of [-1, 1] as const) {
    const x = side * (w / 2 - 0.05);
    parts.push(
      box(IRON, [x, seatY / 2, 0], [0.08, seatY, d * 0.88]),
      box(IRON, [x, seatY + 0.2, d * 0.06], [0.07, 0.07, d * 0.78]),
      box(IRON, [x, seatY + 0.1, d / 2 - 0.08], [0.06, 0.2, 0.06]),
      box(IRON, [x, (seatY + h) / 2, -d / 2 + 0.09], [0.07, h - seatY, 0.08]),
    );
  }
  for (let i = 0; i < 3; i += 1) {
    parts.push(box(PALETTE.woodWarm, [0, seatY, -d / 2 + 0.17 + i * 0.13], [w - 0.12, 0.05, 0.1]));
  }
  for (let i = 0; i < 2; i += 1) {
    parts.push(
      box(PALETTE.woodWarm, [0, seatY + 0.2 + i * 0.17, -d / 2 + 0.1], [w - 0.12, 0.12, 0.05]),
    );
  }
  return parts;
}

/**
 * Cell 6 — the potted tree: a cream stone tub, a short trunk and a round
 * clipped crown spotted with red flowers.
 */
export function pottedTree(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const tub = h * 0.3;
  const crown = w * 0.46;
  const cy = h - crown;
  const parts: Part[] = [
    cylinder(STONE, [0, tub / 2, 0], [w * 0.36, w * 0.28, tub]),
    cylinder(PROPS.tilePale, [0, tub - 0.02, 0], [w * 0.38, w * 0.38, 0.05]),
    cylinder(PALETTE.woodWarm, [0, tub - 0.01, 0], [w * 0.32, w * 0.32, 0.03]),
    cylinder(PALETTE.woodWarm, [0, (tub + cy) / 2, 0], [0.035, 0.05, cy - tub]),
    ball(PROPS.leaf, [0, cy, 0], crown, { surface: 'leaf' }),
    ball(PROPS.leafDeep, [crown * 0.35, cy - crown * 0.25, crown * 0.3], crown * 0.6, {
      surface: 'leaf',
    }),
  ];
  // Flowers dotted over the south and east of the crown, where they show.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 1.4 - 0.2;
    const up = ((i * 5) % 7) / 7 - 0.3;
    parts.push(
      ball(
        i % 3 === 0 ? PALETTE.accent : PROPS.cushion,
        [Math.cos(a) * crown * 0.92, cy + up * crown, Math.sin(a) * crown * 0.92],
        crown * 0.12,
      ),
    );
  }
  return parts;
}

/**
 * Cell 11 — the round stage: a low timber drum with a stone rim and four
 * dark monitor blocks round the edge. Open ground for whoever climbs up.
 */
export function roundStage(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  const parts: Part[] = [
    cylinder(PALETTE.woodWarm, [0, h * 0.35, 0], [r, r * 1.02, h * 0.7]),
    cylinder(PROPS.woodPale, [0, h * 0.85, 0], [r * 0.96, r * 0.98, h * 0.3]),
    cylinder(STONE, [0, 0.03, 0], [r * 1.06, r * 1.08, 0.06]),
  ];
  // The deck boards, as seams across the top.
  for (let i = -3; i <= 3; i += 1) {
    const x = (i / 4) * r;
    const half = Math.sqrt(Math.max(0, r * r - x * x)) * 0.94;
    parts.push(box(PALETTE.woodWarm, [x, h + 0.003, 0], [0.012, 0.006, half * 2]));
  }
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    parts.push(
      box(
        PROPS.charcoal,
        [Math.cos(a) * r * 0.86, h + 0.06, Math.sin(a) * r * 0.86],
        [0.18, 0.12, 0.18],
        { turn: [0, -a, 0] },
      ),
    );
  }
  return parts;
}

/**
 * Cell 15 — the outdoor exercise machine: a low base plate, a pale frame
 * with two handles up top, a green back pad and a dark seat between.
 */
export function outdoorGym(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PALETTE.shadow, [0, 0.03, 0], [w, 0.06, d]),
    box(PROPS.leaf, [0, 0.07, 0], [w - 0.1, 0.03, d - 0.1]),
    // The column and the arch with the handles.
    box(PROPS.applianceShade, [0, h * 0.45, -d * 0.3], [0.1, h * 0.9, 0.1]),
    box(PROPS.applianceShade, [0, h * 0.86, -d * 0.18], [w * 0.5, 0.06, 0.06]),
    ...[-1, 1].flatMap((sx) => [
      box(PROPS.applianceShade, [sx * w * 0.24, h * 0.9, -d * 0.1], [0.05, h * 0.22, 0.05], {
        turn: [-0.3, 0, 0],
      }),
      cylinder(PROPS.charcoal, [sx * w * 0.24, h * 0.99, 0], [0.032, 0.032, 0.12]),
    ]),
    // The seat on its arm, and the pad behind it.
    box(PROPS.applianceShade, [0, h * 0.34, d * 0.05], [0.08, 0.08, d * 0.7]),
    round(PROPS.charcoal, [0, h * 0.4, d * 0.2], [w * 0.36, 0.08, d * 0.3]),
    round(PROPS.leaf, [0, h * 0.62, -d * 0.12], [w * 0.36, h * 0.26, 0.07]),
    // The foot bars.
    box(PROPS.charcoal, [0, h * 0.14, d * 0.4], [w * 0.6, 0.05, 0.08]),
  ];
}
