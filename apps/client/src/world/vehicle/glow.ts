/**
 * The light every road vehicle throws on the tarmac at dusk and at night: a
 * warm fan ahead of its headlamps and a red wash behind its tail lamps,
 * brighter when it brakes (16 December 2026, the founder: lights that work).
 *
 * Two additive ground quads a fleet slot, in one instanced mesh, each
 * tinted by its lamp's level through the instance colour: a hundred cars
 * light the street in one draw, and in daylight the quads are black, which
 * adds nothing.
 */

import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from 'three';
import { VEHICLE_LOOK, vehicleKind, type VehicleKindId } from '@roomate/content';

/** Glow quads per fleet slot: the headlamp fan, then the tail wash. */
const GLOWS_PER_SLOT = 2;
const POOLS = VEHICLE_LOOK.pools;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const UP = new Vector3(0, 1, 0);
const local = new Matrix4();
const world = new Matrix4();
const at = new Vector3();
const size = new Vector3();
const spin = new Quaternion();
const tint = new Color();
const HEAD = new Color(POOLS.head);
const TAIL = new Color(POOLS.tail);

let pool: Texture | null = null;

/**
 * The light's footprint, drawn once: bright at the near edge (v 0), fading
 * to nothing at the far one and soft at the sides, so the fan reads as a
 * throw of light, not a shape.
 */
function poolTexture(): Texture | null {
  if (pool !== null) return pool;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  if (g === null) return null;
  const image = g.createImageData(64, 128);
  for (let y = 0; y < 128; y += 1) {
    /* y 0 is the far end on the canvas; the near end is at the bottom. */
    const along = 1 - y / 127;
    const spread = 0.35 + 0.65 * along;
    const fade = Math.pow(1 - along, 1.6) * Math.min(1, (1 - along) * 12);
    for (let x = 0; x < 64; x += 1) {
      const across = Math.abs(x / 63 - 0.5) * 2;
      const side = Math.max(0, 1 - Math.pow(across / spread, 2));
      const value = Math.round(255 * fade * side);
      const i = (y * 64 + x) * 4;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  const made = new CanvasTexture(c);
  made.colorSpace = SRGBColorSpace;
  pool = made;
  return made;
}

/**
 * The quad's near edge at z 0, reaching to z 1: placed at a bumper, it throws
 * forward. Turned half round, because the texture is bright at v 0 and a
 * plane laid flat has v 0 at its far edge: every car's brake light lay in
 * the road metres behind it, cut off sharp.
 */
export function glowQuad(): PlaneGeometry {
  return new PlaneGeometry(1, 1)
    .rotateX(-Math.PI / 2)
    .rotateY(Math.PI)
    .translate(0, 0, 0.5);
}

/** A lamp's level into how much road light it throws, 0 to 1. */
function throwOf(level: number): number {
  return Math.max(0, (level - POOLS.from) / (1 - POOLS.from));
}

export class VehicleGlow {
  readonly mesh: InstancedMesh;

  constructor(capacity: number) {
    const quad = glowQuad();
    const material = new MeshBasicMaterial({
      map: poolTexture(),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.mesh = new InstancedMesh(quad, material, capacity * GLOWS_PER_SLOT);
    this.mesh.name = 'vehicle-road-light';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    for (let i = 0; i < capacity * GLOWS_PER_SLOT; i += 1) {
      this.mesh.setMatrixAt(i, HIDDEN);
      this.mesh.setColorAt(i, tint.setRGB(0, 0, 0));
    }
  }

  hide(slot: number): void {
    for (let k = 0; k < GLOWS_PER_SLOT; k += 1)
      this.mesh.setMatrixAt(slot * GLOWS_PER_SLOT + k, HIDDEN);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private put(
    i: number,
    vehicle: Matrix4,
    z: number,
    turn: number,
    width: number,
    length: number,
    level: number,
    colour: Color,
  ): void {
    if (level <= 0) {
      this.mesh.setMatrixAt(i, HIDDEN);
      return;
    }
    spin.setFromAxisAngle(UP, turn);
    local.compose(at.set(0, 0.03, z), spin, size.set(width, 1, length));
    world.multiplyMatrices(vehicle, local);
    this.mesh.setMatrixAt(i, world);
    this.mesh.setColorAt(i, tint.copy(colour).multiplyScalar(level));
  }

  /** Light the road round one vehicle from its lamps' levels (0 to 1). */
  write(slot: number, kindId: VehicleKindId, matrix: Matrix4, head: number, tail: number): void {
    const kind = vehicleKind(kindId);
    const half = kind.length / 2;
    const base = slot * GLOWS_PER_SLOT;
    const scale = Math.max(0.5, kind.width / 1.8);
    this.put(
      base,
      matrix,
      half - 0.2,
      0,
      POOLS.headWidthM * scale,
      POOLS.headLengthM,
      throwOf(head) * POOLS.headStrength,
      HEAD,
    );
    this.put(
      base + 1,
      matrix,
      -half + 0.2,
      Math.PI,
      POOLS.tailWidthM * scale,
      POOLS.tailLengthM,
      throwOf(tail) * POOLS.tailStrength,
      TAIL,
    );
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor !== null) this.mesh.instanceColor.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    const material = this.mesh.material;
    if (!Array.isArray(material)) material.dispose();
  }
}
