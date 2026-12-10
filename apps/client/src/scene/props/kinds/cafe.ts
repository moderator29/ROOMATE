/**
 * The café kit.
 *
 * From `docs/refs/sheets/batch-2A-social-venue-kit.png`: the counter with
 * its till and back shelf (cell 1), the coffee machine (cell 2), the table
 * lamp (cell 9) and the tray of cups (cell 17). The rest of that sheet is
 * already built in `venue.ts` and placed on the same terrace.
 *
 * **The coffee machine is invented.** The review records that cell 2
 * closely resembles a real machine type; what is built here is loosened on
 * purpose — a rounded red tower, one spout, a row of three round lamps and
 * a cup under it — so it reads as "coffee" without being anybody's model.
 * The till is a dark slab and a blank screen; nothing on it reads.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lightPool, round, type Part } from '../shapes.tsx';
import { glowOf } from '../warmth.ts';

/** A cup, standing on its base at `y`. */
function cup(colour: string, x: number, y: number, z: number, r = 0.035): Part[] {
  return [
    cylinder(colour, [x, y + r * 1.1, z], [r, r * 0.82, r * 2.2]),
    cylinder(PROPS.charcoal, [x, y + r * 2.05, z], [r * 0.8, r * 0.8, 0.004]),
  ];
}

/**
 * 2A cell 1 — the café counter.
 *
 * A panelled counter with a pale worktop, the till on it, a small plant at
 * one end and a short back shelf of jars behind. The front faces +Z, which
 * is the customer's side and the camera's.
 */
export function cafeCounter(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = h - 0.05;
  const front = d / 2;
  const parts: Part[] = [
    round(PALETTE.woodWarm, [0, top / 2, 0], [w, top, d * 0.7]),
    round(PROPS.woodPale, [0, top + 0.025, d * 0.04], [w + 0.08, 0.05, d * 0.78]),
    box(PROPS.charcoal, [0, 0.04, d * 0.02], [w - 0.04, 0.08, d * 0.62]),
  ];
  // The panelled front.
  const fields = Math.max(2, Math.round(w / 0.6));
  for (let i = 0; i < fields; i += 1) {
    const x = -w / 2 + ((i + 0.5) * w) / fields;
    parts.push(
      box(
        PROPS.woodPale,
        [x, top * 0.52, front * 0.7 + 0.01],
        [w / fields - 0.1, top * 0.66, 0.02],
      ),
    );
  }
  // The till: a base, a screen on a neck, turned to the server's side.
  parts.push(
    box(PROPS.charcoal, [-w * 0.2, top + 0.09, 0], [0.32, 0.08, 0.24]),
    box(PROPS.charcoal, [-w * 0.2, top + 0.2, -0.06], [0.04, 0.16, 0.04]),
    box(PROPS.charcoal, [-w * 0.2, top + 0.3, -0.04], [0.28, 0.2, 0.03], { turn: [0.25, 0, 0] }),
    box(PROPS.glowCool, [-w * 0.2, top + 0.3, -0.06], [0.24, 0.16, 0.01], {
      turn: [0.25, 0, 0],
      surface: 'glow',
    }),
  );
  // A plant at the near end and a tip jar beside the till.
  parts.push(
    cylinder(PROPS.pot, [-w / 2 + 0.16, top + 0.1, d * 0.08], [0.08, 0.06, 0.15]),
    ball(PROPS.leaf, [-w / 2 + 0.16, top + 0.25, d * 0.08], 0.1, { surface: 'leaf' }),
    ball(PROPS.leafDeep, [-w / 2 + 0.22, top + 0.21, d * 0.14], 0.07, { surface: 'leaf' }),
    cylinder(PROPS.glass, [w * 0.02, top + 0.07, d * 0.18], [0.045, 0.045, 0.12], { opacity: 0.5 }),
    box(PROPS.leafDeep, [w * 0.22, top + 0.06, d * 0.1], [0.14, 0.1, 0.1]),
  );
  // The back shelf: a short case on the counter's far edge, with jars.
  const shelfW = w * 0.38;
  const sx = w * 0.26;
  const sz = -d / 2 + 0.08;
  parts.push(
    box(PALETTE.woodWarm, [sx, top + 0.36, sz], [shelfW, 0.66, 0.14]),
    box(PROPS.woodPale, [sx, top + 0.38, sz + 0.06], [shelfW - 0.06, 0.02, 0.06]),
  );
  const jars = [PROPS.leafDeep, PROPS.linen, PROPS.linenBlue, PROPS.pot];
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 4; i += 1) {
      const x = sx - shelfW / 2 + 0.07 + i * ((shelfW - 0.14) / 3);
      parts.push(
        cylinder(
          jars[(i + row) % jars.length] ?? PROPS.linen,
          [x, top + 0.13 + row * 0.3, sz + 0.06],
          [0.028, 0.028, 0.13],
        ),
      );
    }
  }
  return parts;
}

/**
 * 2A cell 2 — the coffee machine, **invented** (see the file header).
 */
export function coffeeMachine(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2;
  const parts: Part[] = [
    round(PROPS.charcoal, [0, 0.03, 0], [w + 0.04, 0.06, d + 0.04]),
    round(PROPS.cushion, [0, h * 0.55, -d * 0.12], [w, h * 0.9, d * 0.76]),
    round(PROPS.cushionShade, [0, h * 0.34, face * 0.4], [w * 0.9, h * 0.1, d * 0.3]),
    // The bean hopper on top: a short dark drum.
    cylinder(PROPS.charcoal, [0, h + 0.03, -d * 0.12], [w * 0.22, w * 0.26, 0.1]),
    // Three round lamps across the face.
    ...[-1, 0, 1].map((i) =>
      cylinder(
        i === 0 ? PALETTE.accent : PROPS.glowWarm,
        [i * w * 0.2, h * 0.78, face * 0.28],
        [0.03, 0.03, 0.02],
        { turn: [Math.PI / 2, 0, 0], surface: 'glow' },
      ),
    ),
    // The steel brew bay and the spout.
    box(PROPS.steel, [0, h * 0.5, face * 0.24], [w * 0.62, h * 0.24, 0.03]),
    cylinder(PROPS.steel, [0, h * 0.44, face * 0.34], [0.03, 0.02, 0.06]),
    // The drip tray and a cup on it.
    box(PROPS.steel, [0, 0.08, face * 0.35], [w * 0.7, 0.03, d * 0.3]),
    ...cup(PROPS.applianceWhite, 0, 0.095, face * 0.35, 0.04),
  ];
  return parts;
}

/**
 * 2A cell 9 — the table lamp: a turned wooden base on a round foot under
 * a cream drum shade, lit from inside.
 */
export function tableLamp(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const shade = h * 0.46;
  return [
    cylinder(PALETTE.woodWarm, [0, 0.02, 0], [w * 0.34, w * 0.38, 0.04]),
    ball(PALETTE.woodWarm, [0, h * 0.2, 0], w * 0.16, { scale: [1, 1.3, 1] }),
    cylinder(PALETTE.woodWarm, [0, h * 0.36, 0], [0.02, 0.03, h * 0.24]),
    cylinder(PROPS.lampShade, [0, h - shade / 2, 0], [w * 0.32, w * 0.5, shade]),
    cylinder(PROPS.glowWarm, [0, h - shade + 0.01, 0], [w * 0.44, w * 0.44, 0.01], {
      surface: 'glow',
    }),
    ...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.017, 0], 0.7),
  ];
}

/**
 * 2A cell 17 — the tray of cups: a round wooden tray with a cream jug and
 * three cups in three colours.
 */
export function cupTray(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const r = w / 2;
  return [
    cylinder(PALETTE.woodWarm, [0, 0.015, 0], [r, r * 0.94, 0.03]),
    cylinder(PALETTE.woodWarm, [0, 0.035, 0], [r, r, 0.012], { scale: [1, 1, 1] }),
    cylinder(PROPS.woodPale, [0, 0.032, 0], [r * 0.88, r * 0.88, 0.01]),
    // The jug: body, neck, handle.
    cylinder(PROPS.linen, [r * 0.25, 0.1, -r * 0.2], [r * 0.18, r * 0.24, 0.14]),
    cylinder(PROPS.linen, [r * 0.25, 0.19, -r * 0.2], [r * 0.14, r * 0.12, 0.05]),
    box(PROPS.linen, [r * 0.47, 0.12, -r * 0.2], [0.02, 0.09, 0.03]),
    ...cup(PROPS.linenBlue, -r * 0.4, 0.035, -r * 0.1),
    ...cup(PROPS.linen, -r * 0.1, 0.035, r * 0.35),
    ...cup(PROPS.cushion, r * 0.32, 0.035, r * 0.4),
  ];
}
