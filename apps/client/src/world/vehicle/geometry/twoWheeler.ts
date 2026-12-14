/**
 * A bicycle, a scooter and a motorcycle, built from tubes and shells.
 *
 * A two-wheeler is not a shell with windows, so it is not lofted: a bicycle
 * is a diamond of thin tubes, a fork, a saddle and bars; a scooter is a
 * front shield, a flat floor and a rounded tail; a motorcycle is a tank
 * between the knees, an engine under it, forks, a seat and a short tail.
 * Paint goes on the parts a maker would paint, and every lamp is a lens the
 * fleet's lamp shader lights like a car's.
 *
 * Space: metres, nose along +Z, up +Y. Wheels on the centre line.
 */

import { VEHICLE_LOOK, vehicleShape, type TwoWheelBody, type VehicleKind } from '@roomate/content';
import { vehicleSinks, type Vec, type VehicleSinks } from './buffer.ts';
import type { BuiltVehicle, Detail, WheelMount } from './carBody.ts';
import { box, disc, ring, shell, tube } from './parts.ts';

const PAINT = '#ffffff';
const DARK = '#1b1c1f';
const METAL = '#b9bdc2';
const ENGINE = '#45484d';
const SADDLE = '#18191b';

/** Every lamp, from the vehicle's data shape: a lens the lamp shader lights. */
function lamps(sinks: VehicleSinks, kind: VehicleKind, near: boolean): void {
  for (const light of vehicleShape(kind.id).lights) {
    /* The brake light is the tail lamp's own lens, lit brighter. */
    if (light.role === 'brake') continue;
    const colour =
      light.role === 'head'
        ? VEHICLE_LOOK.lamps.head
        : light.role === 'tail'
          ? VEHICLE_LOOK.lamps.tail
          : VEHICLE_LOOK.lamps.indicator;
    const code = light.role === 'head' ? 0 : light.role === 'tail' ? 1 : light.at.x >= 0 ? 2 : 3;
    sinks.lamps.geometry(
      disc([light.at.x, light.at.y, light.at.z], light.size / 2, 0.03, near ? 12 : 6),
      colour,
      code,
    );
  }
}

function bicycle(sinks: VehicleSinks, axle: number, r: number, near: boolean): void {
  const bb: Vec = [0, 0.3, -0.04];
  const seatTop: Vec = [0, 0.84, -0.2];
  const headTop: Vec = [0, 0.86, axle * 0.72];
  const headBot: Vec = [0, 0.7, axle * 0.8];
  const sides = near ? 8 : 4;
  const frame = (a: Vec, b: Vec, radius: number): void =>
    sinks.body.geometry(tube(a, b, radius, sides), PAINT, 1);
  frame(seatTop, headTop, 0.019);
  frame(bb, headBot, 0.023);
  frame(bb, seatTop, 0.019);
  frame(headBot, headTop, 0.025);
  for (const side of [1, -1]) {
    frame([side * 0.05, bb[1], bb[2]], [side * 0.05, r, -axle], 0.011);
    frame([side * 0.025, seatTop[1] - 0.04, seatTop[2]], [side * 0.05, r, -axle], 0.01);
    frame([side * 0.03, headBot[1], headBot[2]], [side * 0.045, r, axle], 0.013);
  }
  sinks.body.geometry(tube(seatTop, [0, 0.98, -0.25], 0.013, sides), METAL, 0);
  sinks.body.geometry(box([0, 1.0, -0.26], [0.14, 0.05, 0.26], 0.05), SADDLE, 0);
  sinks.body.geometry(tube(headTop, [0, 0.96, axle * 0.68], 0.014, sides), METAL, 0);
  sinks.body.geometry(
    tube([-0.28, 0.97, axle * 0.64], [0.28, 0.97, axle * 0.64], 0.012, sides),
    DARK,
    0,
  );
  if (near) {
    sinks.body.geometry(ring([0.065, bb[1], bb[2]], 0.09, 0.008, 0, Math.PI / 2), METAL, 0);
    sinks.body.geometry(
      tube([0.08, bb[1], bb[2]], [0.08, bb[1] - 0.15, bb[2] + 0.05], 0.009, 5),
      METAL,
      0,
    );
    sinks.body.geometry(
      tube([-0.08, bb[1], bb[2]], [-0.08, bb[1] + 0.15, bb[2] - 0.05], 0.009, 5),
      METAL,
      0,
    );
    sinks.body.geometry(box([0.12, bb[1] - 0.15, bb[2] + 0.05], [0.09, 0.02, 0.06]), DARK, 0);
    sinks.body.geometry(box([-0.12, bb[1] + 0.15, bb[2] - 0.05], [0.09, 0.02, 0.06]), DARK, 0);
    for (const side of [1, -1]) {
      sinks.body.geometry(box([side * 0.3, 0.97, axle * 0.64], [0.09, 0.035, 0.035]), SADDLE, 0);
    }
  }
}

function scooter(sinks: VehicleSinks, axle: number, r: number, near: boolean): void {
  const segs = near ? 16 : 8;
  sinks.body.geometry(
    shell([0, 0.74, axle * 0.7], [0.2, 0.34, 0.07], -0.22, segs, segs - 4),
    PAINT,
    1,
  );
  sinks.body.geometry(box([0, 0.34, 0], [0.3, 0.06, axle * 0.95]), DARK, 0);
  sinks.body.geometry(
    shell([0, 0.58, -axle * 0.66], [0.21, 0.2, 0.42], 0.05, segs, segs - 4),
    PAINT,
    1,
  );
  sinks.body.geometry(box([0, 0.82, -axle * 0.55], [0.26, 0.09, 0.52], 0.04), SADDLE, 0);
  sinks.body.geometry(tube([0, 0.5, axle * 0.83], [0, 1.02, axle * 0.77], 0.035, 8), PAINT, 1);
  sinks.body.geometry(tube([-0.3, 1.04, axle * 0.74], [0.3, 1.04, axle * 0.74], 0.016, 6), DARK, 0);
  sinks.body.geometry(shell([0, 1.04, axle * 0.8], [0.11, 0.07, 0.09], 0, 12, 8), PAINT, 1);
  sinks.body.geometry(tube([0, 0.5, axle * 0.83], [0, r, axle], 0.02, 6), DARK, 0);
  sinks.body.geometry(shell([0, r + 0.22, axle], [0.07, 0.04, 0.17], 0, 10, 6), PAINT, 1);
  if (near) {
    for (const side of [1, -1]) {
      sinks.body.geometry(box([side * 0.31, 1.04, axle * 0.74], [0.08, 0.04, 0.04]), SADDLE, 0);
      sinks.body.geometry(
        tube([side * 0.22, 1.04, axle * 0.74], [side * 0.27, 1.22, axle * 0.7], 0.006, 4),
        DARK,
        0,
      );
      sinks.body.geometry(box([side * 0.28, 1.24, axle * 0.7], [0.08, 0.05, 0.015]), DARK, 0);
    }
  }
}

function motorcycle(sinks: VehicleSinks, axle: number, r: number, near: boolean): void {
  const segs = near ? 16 : 8;
  sinks.body.geometry(shell([0, 0.94, 0.16], [0.17, 0.12, 0.29], -0.12, segs, segs - 4), PAINT, 1);
  sinks.body.geometry(
    shell([0, 1.0, axle * 0.74], [0.16, 0.15, 0.14], 0, segs, segs - 4),
    PAINT,
    1,
  );
  sinks.body.geometry(box([0, 0.9, -0.24], [0.26, 0.08, 0.5], 0.05), SADDLE, 0);
  sinks.body.geometry(shell([0, 0.94, -0.6], [0.12, 0.08, 0.24], 0.18, segs, segs - 4), PAINT, 1);
  sinks.body.geometry(box([0, 0.56, 0.05], [0.3, 0.3, 0.42]), ENGINE, 0);
  sinks.body.geometry(tube([0, 0.98, axle * 0.66], [0, 0.5, -0.12], 0.032, 8), DARK, 0);
  for (const side of [1, -1]) {
    sinks.body.geometry(
      tube([side * 0.09, 1.04, axle * 0.7], [side * 0.09, r, axle], 0.022, 8),
      METAL,
      0,
    );
    sinks.body.geometry(
      tube([side * 0.08, 0.46, -0.1], [side * 0.08, r, -axle], 0.024, 6),
      DARK,
      0,
    );
  }
  sinks.body.geometry(tube([-0.34, 1.1, axle * 0.62], [0.34, 1.1, axle * 0.62], 0.014, 6), DARK, 0);
  sinks.body.geometry(tube([0.15, 0.36, 0.15], [0.19, 0.5, -0.72], 0.045, 10), METAL, 0);
  sinks.body.geometry(shell([0, r + 0.27, axle], [0.08, 0.035, 0.22], 0, 10, 6), PAINT, 1);
  if (near) {
    for (let i = 0; i < 4; i += 1) {
      sinks.body.geometry(box([0, 0.7 + i * 0.045, 0.12], [0.34, 0.012, 0.26]), METAL, 0);
    }
    for (const side of [1, -1]) {
      sinks.body.geometry(box([side * 0.36, 1.1, axle * 0.62], [0.1, 0.04, 0.04]), SADDLE, 0);
      sinks.body.geometry(
        tube([side * 0.26, 1.1, axle * 0.62], [side * 0.32, 1.28, axle * 0.6], 0.007, 4),
        DARK,
        0,
      );
      sinks.body.geometry(box([side * 0.33, 1.3, axle * 0.6], [0.09, 0.05, 0.015]), DARK, 0);
      sinks.body.geometry(box([side * 0.13, 0.3, 0.0], [0.07, 0.02, 0.12]), DARK, 0);
    }
  }
}

export function buildTwoWheeler(
  kind: VehicleKind,
  design: TwoWheelBody,
  detail: Detail,
): BuiltVehicle {
  const sinks = vehicleSinks();
  const near = detail === 'near';
  const r = kind.wheelRadius;
  if (design.frame === 'bicycle') bicycle(sinks, design.axleM, r, near);
  else if (design.frame === 'scooter') scooter(sinks, design.axleM, r, near);
  else motorcycle(sinks, design.axleM, r, near);
  lamps(sinks, kind, near);
  const wheels: WheelMount[] = [
    { x: 0, y: r, z: design.axleM, radius: r, width: design.tyreM, steers: true },
    { x: 0, y: r, z: -design.axleM, radius: r, width: design.tyreM, steers: false },
  ];
  return {
    body: sinks.body.build(),
    glass: null,
    lamps: sinks.lamps.triangles > 0 ? sinks.lamps.build() : null,
    wheels,
    rim: design.rim,
  };
}
