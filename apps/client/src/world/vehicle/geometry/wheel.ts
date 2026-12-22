/**
 * The wheel: the part that decides whether a shape in the road is a car.
 *
 * One unit wheel (radius 1, width 1, axle along X, outer face at +X) scaled
 * per vehicle, so every wheel in the street is one batched draw. The tyre is
 * turned on a lathe: a satin sidewall with a moulded rib, and a darker
 * tread band with grooves round it; the rim is
 * dished, with five twin spokes, a hub and a brake disc behind it, so a
 * turning wheel reads as turning. The rim is painted with the instance
 * colour (alloy, graphite or steel); the tyre stays black whatever it is.
 *
 * A bicycle's wheel is its own thing: a thin tyre, a narrow rim and
 * sixteen wire spokes.
 */

import { CircleGeometry, LatheGeometry, Matrix4, Vector2, type BufferGeometry } from 'three';
import { TriangleSink } from './buffer.ts';
import { axleDisc, box } from './parts.ts';

const TYRE = '#111213';
const SIDEWALL = '#26282b';

type Profile = readonly (readonly [number, number])[];

/** The whole tyre in one turning, for a wheel seen from far off: a tread and its two shoulders. */
const TYRE_FAR: Profile = [
  [0.64, -0.46],
  [1, -0.36],
  [1, 0.36],
  [0.64, 0.46],
];

/** The tyre across the road: the same round shoulders and a flat tread, its grooves and rib too fine to see. */
const TYRE_MID: Profile = [
  [0.64, -0.4],
  [0.8, -0.52],
  [0.95, -0.47],
  [1, -0.3],
  [1, 0.3],
  [0.95, 0.47],
  [0.8, 0.535],
  [0.64, 0.4],
];

/** The inner sidewall, from the bead out to the shoulder. */
const SIDEWALL_IN: Profile = [
  [0.64, -0.4],
  [0.7, -0.5],
  [0.88, -0.52],
  [0.95, -0.47],
];

/** Groove, rib, groove: the tread from one shoulder to the other. */
const TREAD: Profile = [
  [0.95, -0.47],
  [0.99, -0.4],
  [1, -0.33],
  [1, -0.24],
  [0.975, -0.23],
  [0.975, -0.19],
  [1, -0.18],
  [1, -0.03],
  [0.975, -0.02],
  [0.975, 0.02],
  [1, 0.03],
  [1, 0.18],
  [0.975, 0.19],
  [0.975, 0.23],
  [1, 0.24],
  [1, 0.33],
  [0.99, 0.4],
  [0.95, 0.47],
];

/** The outer sidewall, with a moulded rib round it, in to the rim. */
const SIDEWALL_OUT: Profile = [
  [0.95, 0.47],
  [0.88, 0.52],
  [0.84, 0.535],
  [0.82, 0.55],
  [0.8, 0.535],
  [0.7, 0.5],
  [0.64, 0.4],
];

/** A bicycle's tyre and rim across the road: a flat band each. */
const BICYCLE_TYRE_FAR: Profile = [
  [0.88, -0.4],
  [1, -0.2],
  [1, 0.2],
  [0.88, 0.4],
];
const BICYCLE_RIM_FAR: Profile = [
  [0.82, 0.3],
  [0.89, 0.42],
  [0.89, -0.42],
  [0.82, -0.3],
];
const RIM = '#ffffff';
const BARREL = '#26272a';
const BRAKE = '#55585c';
const CALIPER = '#3a3c40';

/** Turn a lathe made round Y into one whose axle is X. */
const TO_X_AXLE = new Matrix4().makeRotationZ(-Math.PI / 2);

function lathe(profile: Profile, segments: number): BufferGeometry {
  const geometry = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  );
  geometry.applyMatrix4(TO_X_AXLE);
  return geometry;
}

/** A rim spoke or a bicycle's wire, standing in the wheel's plane. */
function spoke(
  angle: number,
  inner: number,
  outer: number,
  x: number,
  width: number,
  depth: number,
): BufferGeometry {
  const length = outer - inner;
  const mid = (inner + outer) / 2;
  const geometry = box([x, 0, 0], [depth, length, width]);
  geometry.applyMatrix4(new Matrix4().makeTranslation(0, mid, 0));
  geometry.applyMatrix4(new Matrix4().makeRotationX(angle));
  return geometry;
}

/** As built beside it, across the road, and down the street. */
export type WheelDetail = 'near' | 'mid' | 'far';

/** The wheel across the road: ten spokes over a dark barrel, a lip and a hub, and nothing behind them. */
function midWheel(): BufferGeometry {
  const sink = new TriangleSink(true, 'paint');
  const segments = 20;
  sink.geometry(lathe(TYRE_MID, segments), TYRE, 0);
  sink.geometry(
    lathe(
      [
        [0.69, 0.42],
        [0.62, 0.34],
      ],
      segments,
    ),
    RIM,
    1,
  );
  sink.geometry(axleDisc(-0.1, 0.64, 0.02, segments), BARREL, 0);
  sink.geometry(axleDisc(-0.02, 0.5, 0.05, 12), BRAKE, 0);
  for (let i = 0; i < 5; i += 1) {
    const base = (i / 5) * Math.PI * 2;
    for (const offset of [-0.1, 0.1])
      sink.geometry(spoke(base + offset, 0.16, 0.64, 0.3, 0.07, 0.07), RIM, 1);
  }
  sink.geometry(axleDisc(0.33, 0.2, 0.06, 10), RIM, 1);
  return sink.build();
}

/** The wheel down the street, seventeen points across: a black ring with a pale face, dark behind. */
function farWheel(): BufferGeometry {
  const sink = new TriangleSink(true, 'paint');
  const segments = 12;
  sink.geometry(lathe(TYRE_FAR, segments), TYRE, 0);
  const face = (x: number): BufferGeometry =>
    new CircleGeometry(0.64, segments).rotateY((Math.sign(x) * Math.PI) / 2).translate(x, 0, 0);
  sink.geometry(face(0.45), RIM, 1);
  sink.geometry(face(-0.45), BARREL, 0);
  return sink.build();
}

export function carWheel(detail: WheelDetail): BufferGeometry {
  if (detail === 'mid') return midWheel();
  if (detail === 'far') return farWheel();
  const sink = new TriangleSink(true, 'paint');
  const segments = 36;
  /* Near to, the tyre is three turnings: a satin sidewall each side with a
     moulded rib, and between them a darker tread band cut by grooves. */
  sink.geometry(lathe(SIDEWALL_IN, segments), SIDEWALL, 0);
  sink.geometry(lathe(TREAD, segments), TYRE, 0);
  sink.geometry(lathe(SIDEWALL_OUT, segments), SIDEWALL, 0);
  /* The rim's lip, its barrel (dark, seen between the spokes) and the dish. */
  sink.geometry(
    lathe(
      [
        [0.66, 0.42],
        [0.69, 0.4],
        [0.66, 0.34],
      ],
      segments,
    ),
    RIM,
    1,
  );
  sink.geometry(
    lathe(
      [
        [0.64, 0.34],
        [0.63, -0.38],
      ],
      segments,
    ).applyMatrix4(new Matrix4().makeScale(-1, 1, 1)),
    BARREL,
    0,
  );
  sink.geometry(axleDisc(-0.3, 0.62, 0.02, segments), BARREL, 0);
  /* Brake disc and caliper, behind the spokes. */
  sink.geometry(axleDisc(-0.02, 0.5, 0.05, 24), BRAKE, 0);
  sink.geometry(box([0.02, 0.38, 0.22], [0.12, 0.14, 0.26], 0, 0, 0.5), CALIPER, 0);
  /* Five twin spokes, dished out towards the face. */
  for (let i = 0; i < 5; i += 1) {
    const base = (i / 5) * Math.PI * 2;
    for (const offset of [-0.1, 0.1]) {
      sink.geometry(spoke(base + offset, 0.16, 0.64, 0.3, 0.07, 0.07), RIM, 1);
    }
  }
  sink.geometry(axleDisc(0.33, 0.2, 0.06, 18), RIM, 1);
  sink.geometry(axleDisc(0.37, 0.08, 0.03, 12), BARREL, 0);
  return sink.build();
}

/**
 * A bicycle wheel, at unit size. Its width is scaled to the tyre, so the
 * spokes are drawn proportionally thicker across to come out wire-thin.
 */
export function spokedWheel(detail: 'near' | 'far' = 'near'): BufferGeometry {
  const sink = new TriangleSink(true, 'paint');
  if (detail === 'far') {
    sink.geometry(lathe(BICYCLE_TYRE_FAR, 16), TYRE, 0);
    sink.geometry(lathe(BICYCLE_RIM_FAR, 16), RIM, 1);
    for (let i = 0; i < 6; i += 1)
      sink.geometry(spoke((i / 6) * Math.PI * 2, 0.08, 0.84, 0, 0.018, 0.12), RIM, 1);
    return sink.build();
  }
  sink.geometry(
    lathe(
      [
        [0.88, -0.3],
        [0.92, -0.5],
        [0.98, -0.46],
        [1, 0],
        [0.98, 0.46],
        [0.92, 0.5],
        [0.88, 0.3],
      ],
      32,
    ),
    TYRE,
    0,
  );
  sink.geometry(
    lathe(
      [
        [0.82, -0.3],
        [0.89, -0.32],
        [0.89, 0.32],
        [0.82, 0.3],
      ],
      32,
    ),
    RIM,
    1,
  );
  for (let i = 0; i < 16; i += 1) {
    sink.geometry(
      spoke((i / 16) * Math.PI * 2, 0.08, 0.84, i % 2 === 0 ? 0.12 : -0.12, 0.012, 0.12),
      RIM,
      1,
    );
  }
  sink.geometry(axleDisc(0, 0.08, 1.2, 10), BRAKE, 0);
  return sink.build();
}
