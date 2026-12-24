/**
 * The bars of whatever two-wheeler he is on, as he sees them from the saddle:
 * two grips and their levers, the stem, one small dial, and the little that
 * tells a scooter's painted nose from a motorcycle's lamp and a bicycle's bell.
 *
 * Built about the middle of the bars, ahead +Z and his left +X.
 */

import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
} from 'three';
import { DRIVER_DIALS, RIDER_SEAT, type VehicleKindId } from '@roomate/content';
import { blob, join, pipe, put, softBox, tint, turned } from '../build/geo.ts';
import { CABIN_COLOURS } from './cabin.ts';
import { DIALS_FACE, cabinTextures } from './cabinTextures.ts';
import { figures, needleTurn, type Slot } from './cluster.ts';

const C = CABIN_COLOURS;

/** The bar, bent forward to the stem, with a grip and a lever at each end. */
function bar(): BufferGeometry[] {
  const { thickM, gripM } = RIDER_SEAT.bars;
  const [from, to] = gripM;
  const parts = [
    pipe(
      [
        [-from, 0, 0],
        [-0.06, -0.004, 0.022],
        [0.06, -0.004, 0.022],
        [from, 0, 0],
      ],
      thickM * 0.72,
      10,
      18,
    ),
    /* The stem, going down to the wheel. */
    pipe(
      [
        [0, -0.006, 0.022],
        [0, -0.16, 0.06],
        [0, -0.4, 0.13],
      ],
      0.019,
      12,
      8,
    ),
  ].map((g) => tint(g, C.metalDark));
  for (const side of [1, -1]) {
    const grip = pipe(
      [
        [side * from, 0, 0],
        [side * to, -0.002, -0.006],
      ],
      thickM,
      14,
      4,
    );
    const lever = pipe(
      [
        [side * (from - 0.012), -0.004, 0.03],
        [side * (from + 0.05), -0.008, 0.056],
        [side * to, -0.012, 0.05],
      ],
      0.0052,
      8,
      10,
    );
    const end = put(blob(0.034, 0.034, 0.02, 14, 8), { at: [side * to, -0.002, -0.006] });
    parts.push(tint(grip, C.black), tint(lever, C.metalDark), tint(end, C.black));
  }
  return parts;
}

/** The ring the dial sits in, and the cup under it. */
function dialCase(): BufferGeometry[] {
  const { at, radiusM, back } = RIDER_SEAT.dial;
  const rim = turned(
    [
      [radiusM * 1.13, 0.012],
      [radiusM * 1.13, -0.004],
      [radiusM * 1.02, -0.006],
      [radiusM * 0.99, -0.001],
    ],
    36,
  );
  const cup = blob(radiusM * 2.2, radiusM * 2.2, 0.05, 24, 12);
  return [
    tint(put(put(rim, { turn: [0, Math.PI / 2, 0] }), { at, turn: [back, 0, 0] }), C.metalDark),
    tint(put(put(cup, { at: [0, 0, 0.027] }), { at, turn: [back, 0, 0] }), C.black),
  ];
}

/** What is only this kind's, in its own paint and in the bars' colours. */
export function ownParts(kindId: VehicleKindId): {
  readonly painted: readonly BufferGeometry[];
  readonly plain: readonly BufferGeometry[];
} {
  if (kindId === 'scooter') {
    return {
      painted: [
        put(softBox(0.2, 0.085, 0.13, 20), { at: [0, -0.052, 0.1], turn: [0.3, 0, 0] }),
        put(softBox(0.3, 0.3, 0.05, 20), { at: [0, -0.25, 0.14], turn: [-0.2, 0, 0] }),
      ],
      plain: [],
    };
  }
  if (kindId === 'motorcycle') {
    return {
      painted: [put(blob(0.165, 0.15, 0.17, 28, 16), { at: [0, -0.045, 0.15] })],
      plain: [
        tint(put(softBox(0.15, 0.022, 0.07, 12), { at: [0, -0.028, 0.03] }), C.metalDark),
        ...[1, -1].map((side) =>
          tint(
            pipe(
              [
                [side * 0.07, -0.02, 0.04],
                [side * 0.075, -0.4, 0.2],
              ],
              0.017,
              12,
              4,
            ),
            C.metalDark,
          ),
        ),
      ],
    };
  }
  /* A bicycle: a bell by his left thumb. */
  return {
    painted: [],
    plain: [tint(put(blob(0.036, 0.026, 0.036, 18, 10), { at: [0.078, 0.02, 0.014] }), C.gold)],
  };
}

export interface RiderBars {
  readonly root: Group;
  /** Lay the needle and the figures for this speed. */
  readonly show: (speedMps: number, seconds: number) => void;
  readonly dispose: () => void;
}

/** The speed dial's own circle of the painted cluster. */
function dialFace(radiusM: number): CircleGeometry {
  const made = new CircleGeometry(radiusM, 40);
  const [, [cx, cy]] = DIALS_FACE.dials;
  const uv = made.getAttribute('uv');
  const r = DIALS_FACE.radius * 1.03;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(
      i,
      (cx + (uv.getX(i) - 0.5) * 2 * r) / DIALS_FACE.width,
      1 - (cy - (uv.getY(i) - 0.5) * 2 * r) / DIALS_FACE.height,
    );
  }
  return made;
}

function needle(long: number): BufferGeometry {
  const made = new BufferGeometry();
  const at = [-long * 0.16, 0.0011, 0, -long * 0.16, -0.0011, 0, long, 0, 0];
  made.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  made.setIndex([0, 1, 2]);
  return made;
}

export function buildRiderBars(kindId: VehicleKindId, colour: string): RiderBars {
  const root = new Group();
  root.name = 'rider-bars';
  const t = cabinTextures();
  const own = ownParts(kindId);
  const body = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
  const paint = new MeshStandardMaterial({ color: new Color(colour), roughness: 0.32 });
  const lit = new MeshStandardMaterial({
    ...{ map: t.dials, emissiveMap: t.dials, emissive: new Color('#ffffff') },
    ...{ emissiveIntensity: 0.75, roughness: 0.3 },
  });
  const amber = new MeshBasicMaterial({ color: new Color('#ff8a3c'), toneMapped: false });
  const print = new MeshBasicMaterial({ map: t.figures, transparent: true, toneMapped: false });
  const piece = (geometry: BufferGeometry, look: Material): Mesh => {
    const mesh = new Mesh(geometry, look);
    mesh.userData['roomateNoSnow'] = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  root.add(piece(join([...bar(), ...dialCase(), ...own.plain]), body));
  if (own.painted.length > 0) {
    root.add(piece(join(own.painted.map((g) => tint(g, '#ffffff'))), paint));
  }

  const { at, radiusM, back } = RIDER_SEAT.dial;
  const face = piece(dialFace(radiusM), lit);
  face.position.set(...at);
  /* Towards him, and lying back. */
  face.rotation.set(back, Math.PI, 0, 'XYZ');
  const hand = piece(needle(radiusM * 0.72), amber);
  hand.position.z = 0.0022;
  const tall = radiusM * 0.4;
  const slot = (x: number): Slot => ({ x, y: -radiusM * 0.56, tall });
  const laid = figures([slot(-tall * 0.31), slot(tall * 0.31)]);
  const speed = piece(laid.geometry, print);
  speed.position.z = 0.0015;
  face.add(hand, speed);
  root.add(face);

  let shown = 0;
  let last = -1;
  return {
    root,
    show: (speedMps, seconds) => {
      const kph = Math.abs(speedMps) * 3.6;
      const ease = 1 - Math.exp((-seconds * 1000) / DRIVER_DIALS.needleMs);
      shown += (kph / DRIVER_DIALS.kphMost - shown) * ease;
      hand.rotation.z = needleTurn(shown);
      const whole = Math.min(99, Math.round(kph));
      if (whole === last) return;
      last = whole;
      laid.set(0, whole < 10 ? ' ' : String(Math.floor(whole / 10)));
      laid.set(1, String(whole % 10));
    },
    dispose: () => {
      root.traverse((node) => {
        if (node instanceof Mesh) (node as Mesh).geometry.dispose();
      });
      for (const look of [body, paint, lit, amber, print]) look.dispose();
    },
  };
}
