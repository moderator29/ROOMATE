/**
 * The small things that make a body a car: shut lines, the cowl, mirrors,
 * door handles, arch lips and the fuel flap.
 *
 * A shut line is a dark hairline tube laid on the skin wherever a panel
 * opens: round each door, along the bonnet and the boot lid. At street
 * distance it is the single detail that turns a smooth shape into pressed
 * panels, so it is kept down to the middle level of detail.
 */

import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Matrix4,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { vehicleAnchors } from '@roomate/content';
import type { BodyShape } from './body.ts';
import { addPiece, type Pieces } from './loft.ts';
import type { Detail, Slot } from './materials.ts';
import { projectPatch, rect } from './patches.ts';
import type { Surface } from './surface.ts';

const SEAM_RADIUS_M = 0.0035;

function line(
  pieces: Pieces,
  points: readonly Vector3[],
  slot: Slot,
  radius: number,
  detail: Detail,
): void {
  if (points.length < 2) return;
  const curve = new CatmullRomCurve3([...points], false, 'centripetal');
  const tube = new TubeGeometry(
    curve,
    Math.max(2, points.length - (detail === 'near' ? 0 : 2)),
    radius,
    3,
    false,
  );
  addPiece(pieces, slot, tube);
}

/** The skin at (side, y, z), shot from the side. */
function side(
  surface: Surface,
  s: 1 | -1,
  y: number,
  z: number,
): { at: Vector3; normal: Vector3 } | null {
  const hit = surface.cast(new Vector3(s * 3, y, z), new Vector3(-s, 0, 0));
  return hit === null ? null : { at: hit.point, normal: hit.normal };
}

/** The skin at (x, z), shot from above. */
function top(surface: Surface, x: number, z: number): Vector3 | null {
  return surface.cast(new Vector3(x, 4, z), new Vector3(0, -1, 0))?.point ?? null;
}

/** The skin at (x, y), shot from behind. */
function back(surface: Surface, x: number, y: number, nose: number): Vector3 | null {
  return surface.cast(new Vector3(x, y, -nose - 1), new Vector3(0, 0, 1), 'rear')?.point ?? null;
}

function seamUp(
  surface: Surface,
  shape: BodyShape,
  s: 1 | -1,
  z: number,
  steps: number,
): Vector3[] {
  const bottom = shape.floorAt(z) + 0.035;
  const topY = shape.topAt(z, shape.glassFootAt(z)) - 0.01;
  const out: Vector3[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const y = bottom + ((topY - bottom) * k) / steps;
    const hit = side(surface, s, y, z);
    if (hit !== null) out.push(hit.at.addScaledVector(hit.normal, 0.001));
  }
  return out;
}

export function buildTrim(
  pieces: Pieces,
  surface: Surface,
  shape: BodyShape,
  detail: Detail,
): void {
  const design = shape.design;
  const { dims, cabin, doors } = design;
  const nose = dims.lengthM / 2;
  const sides = [1, -1] as const;
  const steps = detail === 'near' ? 7 : 3;

  if (detail !== 'far') {
    for (const s of sides) {
      for (const z of doors.seams)
        line(pieces, seamUp(surface, shape, s, z, steps), 'seam', SEAM_RADIUS_M, detail);
      if (detail !== 'near') continue;
      // The bonnet: along each wing, from the scuttle to the lamp.
      const bonnet: Vector3[] = [];
      const boot: Vector3[] = [];
      for (let k = 0; k <= steps; k += 1) {
        const zf = cabin.cowlZ - 0.04 + ((nose - 0.16 - (cabin.cowlZ - 0.04)) * k) / steps;
        const pf = top(surface, s * shape.plan.at(zf) * 0.8, zf);
        if (pf !== null) bonnet.push(pf.setY(pf.y + 0.001));
        const zr = cabin.tailZ - 0.03 - ((cabin.tailZ - 0.03 - (-nose + 0.1)) * k) / steps;
        const pr = top(surface, s * shape.plan.at(zr) * 0.8, zr);
        if (pr !== null) boot.push(pr.setY(pr.y + 0.001));
      }
      line(pieces, bonnet, 'seam', SEAM_RADIUS_M, detail);
      line(pieces, boot, 'seam', SEAM_RADIUS_M, detail);
    }
    // The boot lid's front edge, under the rear screen, and its foot at the back.
    const across = (z: number): Vector3[] => {
      const out: Vector3[] = [];
      const half = shape.plan.at(z) * 0.8;
      for (let k = 0; k <= steps; k += 1) {
        const p = top(surface, -half + (2 * half * k) / steps, z);
        if (p !== null) out.push(p.setY(p.y + 0.001));
      }
      return out;
    };
    if (detail === 'near') line(pieces, across(cabin.tailZ - 0.03), 'seam', SEAM_RADIUS_M, detail);
    const tail = design.lamps.tail;
    const footY = tail.y - tail.heightM / 2 - 0.035;
    const foot: Vector3[] = [];
    const halfFoot = tail.x - 0.02;
    for (let k = 0; k <= steps; k += 1) {
      const p = back(surface, -halfFoot + (2 * halfFoot * k) / steps, footY, nose);
      if (p !== null) foot.push(p.setZ(p.z - 0.001));
    }
    if (detail === 'near') line(pieces, foot, 'seam', SEAM_RADIUS_M, detail);

    // The scuttle: a dark strip across the foot of the windscreen.
    const foot0 = shape.glassFootAt(cabin.cowlZ);
    const scuttle = projectPatch(
      surface,
      {
        origin: new Vector3(0, 4, 0),
        u: new Vector3(1, 0, 0),
        v: new Vector3(0, 0, 1),
        dir: new Vector3(0, -1, 0),
        end: null,
      },
      { contour: rect(-foot0, cabin.cowlZ - 0.06, foot0, cabin.cowlZ + 0.005) },
      { lift: 0.003, maxEdge: detail === 'near' ? 0.12 : 0.25, uv: 1 },
    );
    if (scuttle !== null) addPiece(pieces, 'trim', scuttle);
  }

  // Mirrors are a few pixels far away; the far level leaves them off.
  if (detail !== 'far') buildMirrors(pieces, surface, shape, detail);
  if (detail === 'near') buildHandles(pieces, surface, shape, detail);
  if (design.body.archLip !== 'none' && detail !== 'far') buildArchLips(pieces, shape, detail);

  if (detail === 'near') {
    // The fuel flap, above the rear wheel on the right-hand side.
    const archTop = dims.wheelRadiusM * 2 + dims.archGapM;
    const z = shape.rearAxleZ - 0.02;
    const y = (archTop + shape.shoulder.at(z)) / 2 - 0.01;
    const ring: Vector3[] = [];
    for (let k = 0; k <= 14; k += 1) {
      const a = (Math.PI * 2 * k) / 14;
      const hit = side(surface, -1, y + Math.sin(a) * 0.055, z + Math.cos(a) * 0.055);
      if (hit !== null) ring.push(hit.at.addScaledVector(hit.normal, 0.001));
    }
    line(pieces, ring, 'seam', SEAM_RADIUS_M * 0.8, detail);
  }
}

function buildMirrors(pieces: Pieces, surface: Surface, shape: BodyShape, detail: Detail): void {
  const { cabin } = shape.design;
  const z = cabin.cowlZ - 0.16;
  const belt = shape.topAt(z, shape.glassFootAt(z));
  const segments = detail === 'near' ? 14 : 8;
  for (const s of [1, -1] as const) {
    const root = side(surface, s, belt - 0.03, z);
    if (root === null) continue;
    const centre = root.at.clone().add(new Vector3(s * 0.15, 0.08, -0.03));
    const housing = new SphereGeometry(1, segments, Math.max(4, segments / 2));
    housing.scale(0.115, 0.07, 0.06);
    housing.translate(centre.x, centre.y, centre.z);
    addPiece(pieces, 'paint', housing);
    const arm = new BoxGeometry(0.13, 0.03, 0.06);
    arm.translate(root.at.x + s * 0.07, root.at.y + 0.04, root.at.z - 0.02);
    addPiece(pieces, 'trim', arm);
    if (detail !== 'far') {
      const glass = new CircleGeometry(1, segments);
      glass.scale(0.1, 0.058, 1);
      glass.rotateY(Math.PI);
      glass.translate(centre.x, centre.y, centre.z - 0.058);
      addPiece(pieces, 'mirror', glass);
      const repeater = new BoxGeometry(0.08, 0.012, 0.012);
      repeater.translate(centre.x + s * 0.02, centre.y - 0.05, centre.z + 0.04);
      addPiece(pieces, s === 1 ? 'indicatorLeft' : 'indicatorRight', repeater);
    }
  }
}

function buildHandles(pieces: Pieces, surface: Surface, shape: BodyShape, detail: Detail): void {
  const slot: Slot = shape.design.cabin.windowTrim === 'chrome' ? 'chrome' : 'paint';
  for (const door of vehicleAnchors(shape.design).doors) {
    const s = door.side === 'left' ? 1 : -1;
    const hit = side(surface, s, door.handle[1], door.handle[2]);
    if (hit === null) continue;
    const handle = new BoxGeometry(0.014, 0.024, 0.16, 1, 1, detail === 'near' ? 2 : 1);
    const yaw = Math.atan2(hit.normal.z, hit.normal.x);
    handle.applyMatrix4(new Matrix4().makeRotationY(-yaw));
    const at = hit.at.clone().addScaledVector(hit.normal, 0.006);
    handle.translate(at.x, at.y, at.z);
    addPiece(pieces, slot, handle);
  }
}

function buildArchLips(pieces: Pieces, shape: BodyShape, detail: Detail): void {
  const { dims, body } = shape.design;
  const slot: Slot = body.archLip === 'black' ? 'trim' : 'paint';
  const r = shape.archRadiusM + 0.01;
  for (const axle of [dims.frontAxleZ, shape.rearAxleZ]) {
    for (const s of [1, -1] as const) {
      const points: Vector3[] = [];
      const steps = detail === 'near' ? 16 : 8;
      for (let k = 0; k <= steps; k += 1) {
        const a = Math.PI * (-0.02 + (1.04 * k) / steps);
        const z = axle + Math.cos(a) * r;
        points.push(
          new Vector3(s * shape.plan.at(z) * 0.985, dims.wheelRadiusM + Math.sin(a) * r, z),
        );
      }
      line(pieces, points, slot, body.archLip === 'black' ? 0.022 : 0.012, detail);
    }
  }
}
