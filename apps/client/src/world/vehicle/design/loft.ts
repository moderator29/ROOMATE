/**
 * Lofting: a skin through a run of cross-sections.
 *
 * A car body is a row of rings, one per station along its length, and the
 * skin is the quads between neighbouring rings. Each quad can be given its
 * own surface (paint, glass, trim...), so one loft yields the paint, the
 * glass and the pillars of a glasshouse with no seams between them. Normals
 * are smoothed inside a surface and broken where two surfaces meet, which
 * is where a real car has a shut line or a rubber seal.
 */

import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { Slot } from './materials.ts';

/** One cross-section: the same number of points at every station. */
export type Ring = readonly Vector3[];

/**
 * Which surface the quad between ring `i` and `i + 1`, from point `j` to
 * `j + 1`, belongs to; `null` leaves a hole.
 */
export type SlotOf = (i: number, j: number) => Slot | null;

/** Geometry per surface, ready to merge with a car's other parts. */
export type Pieces = Map<Slot, BufferGeometry[]>;

export function addPiece(pieces: Pieces, slot: Slot, geometry: BufferGeometry): void {
  const list = pieces.get(slot);
  if (list === undefined) pieces.set(slot, [geometry]);
  else list.push(geometry);
}

const ab = new Vector3();
const ac = new Vector3();

/** Twice a triangle's area: zero for the slivers a collapsing ring makes. */
function area2(a: Vector3, b: Vector3, c: Vector3): number {
  return ab.subVectors(b, a).cross(ac.subVectors(c, a)).length();
}

/**
 * Skin `rings` into `pieces`. `closed` joins each ring's last point to its
 * first. Faces wind so their front faces the side the rings turn
 * anticlockwise about when seen from the +Z end; `flip` turns them round.
 */
export function loft(
  pieces: Pieces,
  rings: readonly Ring[],
  closed: boolean,
  slotOf: SlotOf,
  flip = false,
  creases: ReadonlySet<number> = new Set(),
): void {
  const count = rings[0]?.length ?? 0;
  const segments = closed ? count : count - 1;
  const bySlot = new Map<
    Slot,
    { positions: number[]; index: number[]; seen: Map<number, number> }
  >();
  for (let i = 0; i < rings.length - 1; i += 1) {
    const ring = rings[i];
    const next = rings[i + 1];
    if (ring === undefined || next === undefined) continue;
    for (let j = 0; j < segments; j += 1) {
      const slot = slotOf(i, j);
      if (slot === null) continue;
      const k = (j + 1) % count;
      let target = bySlot.get(slot);
      if (target === undefined) {
        target = { positions: [], index: [], seen: new Map() };
        bySlot.set(slot, target);
      }
      const store = target;
      // A crease point is two vertices: one for the quads above it, one for
      // those below, so the light breaks there like a pressed edge.
      const vertex = (station: number, point: number, at: Vector3, upper: boolean): number => {
        const key = station * 200_000 + point * 2 + (upper && creases.has(point) ? 1 : 0);
        const known = store.seen.get(key);
        if (known !== undefined) return known;
        const id = store.positions.length / 3;
        store.positions.push(at.x, at.y, at.z);
        store.seen.set(key, id);
        return id;
      };
      const p00 = ring[j];
      const p01 = ring[k];
      const p10 = next[j];
      const p11 = next[k];
      if (p00 === undefined || p01 === undefined || p10 === undefined || p11 === undefined)
        continue;
      const a = vertex(i, j, p00, true);
      const b = vertex(i + 1, j, p10, true);
      const c = vertex(i + 1, k, p11, false);
      const d = vertex(i, k, p01, false);
      const tri = (
        x: number,
        y: number,
        z: number,
        px: Vector3,
        py: Vector3,
        pz: Vector3,
      ): void => {
        if (area2(px, py, pz) < 1e-9) return;
        if (flip) store.index.push(x, y, z);
        else store.index.push(x, z, y);
      };
      tri(a, b, c, p00, p10, p11);
      tri(a, c, d, p00, p11, p01);
    }
  }
  for (const [slot, { positions, index }] of bySlot) {
    if (index.length === 0) continue;
    addPiece(pieces, slot, indexed(positions, index));
  }
}

/** Close the end of a loft with a fan to the ring's middle. */
export function cap(pieces: Pieces, ring: Ring, slot: Slot, facesPlusZ: boolean): void {
  const centre = new Vector3();
  for (const p of ring) centre.add(p);
  centre.divideScalar(Math.max(1, ring.length));
  const positions: number[] = [centre.x, centre.y, centre.z];
  for (const p of ring) positions.push(p.x, p.y, p.z);
  // Wind the fan whichever way makes it face the end it closes.
  const facing = new Vector3();
  for (let j = 0; j < ring.length; j += 1) {
    const pa = ring[j];
    const pb = ring[(j + 1) % ring.length];
    if (pa === undefined || pb === undefined) continue;
    facing.add(ab.subVectors(pa, centre).cross(ac.subVectors(pb, centre)));
  }
  const forwards = facing.z > 0 === facesPlusZ;
  const index: number[] = [];
  for (let j = 0; j < ring.length; j += 1) {
    const a = 1 + j;
    const b = 1 + ((j + 1) % ring.length);
    const pa = ring[j];
    const pb = ring[(j + 1) % ring.length];
    if (pa === undefined || pb === undefined || area2(centre, pa, pb) < 1e-9) continue;
    if (forwards) index.push(0, a, b);
    else index.push(0, b, a);
  }
  if (index.length > 0) addPiece(pieces, slot, indexed(positions, index));
}

export function indexed(positions: readonly number[], index: readonly number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex([...index]);
  geometry.computeVertexNormals();
  return geometry;
}
