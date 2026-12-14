/**
 * Dress any model that meets the vehicle contract as one of our makers.
 *
 * Lane 30 sources and imports the collection; Lane 19 owns how a Halcyra,
 * a Pebble or an Everyway looks (the makers are Lane 11's brand bible). `dressVehicle` is the seam between them.
 * It reads the contract's names (`docs/design/VEHICLE-CONTRACT.md` §8) and
 * changes nothing else:
 *
 * - **Materials named by surface** (`paint`, `glass`, `trim`, `chrome`,
 *   `rim`, `caliper`, `seat`, `dash`, `plate`, the lamp names…) are swapped
 *   for the maker's: its paint and lacquer, its rim finish, its cabin and
 *   upholstery, its plate. A mesh whose material has no name is matched by
 *   the mesh's own name. Anything else is left as the model made it.
 * - **Anchor empties** get the maker's parts as thin decals: `badge-front`
 *   and `badge-rear` (the mark), `lamp-head-left|right` and
 *   `lamp-tail-left|right` (the light signature), `plate-front` and
 *   `plate-rear`. An empty's +Z points out of the skin, its +X is the
 *   viewer's right, and its scale x and y are the part's width and height
 *   in metres (a plate takes the maker's plate size).
 *
 * The result can be lit with `setVehicleLamps`, like a procedural car.
 */

import {
  Group,
  type Material,
  Mesh,
  type Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import {
  type MakerLook,
  makerLook,
  type MakerPaint,
  PLATE_STYLES,
  vehicleMakerById,
} from '@roomate/content';
import type { LampTarget } from '../lights.ts';
import { type Detail, type Slot, vehicleMaterials } from '../materials.ts';
import { fleetNumber } from '../textures.ts';
import { badgeGeometry, badgeSlot, inlayColour } from './badge.ts';
import { lampDrawing, type LampPart } from './signatures.ts';

export interface DressOptions {
  readonly detail: Detail;
  /** One of the maker's paints; the first if left out. */
  readonly paint?: MakerPaint;
  /** The fleet number on the plates; made from the root's name if left out. */
  readonly plate?: string;
}

export interface DressedVehicle extends LampTarget {
  /** The maker's look, keyed by its brand-bible id. */
  readonly look: MakerLook;
  /** The decal groups added under the anchor empties. */
  readonly added: readonly Object3D[];
}

const SLOTS = new Set<string>([
  'paint',
  'glass',
  'trim',
  'chrome',
  'pillar',
  'under',
  'cabin',
  'headliner',
  'seam',
  'rubber',
  'rim',
  'rimDark',
  'disc',
  'caliper',
  'housing',
  'head',
  'drl',
  'tail',
  'brake',
  'indicatorLeft',
  'indicatorRight',
  'reverse',
  'lens',
  'plate',
  'grilleBack',
  'grilleLattice',
  'intakeMesh',
  'mirror',
  'seat',
  'dash',
  'accent',
  'screen',
  'badgeLit',
  'badgeInlay',
  'sign',
]);

const isSlot = (name: string): name is Slot => SLOTS.has(name);

/** A model's single `indicator` material is split by which side of the car the mesh is on. */
function slotFor(name: string, mesh: Mesh): Slot | null {
  if (isSlot(name)) return name;
  if (name === 'indicator') {
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    const x = box === null ? 0 : (box.min.x + box.max.x) / 2 + mesh.position.x;
    return x >= 0 ? 'indicatorLeft' : 'indicatorRight';
  }
  return null;
}

/** Undo an empty's scale, so decals are drawn in metres under it. */
function unscaled(empty: Object3D): Group {
  const group = new Group();
  const s = empty.scale;
  group.scale.set(1 / (s.x || 1), 1 / (s.y || 1), 1 / (s.z || 1));
  group.name = `${empty.name}-dress`;
  return group;
}

function lampDecals(
  empty: Object3D,
  maker: MakerLook,
  end: 'head' | 'tail',
  side: 'left' | 'right',
  detail: Detail,
  materials: LampTarget['materials'],
): Group {
  const w = Math.abs(empty.scale.x);
  const h = Math.abs(empty.scale.y);
  // The drawing's outer edge points to the car's side: from in front the
  // left lamp's outer edge is the viewer's right; from behind, the left.
  const mirror = (end === 'head') !== (side === 'left');
  let parts: LampPart[] = lampDrawing(maker.lights, end, w, h);
  if (detail === 'far') parts = parts.slice(0, 1).map((p) => ({ ...p, slot: end }));
  const group = unscaled(empty);
  const place = (p: Vector2): Vector2 =>
    new Vector2((mirror ? -1 : 1) * (p.x - w / 2), p.y - h / 2);
  for (const part of parts) {
    const shape = new Shape(part.contour.map(place));
    for (const hole of part.holes ?? []) shape.holes.push(new Shape(hole.map(place)));
    const geometry = new ShapeGeometry(shape);
    geometry.translate(0, 0, part.lift);
    const slot: Slot =
      part.slot === 'indicator'
        ? side === 'left'
          ? 'indicatorLeft'
          : 'indicatorRight'
        : part.slot;
    const mesh = new Mesh(geometry, materials[slot]);
    mesh.name = slot;
    group.add(mesh);
  }
  return group;
}

export function dressVehicle(
  root: Object3D,
  makerId: string,
  options: DressOptions,
): DressedVehicle {
  const maker = makerLook(makerId);
  const bible = vehicleMakerById(makerId);
  if (bible === undefined) throw new Error(`No vehicle maker "${makerId}"`);
  const paint = options.paint ?? maker.paints[0];
  if (paint === undefined) throw new Error(`${maker.id} has no paints`);
  const materials = vehicleMaterials(
    maker,
    paint,
    options.detail,
    options.plate ?? fleetNumber(root.name || maker.id),
    inlayColour(bible),
  );

  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const mesh = o as Mesh;
    const swap = (m: Material): Material => {
      const slot = slotFor(m.name || mesh.name, mesh);
      return slot === null ? m : materials[slot];
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });

  const empties: Object3D[] = [];
  root.traverse((o) => {
    if (/^(badge|lamp|plate)-/.test(o.name)) empties.push(o);
  });
  const added: Object3D[] = [];
  for (const empty of empties) {
    let dress: Group | null = null;
    const lamp = /^lamp-(head|tail)-(left|right)$/.exec(empty.name);
    if (lamp !== null) {
      const end = lamp[1] === 'head' ? 'head' : 'tail';
      const side = lamp[2] === 'left' ? 'left' : 'right';
      dress = lampDecals(empty, maker, end, side, options.detail, materials);
    } else if (empty.name === 'badge-front' || empty.name === 'badge-rear') {
      if (options.detail === 'far') continue;
      const front = empty.name === 'badge-front';
      dress = unscaled(empty);
      const finish = front ? maker.badge.front : maker.badge.rear;
      const size = Math.abs(empty.scale.x) || (front ? maker.badge.frontM : maker.badge.rearM);
      const badge = badgeGeometry(bible.badge, size, options.detail === 'near');
      const metal = new Mesh(badge.base, materials[badgeSlot(finish)]);
      metal.position.z = 0.002;
      dress.add(metal);
      if (badge.inlay !== null) {
        const enamel = new Mesh(badge.inlay, materials.badgeInlay);
        enamel.position.z = 0.002;
        dress.add(enamel);
      }
    } else if (empty.name === 'plate-front' || empty.name === 'plate-rear') {
      const style = PLATE_STYLES[maker.plate];
      dress = unscaled(empty);
      const mesh = new Mesh(new PlaneGeometry(style.widthM, style.heightM), materials.plate);
      mesh.position.z = 0.002;
      mesh.name = 'plate';
      dress.add(mesh);
    }
    if (dress !== null) {
      empty.add(dress);
      added.push(dress);
    }
  }
  return { look: maker, materials, detail: options.detail, added };
}
