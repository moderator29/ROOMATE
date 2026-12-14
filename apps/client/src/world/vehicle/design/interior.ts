/**
 * The cabin: seats, dashboard, steering wheel, screens and the console.
 *
 * Seen through tinted glass from the street it is a set of dark shapes at
 * the right heights — headrests, a wheel, the dash's line — and that is
 * what makes a car read as occupied space rather than a solid. Near the
 * camera it is modelled properly enough for the driver's-eye view.
 */

import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { vehicleAnchors } from '@roomate/content';
import type { BodyShape } from './body.ts';
import { addPiece, type Pieces } from './loft.ts';
import type { Detail } from './materials.ts';

function box(w: number, h: number, d: number, round: boolean): BufferGeometry {
  return round
    ? new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.3)
    : new BoxGeometry(w, h, d);
}

/** Place a part: tilt it back about X, then move it. */
function at(geometry: BufferGeometry, x: number, y: number, z: number, tilt = 0): BufferGeometry {
  geometry.applyMatrix4(new Matrix4().makeRotationX(tilt));
  geometry.translate(x, y, z);
  return geometry;
}

export function buildInterior(pieces: Pieces, shape: BodyShape, detail: Detail): void {
  if (detail === 'far') return;
  const near = detail === 'near';
  const design = shape.design;
  const { cabin } = design;
  const anchors = vehicleAnchors(design);

  // Seats, one per hip point; a bench row shares one back.
  for (const seat of anchors.seats) {
    const [x, y, z] = seat.hip;
    const front = seat.row === 0;
    const w = front ? 0.5 : 0.46;
    // Only the backrest is seen in profile through the glass; it alone is rounded.
    addPiece(pieces, 'seat', at(box(w, 0.13, 0.5, false), x, y - 0.06, z + 0.16));
    addPiece(pieces, 'seat', at(box(w, 0.62, 0.11, near), x, y + 0.27, z - 0.12, -0.24));
    if (near || front) {
      addPiece(pieces, 'seat', at(box(w * 0.52, 0.17, 0.09, false), x, y + 0.66, z - 0.2, -0.18));
    }
  }

  // The dashboard: a section drawn front to back, run across the cabin.
  const dashZ = cabin.cowlZ - 0.08;
  const halfIn = shape.glassFootAt(dashZ) - 0.02;
  const beltY = shape.topAt(dashZ, halfIn);
  const section = new Shape([
    new Vector2(0.06, beltY - 0.22),
    new Vector2(0.06, beltY + 0.02),
    new Vector2(-0.18, beltY + 0.07),
    new Vector2(-0.34, beltY + 0.05),
    new Vector2(-0.42, beltY - 0.04),
    new Vector2(-0.4, beltY - 0.3),
  ]);
  const dash = new ExtrudeGeometry(section, {
    depth: halfIn * 2,
    bevelEnabled: near,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  // The drawing is (z, y) extruded along +Z: turn it so the run is across X.
  dash.applyMatrix4(new Matrix4().makeRotationY(-Math.PI / 2));
  dash.translate(halfIn, 0, dashZ);
  addPiece(pieces, 'dash', dash);

  const driver = anchors.seats.find((s) => s.role === 'driver');
  if (driver === undefined) return;
  const [dx, dy, dz] = driver.hip;

  // The steering wheel, raked towards the driver.
  const wheelZ = dz + 0.5;
  const wheelY = dy + 0.4;
  const rake = -1.1;
  const rim = new TorusGeometry(0.18, near ? 0.017 : 0.022, near ? 6 : 4, near ? 20 : 10);
  addPiece(pieces, 'dash', at(rim, dx, wheelY, wheelZ, rake));
  const hub = new CylinderGeometry(0.06, 0.06, 0.05, near ? 12 : 6);
  hub.rotateX(Math.PI / 2);
  addPiece(pieces, 'dash', at(hub, dx, wheelY, wheelZ, rake));
  if (near) {
    for (const a of [0, Math.PI, -Math.PI / 2]) {
      const spoke = new BoxGeometry(0.13, 0.03, 0.02);
      spoke.translate(0.09, 0, 0);
      spoke.rotateZ(a);
      addPiece(pieces, 'dash', at(spoke, dx, wheelY, wheelZ, rake));
    }
    const column = new CylinderGeometry(0.035, 0.045, 0.32, 8);
    column.rotateX(Math.PI / 2 + 1.1);
    addPiece(pieces, 'dash', at(column, dx, wheelY + 0.06, wheelZ + 0.15));
  }

  // The cluster behind the wheel and the centre screen.
  const cluster = new PlaneGeometry(0.3, 0.1);
  addPiece(pieces, 'screen', at(cluster, dx, beltY + 0.06, dashZ - 0.34, -0.35));
  const centre = new PlaneGeometry(0.28, 0.16);
  addPiece(pieces, 'screen', at(centre, 0, beltY + 0.02, dashZ - 0.41, -0.15));
  if (near) {
    const inlay = new BoxGeometry(halfIn * 1.8, 0.012, 0.01);
    addPiece(pieces, 'accent', at(inlay, 0, beltY - 0.06, dashZ - 0.42));
    // The console between the front seats.
    const console = box(0.22, 0.26, 0.8, true);
    addPiece(pieces, 'dash', at(console, 0, cabin.floorY + 0.22, dz + 0.12));
    // The rear parcel shelf, under the rear screen.
    const shelfZ = cabin.tailZ + 0.18;
    const shelfHalf = shape.glassFootAt(shelfZ) - 0.02;
    const shelf = new BoxGeometry(shelfHalf * 2, 0.02, 0.3);
    addPiece(pieces, 'cabin', at(shelf, 0, shape.topAt(shelfZ, 0) + 0.01, shelfZ));
  }
}
