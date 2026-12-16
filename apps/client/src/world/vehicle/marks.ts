/**
 * Every road vehicle's marks: its number plates front and rear, its
 * maker's badge on the tail, and a van's or a bus's livery on both flanks
 * (16 December 2026, the founder's order: every vehicle a believable
 * vehicle of this world, with a plate and a maker).
 *
 * One painted atlas and one instanced quad: five instances a fleet slot
 * (front plate, rear plate, badge, left and right flank), each pointing at
 * its own cell of the atlas through a per-instance attribute. A street of a
 * hundred cars is one draw.
 *
 * Where the marks go is measured from the geometry the fleet draws for
 * that vehicle: the plate on the bumper's face at bumper height, the badge
 * on the tail at the lamps, the livery on the flank. Measured once per
 * kind and source, and kept.
 */

import {
  type BufferGeometry,
  CanvasTexture,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from 'three';
import {
  BADGE_MAKERS,
  FLEET_LIVERIES,
  PLATE_COUNT,
  PLATE_LOOK,
  markSet,
  plateText,
  vehicleKind,
  vehicleMarks,
  vehicleShape,
  type FleetLivery,
  type VehicleKindId,
  type VehicleMaker,
} from '@roomate/content';
import { drawMark } from '../nightlife/kit/signs.ts';

/** The atlas: plates in the top half, badges under them, then the liveries. */
const ATLAS = 1024;
const PLATE_CELL = [128, 32] as const;
const PLATE_COLS = 8;
const BADGE_TOP = 512;
const BADGE_CELL = [256, 64] as const;
const LIVERY_TOP = 640;
/** Badges four to a row. */
const BADGE_COLS = 4;
const LIVERY_CELL = [512, 128] as const;

/** Marks per fleet slot. */
export const MARKS_PER_SLOT = 5;

interface Cell {
  readonly u: number;
  readonly v: number;
  readonly w: number;
  readonly h: number;
}

/** A cell in pixels to texture coordinates (v up; the canvas is flipped). */
function cell(x: number, y: number, w: number, h: number): Cell {
  return { u: x / ATLAS, v: 1 - (y + h) / ATLAS, w: w / ATLAS, h: h / ATLAS };
}

function plateCell(index: number): Cell {
  const col = index % PLATE_COLS;
  const row = Math.floor(index / PLATE_COLS);
  return cell(col * PLATE_CELL[0], row * PLATE_CELL[1], PLATE_CELL[0], PLATE_CELL[1]);
}

function badgeOrigin(i: number): readonly [number, number] {
  return [(i % BADGE_COLS) * BADGE_CELL[0], BADGE_TOP + Math.floor(i / BADGE_COLS) * BADGE_CELL[1]];
}

function badgeCell(maker: number): Cell {
  const [x, y] = badgeOrigin(maker);
  return cell(x, y, BADGE_CELL[0], BADGE_CELL[1]);
}

function liveryCell(index: number): Cell {
  const col = index % 2;
  const row = Math.floor(index / 2);
  return cell(
    col * LIVERY_CELL[0],
    LIVERY_TOP + row * LIVERY_CELL[1],
    LIVERY_CELL[0],
    LIVERY_CELL[1],
  );
}

const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

function paintPlate(g: CanvasRenderingContext2D, index: number): void {
  const [w, h] = PLATE_CELL;
  const x = (index % PLATE_COLS) * w;
  const y = Math.floor(index / PLATE_COLS) * h;
  g.fillStyle = PLATE_LOOK.ground;
  g.fillRect(x, y, w, h);
  g.strokeStyle = PLATE_LOOK.border;
  g.lineWidth = 2;
  g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle = PLATE_LOOK.ink;
  g.font = `700 21px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(plateText(index), x + w / 2, y + h / 2 + 1, w - 12);
}

function paintBadge(g: CanvasRenderingContext2D, maker: VehicleMaker, i: number): void {
  const [x, y] = badgeOrigin(i);
  const [w, h] = BADGE_CELL;
  g.clearRect(x, y, w, h);
  /* The maker's own mark on a chrome disc, then its name in chrome letters with a dark edge, so it reads on any paint. */
  g.fillStyle = '#d9dde1';
  g.beginPath();
  g.arc(x + 32, y + h / 2, 28, 0, Math.PI * 2);
  g.fill();
  drawMark(g, maker.badge, maker.palette, x + 8, y + h / 2 - 24, 48);
  g.font = `800 30px ${SANS}`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.lineWidth = 4;
  g.strokeStyle = '#2a2d31';
  const name = maker.name.toUpperCase();
  g.strokeText(name, x + 68, y + h / 2 + 1, w - 74);
  g.fillStyle = '#e9ecef';
  g.fillText(name, x + 68, y + h / 2 + 1, w - 74);
}

/** A livery's little picture, in the accent, inside a square `s` wide at (x, y). */
function livePicture(
  g: CanvasRenderingContext2D,
  l: FleetLivery,
  x: number,
  y: number,
  s: number,
): void {
  g.fillStyle = l.accent;
  g.strokeStyle = l.ink;
  g.lineWidth = 4;
  g.beginPath();
  switch (l.picture) {
    case 'box':
      g.rect(x + s * 0.12, y + s * 0.25, s * 0.76, s * 0.6);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(x + s * 0.12, y + s * 0.45);
      g.lineTo(x + s * 0.88, y + s * 0.45);
      g.stroke();
      break;
    case 'loaf':
      g.ellipse(x + s / 2, y + s * 0.6, s * 0.42, s * 0.28, 0, Math.PI, 0);
      g.lineTo(x + s * 0.92, y + s * 0.82);
      g.lineTo(x + s * 0.08, y + s * 0.82);
      g.closePath();
      g.fill();
      g.stroke();
      break;
    case 'drop':
      g.moveTo(x + s / 2, y + s * 0.1);
      g.bezierCurveTo(
        x + s * 0.95,
        y + s * 0.6,
        x + s * 0.8,
        y + s * 0.92,
        x + s / 2,
        y + s * 0.92,
      );
      g.bezierCurveTo(x + s * 0.2, y + s * 0.92, x + s * 0.05, y + s * 0.6, x + s / 2, y + s * 0.1);
      g.fill();
      g.stroke();
      break;
    case 'leaf':
      g.ellipse(x + s / 2, y + s / 2, s * 0.42, s * 0.22, -0.7, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      break;
    case 'loop':
      g.lineWidth = s * 0.14;
      g.strokeStyle = l.accent;
      g.arc(x + s / 2, y + s / 2, s * 0.34, 0, Math.PI * 2);
      g.stroke();
      break;
  }
}

function paintLivery(g: CanvasRenderingContext2D, index: number): void {
  const l = FLEET_LIVERIES[index];
  if (l === undefined) return;
  const [w, h] = LIVERY_CELL;
  const x = (index % 2) * w;
  const y = LIVERY_TOP + Math.floor(index / 2) * h;
  g.fillStyle = l.ground;
  g.fillRect(x, y, w, h);
  g.fillStyle = l.accent;
  g.fillRect(x, y + h - 14, w, 8);
  livePicture(g, l, x + 18, y + 16, 84);
  g.fillStyle = l.ink;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = `800 44px ${SANS}`;
  g.fillText(l.name, x + 118, y + 48, w - 132);
  g.font = `600 22px ${SANS}`;
  g.fillText(l.line, x + 120, y + 90, w - 132);
}

let atlas: Texture | null = null;

/** The marks atlas, painted on first use and shared. */
export function marksAtlas(): Texture | null {
  if (atlas !== null) return atlas;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = ATLAS;
  c.height = ATLAS;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = PLATE_LOOK.ground;
  g.fillRect(0, 0, ATLAS, BADGE_TOP);
  for (let i = 0; i < PLATE_COUNT; i += 1) paintPlate(g, i);
  BADGE_MAKERS.forEach((maker, i) => paintBadge(g, maker, i));
  FLEET_LIVERIES.forEach((_, i) => paintLivery(g, i));
  const made = new CanvasTexture(c);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
  atlas = made;
  return made;
}

/** Where one kind's marks go, in the vehicle's frame. */
export interface MarkPlaces {
  readonly plateY: number;
  readonly front: number | null;
  readonly rear: number;
  readonly badgeY: number;
  readonly badgeZ: number;
  /** The flank: its middle height, its distance out, its middle along. */
  readonly flank: {
    readonly y: number;
    readonly x: number;
    readonly z: number;
    readonly length: number;
    readonly height: number;
  };
}

/**
 * The furthest a body reaches along +z (or -z) near the centre line, at a
 * height: the bumper's face, where a plate is screwed on.
 */
function reach(geometries: readonly BufferGeometry[], y: number, sign: 1 | -1): number | null {
  let best: number | null = null;
  for (const geometry of geometries) {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      if (Math.abs(p.getX(i)) > 0.35 || Math.abs(p.getY(i) - y) > 0.07) continue;
      const z = p.getZ(i) * sign;
      if (best === null || z > best) best = z;
    }
  }
  return best === null ? null : best * sign;
}

/** How far out the flank reaches at a height, near the middle of the body. */
function flankOut(
  geometries: readonly BufferGeometry[],
  y: number,
  zMid: number,
  span: number,
): number | null {
  let best: number | null = null;
  for (const geometry of geometries) {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      if (Math.abs(p.getY(i) - y) > 0.08 || Math.abs(p.getZ(i) - zMid) > span / 2) continue;
      const x = p.getX(i);
      if (best === null || x > best) best = x;
    }
  }
  return best;
}

export function measureMarks(
  kindId: VehicleKindId,
  geometries: readonly BufferGeometry[],
): MarkPlaces {
  const kind = vehicleKind(kindId);
  const shape = vehicleShape(kindId);
  const set = markSet(kindId);
  const two = set === 'two-wheel';
  const plateY = two ? kind.wheelRadius + 0.32 : Math.max(0.36, kind.wheelRadius * 1.25);
  const half = kind.length / 2;
  const front = two ? null : (reach(geometries, plateY, 1) ?? half);
  const rear = reach(geometries, plateY, -1) ?? -half;
  const tails = shape.lights.filter((l) => l.facing === 'rear');
  const tailY =
    tails.length > 0 ? tails.reduce((s, l) => s + l.at.y, 0) / tails.length : plateY + 0.25;
  const badgeY = Math.max(plateY + 0.14, tailY);
  const badgeZ = reach(geometries, badgeY, -1) ?? rear;
  /* A bus's panel sits under its windows; a box van's fills the box, which is behind the cab. */
  const box = kindId === 'delivery';
  const flankY = shape.dimensions.height * (set === 'bus' ? 0.2 : box ? 0.6 : 0.52);
  const flankZ = -kind.length * (set === 'bus' ? 0.12 : box ? 0.16 : 0.08);
  const flankLen =
    set === 'bus'
      ? Math.min(2.4, kind.length * 0.4)
      : Math.min(box ? 3.2 : 2.2, kind.length * (box ? 0.52 : 0.42));
  const out = flankOut(geometries, flankY, flankZ, flankLen * 0.8) ?? kind.width / 2;
  return {
    plateY,
    front,
    rear,
    badgeY,
    badgeZ,
    flank: { y: flankY, x: out, z: flankZ, length: flankLen, height: flankLen / 4 },
  };
}

/** The quad's shader reads its atlas cell from a per-instance attribute. */
function marksMaterial(map: Texture | null): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0.05,
    alphaTest: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 atlasCell;')
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = atlasCell.xy + uv * atlasCell.zw;\n#endif',
      );
  };
  return material;
}

const local = new Matrix4();
const world = new Matrix4();
const at = new Vector3();
const spin = new Quaternion();
const size = new Vector3();
const UP = new Vector3(0, 1, 0);
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export class VehicleMarks {
  readonly mesh: InstancedMesh;
  private readonly cells: InstancedBufferAttribute;
  private readonly places = new Map<string, MarkPlaces>();

  constructor(capacity: number) {
    const quad = new PlaneGeometry(1, 1);
    this.cells = new InstancedBufferAttribute(new Float32Array(capacity * MARKS_PER_SLOT * 4), 4);
    quad.setAttribute('atlasCell', this.cells);
    this.mesh = new InstancedMesh(quad, marksMaterial(marksAtlas()), capacity * MARKS_PER_SLOT);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    for (let i = 0; i < capacity * MARKS_PER_SLOT; i += 1) this.mesh.setMatrixAt(i, HIDDEN);
    this.mesh.instanceColor = null;
    this.mesh.renderOrder = 0;
  }

  /** The marks' places for a kind drawn from `geometries`, measured once per `source`. */
  placesFor(
    kindId: VehicleKindId,
    source: string,
    geometries: () => readonly BufferGeometry[],
  ): MarkPlaces {
    const key = `${kindId}:${source}`;
    let found = this.places.get(key);
    if (found === undefined) {
      found = measureMarks(kindId, geometries());
      this.places.set(key, found);
    }
    return found;
  }

  hide(slot: number): void {
    for (let k = 0; k < MARKS_PER_SLOT; k += 1)
      this.mesh.setMatrixAt(slot * MARKS_PER_SLOT + k, HIDDEN);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private put(
    i: number,
    vehicle: Matrix4,
    x: number,
    y: number,
    z: number,
    turn: number,
    w: number,
    h: number,
    c: Cell,
  ): void {
    spin.setFromAxisAngle(UP, turn);
    local.compose(at.set(x, y, z), spin, size.set(w, h, 1));
    world.multiplyMatrices(vehicle, local);
    this.mesh.setMatrixAt(i, world);
    this.cells.setXYZW(i, c.u, c.v, c.w, c.h);
  }

  /** Write one vehicle's marks into its slot. `seed` keeps its plate and maker its own. */
  write(
    slot: number,
    kindId: VehicleKindId,
    seed: number,
    matrix: Matrix4,
    places: MarkPlaces,
    near: boolean,
  ): void {
    const set = markSet(kindId);
    const base = slot * MARKS_PER_SLOT;
    if (set === 'none') {
      this.hide(slot);
      return;
    }
    const marks = vehicleMarks(kindId, seed);
    const plate = plateCell(marks.plate);
    const [pw, ph] = set === 'two-wheel' ? PLATE_LOOK.smallSize : PLATE_LOOK.size;
    if (places.front === null) this.mesh.setMatrixAt(base, HIDDEN);
    else this.put(base, matrix, 0, places.plateY, places.front + 0.012, 0, pw, ph, plate);
    this.put(base + 1, matrix, 0, places.plateY, places.rear - 0.012, Math.PI, pw, ph, plate);
    if (set !== 'two-wheel' && near) {
      this.put(
        base + 2,
        matrix,
        0,
        places.badgeY,
        places.badgeZ - 0.01,
        Math.PI,
        0.32,
        0.08,
        badgeCell(marks.maker),
      );
    } else {
      this.mesh.setMatrixAt(base + 2, HIDDEN);
    }
    if (marks.livery !== null) {
      const f = places.flank;
      const c = liveryCell(marks.livery);
      this.put(base + 3, matrix, f.x + 0.012, f.y, f.z, Math.PI / 2, f.length, f.height, c);
      this.put(base + 4, matrix, -f.x - 0.012, f.y, f.z, -Math.PI / 2, f.length, f.height, c);
    } else {
      this.mesh.setMatrixAt(base + 3, HIDDEN);
      this.mesh.setMatrixAt(base + 4, HIDDEN);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.cells.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    const material = this.mesh.material;
    if (!Array.isArray(material)) material.dispose();
  }
}
