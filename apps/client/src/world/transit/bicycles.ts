/**
 * The three bikes the raccoons ride: a city bike with a basket and
 * mudguards, a road bike with drop bars, and a long cargo bike with a box
 * on the front.
 *
 * Built in the rider's own leg lengths (`RIDE_POSE`), not metres: the
 * saddle, the cranks and the grips sit exactly where the baked ride pose
 * puts the hips, feet and hands (`scene/ridePose.ts`), and each bike is
 * drawn at its rider's leg length, so every raccoon fits their bike.
 *
 * Space: +Z forward, +Y up, the origin on the road under the saddle.
 * Each bike is four pieces drawn instanced: the frame (painted), the front
 * end that steers (fork, stem, bars), the wheels and the cranks, which
 * turn. Paint follows the `paint` weight, as on the cars (`buffer.ts`).
 */

import { Color, MeshLambertMaterial, Quaternion, Vector3, type BufferGeometry } from 'three';
import { RIDE_POSE, type BikeStyleId } from '@roomate/content';
import { TriangleSink, type Vec } from '../vehicle/geometry/buffer.ts';
import { box, disc, tube } from '../vehicle/geometry/parts.ts';
import { spokedWheel } from '../vehicle/geometry/wheel.ts';

const PAINT = '#ffffff';
const DARK = '#1d1e21';
const METAL = '#a9adb2';
const SADDLE = '#2a2220';
const WICKER = '#a07a4c';
const CRATE = '#9b7650';
const LAMP = '#f3ead2';

/** The points every bike shares: where the rider's hips, feet and hands go. */
const P = RIDE_POSE;
export const BIKE_POINTS = {
  saddle: P.crankDown + P.bbHeight,
  bb: [0, P.bbHeight, P.crankForward] as Vec,
  grip: { y: P.crankDown + P.bbHeight + P.gripUp, z: P.gripForward, x: P.gripSide },
  /** Where the steering turns: the head tube's top, and its axis. */
  head: [0, 1.24, 0.86] as Vec,
  headAxis: new Vector3(0, 0.24, -0.07).normalize(),
} as const;

export interface BikeShape {
  readonly id: BikeStyleId;
  readonly frame: BufferGeometry;
  readonly front: BufferGeometry;
  readonly rear: { readonly at: Vec; readonly radius: number; readonly width: number };
  readonly wheel: { readonly at: Vec; readonly radius: number; readonly width: number };
  /** True when the front wheel turns with the bars, about the head tube. */
  readonly wheelSteers: boolean;
  /** Nose to tail, leg lengths. */
  readonly length: number;
}

function part(sink: TriangleSink, a: Vec, b: Vec, radius: number, colour = PAINT, paint = 1): void {
  sink.geometry(tube(a, b, radius, 6), colour, paint);
}

/** A curved tube through points, drawn as straight pieces. */
function bend(
  sink: TriangleSink,
  points: readonly Vec[],
  radius: number,
  colour = PAINT,
  paint = 1,
) {
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a !== undefined && b !== undefined) part(sink, a, b, radius, colour, paint);
  }
}

/** An arc round an axle across the bike: a mudguard, a chain guard. */
function arc(
  sink: TriangleSink,
  centre: Vec,
  radius: number,
  from: number,
  to: number,
  x: number,
  width: number,
  colour: string,
  paint: number,
): void {
  const steps = 9;
  for (let i = 0; i < steps; i += 1) {
    const a0 = from + ((to - from) * i) / steps;
    const a1 = from + ((to - from) * (i + 1)) / steps;
    const mid = (a0 + a1) / 2;
    const at: Vec = [x, centre[1] + Math.cos(mid) * radius, centre[2] + Math.sin(mid) * radius];
    const chord = 2 * radius * Math.sin((a1 - a0) / 2);
    sink.geometry(box(at, [width, 0.012, chord * 1.04], mid), colour, paint);
  }
}

const S = BIKE_POINTS.saddle;
const BB = BIKE_POINTS.bb;
const HEAD = BIKE_POINTS.head;
const GRIP = BIKE_POINTS.grip;

/** Along the head tube's axis from its top, `t` leg lengths (negative is down). */
function onHead(t: number): Vec {
  const axis = BIKE_POINTS.headAxis;
  return [0, HEAD[1] + axis.y * t, HEAD[2] + axis.z * t];
}

function saddleAndPost(sink: TriangleSink, seatTop: Vec): void {
  part(sink, seatTop, [0, S - 0.07, -0.02], 0.018, METAL, 0);
  sink.geometry(box([0, S - 0.05, -0.04], [0.15, 0.05, 0.24], 0.06), SADDLE, 0);
  sink.geometry(box([0, S - 0.05, 0.08], [0.07, 0.04, 0.12], 0.03), SADDLE, 0);
}

function chain(sink: TriangleSink, rear: Vec): void {
  const x = -0.1;
  sink.geometry(disc([x, BB[1], BB[2]], 0.13, 0.015, 16), METAL, 0);
  part(sink, [x, BB[1] + 0.12, BB[2]], [x, rear[1] + 0.06, rear[2]], 0.007, DARK, 0);
  part(sink, [x, BB[1] - 0.12, BB[2]], [x, rear[1] - 0.06, rear[2]], 0.007, DARK, 0);
  sink.geometry(disc([x, rear[1], rear[2]], 0.06, 0.015, 12), METAL, 0);
}

function stays(sink: TriangleSink, seatTop: Vec, rear: Vec): void {
  for (const side of [1, -1]) {
    part(sink, [side * 0.04, BB[1], BB[2]], [side * 0.07, rear[1], rear[2]], 0.014);
    part(
      sink,
      [side * 0.02, seatTop[1], seatTop[2] - 0.02],
      [side * 0.07, rear[1], rear[2]],
      0.012,
    );
  }
}

/** Fork legs from the head tube's foot down to an axle, either side of the wheel. */
function fork(sink: TriangleSink, from: Vec, axle: Vec, paint = 1): void {
  for (const side of [1, -1]) {
    part(
      sink,
      [side * 0.03, from[1], from[2]],
      [side * 0.07, axle[1], axle[2]],
      0.016,
      PAINT,
      paint,
    );
  }
  sink.geometry(box([0, from[1] + 0.01, from[2]], [0.16, 0.04, 0.06]), PAINT, paint);
}

/** The stem and bars up to the rider's grips; `drops` for a road bike. */
function bars(sink: TriangleSink, drops: boolean): void {
  const top = onHead(0.06);
  const clamp: Vec = [0, GRIP.y - 0.06, GRIP.z + 0.1];
  part(sink, HEAD, top, 0.026, PAINT, 1);
  part(sink, top, clamp, 0.02, METAL, 0);
  if (drops) {
    part(
      sink,
      [-GRIP.x * 0.62, clamp[1], clamp[2]],
      [GRIP.x * 0.62, clamp[1], clamp[2]],
      0.014,
      DARK,
      0,
    );
    for (const side of [1, -1]) {
      const x = side * GRIP.x * 0.62;
      bend(
        sink,
        [
          [x, clamp[1], clamp[2]],
          [side * GRIP.x, GRIP.y, GRIP.z + 0.06],
          [side * GRIP.x, GRIP.y, GRIP.z - 0.02],
          [side * GRIP.x, GRIP.y - 0.16, GRIP.z + 0.04],
          [side * GRIP.x, GRIP.y - 0.2, GRIP.z - 0.06],
        ],
        0.016,
        DARK,
        0,
      );
    }
    return;
  }
  for (const side of [1, -1]) {
    bend(
      sink,
      [
        [0, clamp[1], clamp[2]],
        [side * GRIP.x * 0.55, clamp[1] + 0.02, clamp[2]],
        [side * (GRIP.x - 0.06), GRIP.y, GRIP.z + 0.02],
      ],
      0.014,
      METAL,
      0,
    );
    part(
      sink,
      [side * (GRIP.x - 0.08), GRIP.y, GRIP.z + 0.02],
      [side * (GRIP.x + 0.06), GRIP.y, GRIP.z - 0.01],
      0.024,
      DARK,
      0,
    );
    /* A brake lever under each grip: it is how the rider stops. */
    part(
      sink,
      [side * (GRIP.x - 0.04), GRIP.y - 0.01, GRIP.z + 0.05],
      [side * (GRIP.x + 0.04), GRIP.y - 0.04, GRIP.z + 0.1],
      0.006,
      METAL,
      0,
    );
  }
}

function city(): BikeShape {
  const R = 0.42;
  const rear: Vec = [0, R, -0.32];
  const front: Vec = [0, R, 1.06];
  const seatTop: Vec = [0, S - 0.2, 0.08];
  const frame = new TriangleSink(true, 'paint');
  /* A step-through: one low curved tube from the bracket to the head. */
  bend(frame, [BB, [0, 0.5, 0.52], [0, 0.78, 0.8], onHead(-0.3)], 0.024);
  part(frame, onHead(-0.3), onHead(0.0), 0.028);
  part(frame, BB, seatTop, 0.022);
  stays(frame, seatTop, rear);
  saddleAndPost(frame, seatTop);
  chain(frame, rear);
  /* The chain guard, the rear mudguard and the rack over it. */
  frame.geometry(box([-0.12, BB[1] + 0.02, (BB[2] + rear[2]) / 2], [0.012, 0.11, 0.62]), PAINT, 1);
  arc(frame, rear, R + 0.05, -2.6, 0.55, 0, 0.09, PAINT, 1);
  for (const side of [1, -1]) {
    part(frame, [side * 0.09, R + 0.32, -0.12], [side * 0.09, R + 0.32, -0.6], 0.01, METAL, 0);
    part(frame, [side * 0.09, R + 0.32, -0.58], [side * 0.07, R, rear[2]], 0.009, METAL, 0);
  }
  for (const z of [-0.2, -0.35, -0.5])
    part(frame, [-0.09, R + 0.32, z], [0.09, R + 0.32, z], 0.008, METAL, 0);
  frame.geometry(box([0, R + 0.24, -0.66], [0.08, 0.04, 0.02]), '#a3241d', 0);

  const steer = new TriangleSink(true, 'paint');
  fork(steer, onHead(-0.3), front);
  arc(steer, front, R + 0.05, -0.5, 1.9, 0, 0.09, PAINT, 1);
  bars(steer, false);
  /* The basket on the bars, and the lamp under it. */
  const basket: Vec = [0, GRIP.y - 0.12, GRIP.z + 0.38];
  steer.geometry(box([basket[0], basket[1] - 0.12, basket[2]], [0.4, 0.02, 0.32]), WICKER, 0);
  for (const side of [1, -1]) {
    steer.geometry(box([side * 0.2, basket[1], basket[2]], [0.02, 0.24, 0.32]), WICKER, 0);
    steer.geometry(box([0, basket[1], basket[2] + side * 0.16], [0.4, 0.24, 0.02]), WICKER, 0);
  }
  steer.geometry(disc([0, basket[1] - 0.2, basket[2] + 0.12], 0.05, 0.05, 10), LAMP, 0);
  return {
    id: 'city',
    frame: frame.build(),
    front: steer.build(),
    rear: { at: rear, radius: R, width: 0.09 },
    wheel: { at: front, radius: R, width: 0.09 },
    wheelSteers: true,
    length: 1.38 + 2 * R,
  };
}

function road(): BikeShape {
  const R = 0.42;
  const rear: Vec = [0, R, -0.3];
  const front: Vec = [0, R, 1.06];
  const seatTop: Vec = [0, S - 0.14, 0.05];
  const frame = new TriangleSink(true, 'paint');
  part(frame, seatTop, onHead(-0.04), 0.02);
  part(frame, BB, onHead(-0.3), 0.026);
  part(frame, BB, seatTop, 0.021);
  part(frame, onHead(-0.3), onHead(0.0), 0.024);
  stays(frame, seatTop, rear);
  saddleAndPost(frame, seatTop);
  chain(frame, rear);
  frame.geometry(box([0, seatTop[1] - 0.04, seatTop[2] + 0.02], [0.03, 0.08, 0.03]), DARK, 0);

  const steer = new TriangleSink(true, 'paint');
  fork(steer, onHead(-0.3), front);
  bars(steer, true);
  return {
    id: 'road',
    frame: frame.build(),
    front: steer.build(),
    rear: { at: rear, radius: R, width: 0.055 },
    wheel: { at: front, radius: R, width: 0.055 },
    wheelSteers: true,
    length: 1.36 + 2 * R,
  };
}

function cargo(): BikeShape {
  const R = 0.42;
  const r = 0.3;
  const rear: Vec = [0, R, -0.32];
  const front: Vec = [0, r, 1.98];
  const seatTop: Vec = [0, S - 0.2, 0.08];
  const frame = new TriangleSink(true, 'paint');
  bend(frame, [BB, [0, 0.5, 0.52], [0, 0.78, 0.8], onHead(-0.3)], 0.026);
  part(frame, onHead(-0.3), onHead(0.0), 0.028);
  part(frame, BB, seatTop, 0.022);
  stays(frame, seatTop, rear);
  saddleAndPost(frame, seatTop);
  chain(frame, rear);
  arc(frame, rear, R + 0.05, -2.6, 0.55, 0, 0.09, PAINT, 1);
  /* The long boom to the small front wheel, and the box riding on it. */
  for (const side of [1, -1]) {
    bend(
      frame,
      [
        [side * 0.06, BB[1], BB[2]],
        [side * 0.08, 0.3, 0.9],
        [side * 0.08, 0.3, 1.62],
        [side * 0.05, 0.62, front[2] - 0.1],
      ],
      0.022,
    );
  }
  part(frame, [0, 0.62, front[2] - 0.1], [0, 0.62, front[2] - 0.02], 0.026);
  fork(frame, [0, 0.62, front[2] - 0.02], front);
  const crate = { z0: 0.92, z1: 1.58, y0: 0.34, y1: 0.86, x: 0.3 };
  const mid = (crate.z0 + crate.z1) / 2;
  const deep = crate.z1 - crate.z0;
  frame.geometry(box([0, crate.y0, mid], [crate.x * 2, 0.03, deep]), CRATE, 0);
  for (const side of [1, -1]) {
    frame.geometry(
      box([side * crate.x, (crate.y0 + crate.y1) / 2, mid], [0.03, crate.y1 - crate.y0, deep]),
      CRATE,
      0,
    );
    frame.geometry(
      box(
        [0, (crate.y0 + crate.y1) / 2, side > 0 ? crate.z1 : crate.z0],
        [crate.x * 2, crate.y1 - crate.y0, 0.03],
      ),
      CRATE,
      0,
    );
  }
  frame.geometry(disc([0, crate.y1 - 0.12, crate.z1 + 0.03], 0.05, 0.05, 10), LAMP, 0);

  const steer = new TriangleSink(true, 'paint');
  part(steer, onHead(-0.3), [0, 0.6, 0.84], 0.016, METAL, 0);
  bars(steer, false);
  return {
    id: 'cargo',
    frame: frame.build(),
    front: steer.build(),
    rear: { at: rear, radius: R, width: 0.1 },
    wheel: { at: front, radius: r, width: 0.08 },
    wheelSteers: false,
    length: 2.3 + R + r,
  };
}

/** The cranks: two arms and two pedals round the bottom bracket, the left one up. */
function cranks(): BufferGeometry {
  const sink = new TriangleSink(true, 'paint');
  const r = RIDE_POSE.crankRadius;
  part(sink, [-0.12, 0, 0], [0.12, 0, 0], 0.02, METAL, 0);
  for (const side of [1, -1]) {
    const y = side * r;
    part(sink, [side * 0.12, 0, 0], [side * 0.12, y, 0], 0.016, METAL, 0);
    part(sink, [side * 0.12, y, 0], [side * 0.22, y, 0], 0.01, METAL, 0);
    sink.geometry(box([side * 0.21, y, 0], [0.1, 0.025, 0.07]), DARK, 0);
  }
  return sink.build();
}

export interface BikeKit {
  readonly shapes: Readonly<Record<BikeStyleId, BikeShape>>;
  readonly wheel: BufferGeometry;
  /** The wheel past `VEHICLE_LOOK.wheelM`. */
  readonly wheelFar: BufferGeometry;
  readonly cranks: BufferGeometry;
  readonly material: MeshLambertMaterial;
  dispose(): void;
}

/**
 * One material for every piece: vertex colours, with the bike's own
 * colour laid on only where `paint` says, so a red frame keeps black tyres.
 */
function paintedMaterial(): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, color: new Color('#ffffff') });
  material.customProgramCacheKey = () => 'roomate-bike';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float paint;')
      .replace(
        '#include <color_vertex>',
        `#if defined( USE_COLOR_ALPHA )
  vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_BATCHING_COLOR )
  vColor.xyz = vec3( 1.0 );
#endif
#ifdef USE_COLOR
  vColor.xyz *= color.xyz;
#endif
#ifdef USE_BATCHING_COLOR
  vColor.xyz = mix( vColor.xyz, vColor.xyz * getBatchingColor( getIndirectIndex( gl_DrawID ) ).xyz, paint );
#endif`,
      );
  };
  return material;
}

export function buildBikeKit(): BikeKit {
  const shapes = { city: city(), road: road(), cargo: cargo() };
  const wheel = spokedWheel();
  const wheelFar = spokedWheel('far');
  const crankSet = cranks();
  const material = paintedMaterial();
  return {
    shapes,
    wheel,
    wheelFar,
    cranks: crankSet,
    material,
    dispose() {
      for (const shape of Object.values(shapes)) {
        shape.frame.dispose();
        shape.front.dispose();
      }
      wheel.dispose();
      wheelFar.dispose();
      crankSet.dispose();
      material.dispose();
    },
  };
}

const turn = new Quaternion();
const pivot = new Vector3();

/** The steering, as a turn about the head tube: for the front end and its wheel. */
export function steerTurn(angle: number, out: Quaternion = turn): Quaternion {
  return out.setFromAxisAngle(BIKE_POINTS.headAxis, angle);
}

/** The head tube's top, where the front end turns about. */
export function steerPivot(out: Vector3 = pivot): Vector3 {
  return out.set(HEAD[0], HEAD[1], HEAD[2]);
}
