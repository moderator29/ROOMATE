/**
 * Build a designed vehicle: one call, one `Group`, at a level of detail.
 *
 * Every part is first gathered by surface, then merged so a car is one draw
 * per surface plus its wheels. The finished group carries its anchors and
 * a small handle for its lights and wheels, so traffic, the showroom and
 * the player's own car all drive the same object.
 */

import {
  BoxGeometry,
  ExtrudeGeometry,
  Shape,
  Vector2,
  type BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  makerLook,
  vehicleMakerById,
  type MakerPaint,
  vehicleAnchors,
  type VehicleAnchors,
  type VehicleDesign,
} from '@roomate/content';
import { bodyShape, buildBody, buildGlasshouse } from './body.ts';
import { buildFaces } from './face.ts';
import { inlayColour } from './identity/badge.ts';
import { buildInterior } from './interior.ts';
import { buildLamps } from './lamps.ts';
import { addPiece, type Pieces } from './loft.ts';
import { type Detail, type Slot, vehicleMaterials, type VehicleMaterials } from './materials.ts';
import { Surface } from './surface.ts';
import { fleetNumber } from './textures.ts';
import { buildTrim } from './trim.ts';
import { buildWheel, type WheelRig } from './wheel.ts';

export interface BuiltVehicle {
  readonly group: Group;
  readonly design: VehicleDesign;
  readonly detail: Detail;
  readonly anchors: VehicleAnchors;
  readonly materials: VehicleMaterials;
  /** In anchor order: front-left, front-right, rear-left, rear-right. */
  readonly wheels: readonly WheelRig[];
  /** Triangles in the whole car, wheels included. */
  readonly triangles: number;
  /** Separate meshes, which is the car's draw calls before instancing. */
  readonly meshes: number;
}

export interface BuildOptions {
  readonly detail: Detail;
  /** One of the maker's paints; the first if left out. */
  readonly paint?: MakerPaint;
}

/** Surfaces that throw no shadow: glass, lamps' faces, the shadow itself. */
const NO_SHADOW = new Set<Slot>(['glass', 'lens', 'shadow', 'seam', 'headliner']);

function triangleCount(geometry: BufferGeometry): number {
  const index = geometry.getIndex();
  return (index === null ? geometry.getAttribute('position').count : index.count) / 3;
}

/** Merge one surface's parts, keeping only position, normal and uv, which every part then has. */
function mergeSlot(parts: readonly BufferGeometry[]): BufferGeometry | null {
  const prepared = parts.map((part) => {
    const g = part.index === null ? part : part.toNonIndexed();
    if (!g.hasAttribute('normal')) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    if (!g.hasAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    return g;
  });
  return prepared.length === 0 ? null : mergeGeometries(prepared, false);
}

export function buildVehicle(design: VehicleDesign, options: BuildOptions): BuiltVehicle {
  const { detail } = options;
  const maker = makerLook(design.maker);
  const bible = vehicleMakerById(design.maker);
  if (bible === undefined) throw new Error(`No vehicle maker "${design.maker}"`);
  const paint = options.paint ?? maker.paints[0];
  if (paint === undefined) throw new Error(`${maker.id} has no paints`);
  const materials = vehicleMaterials(
    maker,
    paint,
    detail,
    fleetNumber(design.id),
    inlayColour(bible),
  );
  const shape = bodyShape(design, detail);
  const pieces: Pieces = new Map();

  buildBody(pieces, shape, detail);
  const skin = [...(pieces.get('paint') ?? []), ...(pieces.get('under') ?? [])];
  const surface = new Surface(skin, design.dims.lengthM / 2);
  buildGlasshouse(pieces, shape, detail);
  buildLamps(pieces, surface, shape, maker.lights, detail);
  buildFaces(pieces, surface, shape, maker, bible.badge, detail);
  buildTrim(pieces, surface, shape, detail);
  buildInterior(pieces, shape, detail);
  if (design.roofSign === true) {
    // The taxi's lit roof sign, a hand's width above the roof.
    const { cabin } = design;
    const z = (cabin.screenTopZ + cabin.roofRearZ) / 2;
    // A tapered lantern on a dark foot, its sloping faces lit.
    const y = shape.roofAt(z);
    const foot = new BoxGeometry(0.5, 0.03, 0.22);
    foot.translate(0, y + 0.015, z);
    addPiece(pieces, 'trim', foot);
    const lantern = new ExtrudeGeometry(
      new Shape([
        new Vector2(-0.12, 0),
        new Vector2(0.12, 0),
        new Vector2(0.07, 0.14),
        new Vector2(-0.07, 0.14),
      ]),
      {
        depth: 0.58,
        bevelEnabled: detail === 'near',
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 1,
      },
    );
    // The section is drawn across the car (z, y) and run along x.
    lantern.rotateY(Math.PI / 2);
    lantern.translate(-0.29, y + 0.03, z);
    addPiece(pieces, 'sign', lantern);
  }

  const group = new Group();
  group.name = design.id;
  let triangles = 0;
  let meshes = 0;
  for (const [slot, parts] of pieces) {
    const geometry = mergeSlot(parts);
    for (const part of parts) part.dispose();
    if (geometry === null) continue;
    const mesh = new Mesh(geometry, materials[slot]);
    mesh.name = slot;
    mesh.castShadow = detail !== 'far' && !NO_SHADOW.has(slot);
    mesh.receiveShadow = detail === 'near' && slot !== 'glass';
    if (slot === 'glass' || slot === 'lens') mesh.renderOrder = 1;
    group.add(mesh);
    triangles += triangleCount(geometry);
    meshes += 1;
  }

  // A soft shadow under the body, so the car never floats even with no sun.
  const shadow = new Mesh(
    new PlaneGeometry(design.dims.widthM * 1.25, design.dims.lengthM * 1.12),
    materials.shadow,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  shadow.name = 'contact-shadow';
  shadow.renderOrder = -1;
  group.add(shadow);
  triangles += 2;
  meshes += 1;

  const anchors = vehicleAnchors(design);
  const wheels = anchors.wheels.map((anchor) => {
    const facing = anchor.at[0] > 0 ? 1 : -1;
    const rig = buildWheel(design.dims, maker.wheel, materials, detail, facing);
    rig.root.position.set(...anchor.at);
    rig.root.name = `wheel-${anchor.id}`;
    group.add(rig.root);
    rig.root.traverse((o) => {
      if (o instanceof Mesh) {
        triangles += triangleCount(o.geometry as BufferGeometry);
        meshes += 1;
      }
    });
    return rig;
  });

  group.userData['anchors'] = anchors;
  return { group, design, detail, anchors, materials, wheels, triangles, meshes };
}
