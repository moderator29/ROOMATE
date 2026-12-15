/**
 * Wheels: the part that decides whether a shape in the road is a vehicle.
 *
 * The founder's words: "properly modelled wheels and tyres", "avoid
 * box-shaped tyres, oversized wheels". So a tyre here has a tread band, a
 * shoulder that rounds into the sidewall and a bead that tucks under the
 * rim; the rim is a barrel with a lip, a hub and real spokes you can see the
 * brake through; the brake is a disc with a caliper that stays put while
 * the wheel turns.
 *
 * Built for the left side, outer face towards +X, axle on X. A wheel is one
 * mesh (tyre and rim share the `wheel` slot through vertex colour) and a
 * brake is another, because the brake does not spin.
 */

import type { BufferGeometry } from 'three';
import {
  type Pair,
  box,
  flipped,
  join,
  part,
  put,
  rod,
  softBox,
  tint,
  tintBy,
  turned,
} from './geo.ts';

export type WheelStyle = 'car' | 'superbike' | 'scooter';

export interface WheelSpec {
  readonly style: WheelStyle;
  /** Outside radius of the tyre, in metres. */
  readonly radius: number;
  /** Tread width. */
  readonly width: number;
  /** Where rubber ends and metal begins. */
  readonly rimRadius: number;
  /** How round to turn it: 40 for the showroom, 18 near. */
  readonly around: number;
  /** A colour for the rim's face. */
  readonly rimColour: string;
  /** A stripe round the rim's edge, or a white sidewall, by style. */
  readonly accent: string;
  /** Brake discs and calipers. Left off on the near tier. */
  readonly brake: boolean;
}

const RUBBER = '#15161a';
const BARREL = '#2a2c31';
const STEEL = '#7b7f86';

/** A car tyre: square shoulders, a flat tread, a sidewall with some belly. */
function carTyre(spec: WheelSpec): BufferGeometry {
  const { radius: r, width: w, rimRadius: rim } = spec;
  const h = w / 2;
  const outline: Pair[] = [
    [rim - 0.012, -h * 0.82],
    [rim + 0.004, -h * 0.94],
    [rim + (r - rim) * 0.45, -h * 1.03],
    [r - 0.03, -h],
    [r - 0.008, -h + 0.026],
    [r, -h + 0.055],
    [r, h - 0.055],
    [r - 0.008, h - 0.026],
    [r - 0.03, h],
    [rim + (r - rim) * 0.45, h * 1.03],
    [rim + 0.004, h * 0.94],
    [rim - 0.012, h * 0.82],
  ];
  return tint(turned(outline, spec.around), RUBBER);
}

/** A motorcycle tyre: round all the way over, because it leans. */
function roundTyre(spec: WheelSpec): BufferGeometry {
  const { radius: r, width: w, rimRadius: rim } = spec;
  const h = w / 2;
  const outline: Pair[] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i += 1) {
    const angle = -Math.PI * 0.62 + (i / steps) * Math.PI * 1.24;
    const depth = r - rim;
    outline.push([rim + depth * (0.38 + 0.62 * Math.cos(angle * 0.8)), h * 1.02 * Math.sin(angle)]);
  }
  const tyre = turned(outline, spec.around);
  if (spec.style !== 'scooter') return tint(tyre, RUBBER);
  /* Nippa's cue: "chunky small wheels with white sidewalls". */
  const band = rim + (r - rim) * 0.62;
  return tintBy(tyre, (x, y, z) => {
    const radial = Math.hypot(y, z);
    return radial < band && Math.abs(x) > h * 0.45 ? '#f2efe6' : RUBBER;
  });
}

/** The barrel a tyre sits on, seen from inside through the spokes. */
function barrel(spec: WheelSpec, halfWidth: number): BufferGeometry {
  const rim = spec.rimRadius;
  const inside = flipped(
    turned(
      [
        [rim - 0.014, -halfWidth],
        [rim - 0.02, 0],
        [rim - 0.014, halfWidth],
      ],
      spec.around,
    ),
  );
  return tint(inside, BARREL);
}

/** The bright lip at the rim's edge, on one face. */
function lip(spec: WheelSpec, at: number, colour: string): BufferGeometry {
  const rim = spec.rimRadius;
  const out = Math.sign(at) || 1;
  return tint(
    turned(
      out > 0
        ? [
            [rim - 0.02, at - 0.008],
            [rim - 0.009, at + 0.003],
            [rim + 0.002, at - 0.002],
          ]
        : [
            [rim + 0.002, at + 0.002],
            [rim - 0.009, at - 0.003],
            [rim - 0.02, at + 0.008],
          ],
      spec.around,
    ),
    colour,
  );
}

function carRim(spec: WheelSpec): BufferGeometry[] {
  const face = spec.width / 2 - 0.04;
  const rim = spec.rimRadius;
  const parts: BufferGeometry[] = [
    barrel(spec, spec.width / 2 - 0.01),
    lip(spec, spec.width / 2 - 0.012, spec.rimColour),
  ];
  /* The wheel's back, deep inside the barrel: without it a rim is a hoop
     and the arch shows through between the spokes. */
  parts.push(
    tint(
      turned(
        [
          [0.0, -spec.width * 0.2],
          [rim * 0.5, -spec.width * 0.22],
          [rim - 0.016, -spec.width * 0.3],
        ],
        Math.max(7, Math.floor(spec.around / 2)),
      ),
      BARREL,
    ),
  );
  /* Five pairs of spokes, each pair splayed, each spoke tapered and leaned
     back towards the hub so the face has depth. */
  const pairs = 5;
  for (let i = 0; i < pairs; i += 1) {
    const base = (i / pairs) * Math.PI * 2;
    for (const side of [-1, 1]) {
      const angle = base + side * 0.13;
      const tip = angle + side * 0.11;
      const spoke = rod(
        [face - 0.035, Math.cos(angle) * 0.05, Math.sin(angle) * 0.05],
        [face, Math.cos(tip) * (rim - 0.012), Math.sin(tip) * (rim - 0.012)],
        0.03,
        spec.around > 20 ? 6 : 4,
        0.017,
      );
      parts.push(tint(spoke, spec.rimColour));
    }
  }
  parts.push(
    tint(
      turned(
        [
          [0.0, face - 0.012],
          [0.05, face - 0.012],
          [0.07, face - 0.03],
          [0.075, face - 0.07],
        ],
        Math.max(10, spec.around / 2),
      ),
      spec.rimColour,
    ),
  );
  parts.push(
    tint(
      turned(
        [
          [0.0, face - 0.004],
          [0.026, face - 0.006],
          [0.03, face - 0.014],
        ],
        10,
      ),
      spec.accent,
    ),
  );
  return parts;
}

function bikeRim(spec: WheelSpec): BufferGeometry[] {
  const rim = spec.rimRadius;
  const half = spec.width / 2;
  const parts: BufferGeometry[] = [barrel(spec, half * 0.8)];
  for (const side of [-1, 1]) parts.push(lip(spec, side * half * 0.8, spec.accent));
  if (spec.style === 'scooter') {
    /* A pressed-steel dish on both faces, as a small scooter wheel is. */
    for (const side of [-1, 1]) {
      const dish = turned(
        side > 0
          ? [
              [0.0, half * 0.5],
              [0.04, half * 0.52],
              [rim * 0.55, half * 0.28],
              [rim - 0.02, half * 0.62],
            ]
          : [
              [rim - 0.02, -half * 0.62],
              [rim * 0.55, -half * 0.28],
              [0.04, -half * 0.52],
              [0.0, -half * 0.5],
            ],
        spec.around,
      );
      parts.push(tint(dish, spec.rimColour));
    }
    return parts;
  }
  /* Six thin blades, seen from both sides. */
  const blades = 6;
  for (let i = 0; i < blades; i += 1) {
    const angle = (i / blades) * Math.PI * 2;
    const tip = angle + 0.32;
    const blade = put(box(0.016, rim - 0.05, 0.034), {
      at: [0, (rim + 0.03) / 2, 0],
    });
    put(blade, { turn: [tip, 0, 0] });
    parts.push(tint(blade, spec.rimColour));
  }
  parts.push(
    tint(
      turned(
        [
          [0.0, -half * 0.75],
          [0.045, -half * 0.75],
          [0.055, 0],
          [0.045, half * 0.75],
          [0.0, half * 0.75],
        ],
        12,
      ),
      spec.rimColour,
    ),
  );
  return parts;
}

/** A disc and its caliper, for one face of a wheel. */
function brakeAt(spec: WheelSpec, x: number, clock: number): BufferGeometry[] {
  const disc = spec.rimRadius * (spec.style === 'car' ? 0.78 : 0.7);
  const outline: Pair[] = [
    [disc * 0.6, x - 0.005],
    [disc, x - 0.005],
    [disc, x + 0.005],
    [disc * 0.6, x + 0.005],
  ];
  const carrier: Pair[] = [
    [0.03, x - 0.004],
    [disc * 0.62, x - 0.004],
    [disc * 0.62, x + 0.004],
    [0.03, x + 0.004],
  ];
  const caliper = put(softBox(0.045, disc * 0.3, disc * 0.56, 8, 3.4), {
    at: [x, disc * 0.88, 0],
  });
  put(caliper, { turn: [clock, 0, 0] });
  return [
    tint(turned(outline, Math.max(12, spec.around / 2)), STEEL),
    tint(turned(carrier, Math.max(10, spec.around / 3)), BARREL),
    tint(caliper, spec.accent),
  ];
}

export interface BuiltWheel {
  /** Tyre and rim: spins. */
  readonly wheel: BufferGeometry;
  /** Disc and caliper: does not. Null when the tier leaves it off. */
  readonly brake: BufferGeometry | null;
  readonly radius: number;
}

export function buildWheel(spec: WheelSpec): BuiltWheel {
  const tyre = spec.style === 'car' ? carTyre(spec) : roundTyre(spec);
  const rim = spec.style === 'car' ? carRim(spec) : bikeRim(spec);
  const wheel = join([tyre, ...rim]);
  let brake: BufferGeometry | null = null;
  if (spec.brake) {
    if (spec.style === 'car') {
      brake = join(brakeAt(spec, spec.width / 2 - 0.1, -0.9));
    } else if (spec.style === 'superbike') {
      brake = join([
        ...brakeAt(spec, spec.width / 2 + 0.012, -1.9),
        ...brakeAt(spec, -spec.width / 2 - 0.012, -1.9),
      ]);
    } else {
      brake = join(brakeAt(spec, spec.width / 2 + 0.006, -1.9));
    }
  }
  return { wheel: part(wheel), brake: brake === null ? null : part(brake), radius: spec.radius };
}
