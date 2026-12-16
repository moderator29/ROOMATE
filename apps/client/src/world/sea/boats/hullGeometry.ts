/**
 * A boat's hull, lofted: stations from the transom to the stem, each a
 * rounded U from keel to gunwale, so the topsides flare, the bilge turns
 * and the bow fines to a stem the way a real hull does. The deck is a
 * separate piece laid between the gunwales, a little below the sheer so a
 * low bulwark shows. Pure: the same numbers give the same hull, and the
 * local frame is the boat's own (bow towards +x, waterline at y 0).
 */

import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { BoatSpec } from '@roomate/content';

/** Stations along the length and points round each half-section. */
const STATIONS = 18;
const ROUND = 7;

/** Where the beam is widest, as a share from the stern. */
const MAX_BEAM_AT = 0.42;

/** Half-beam at a share t from stern (0) to bow (1). */
export function halfBeamAt(spec: BoatSpec, t: number): number {
  const half = spec.beam / 2;
  if (t <= MAX_BEAM_AT) {
    /* A broad transom, eased into the widest station. */
    const k = t / MAX_BEAM_AT;
    return half * (0.82 + 0.18 * Math.sin((k * Math.PI) / 2));
  }
  const k = (t - MAX_BEAM_AT) / (1 - MAX_BEAM_AT);
  return half * Math.pow(Math.max(0, 1 - k * k), 0.62);
}

/** Height of the sheer (the deck edge) above the waterline at t. */
export function sheerAt(spec: BoatSpec, t: number): number {
  const rise = Math.max(0, t - 0.35) / 0.65;
  return spec.freeboard + spec.sheerRise * rise * rise + (t < 0.1 ? (0.1 - t) * 0.6 : 0);
}

/** Depth of the keel below the waterline at t: fuller aft, rising to the stem. */
function keelAt(spec: BoatSpec, t: number): number {
  const lift = t > 0.7 ? ((t - 0.7) / 0.3) ** 1.6 : 0;
  const tuck = t < 0.08 ? (0.08 - t) / 0.08 : 0;
  return -spec.draft * (1 - lift * 0.85) * (1 - tuck * 0.45);
}

export interface HullPieces {
  readonly hull: BufferGeometry;
  readonly deck: BufferGeometry;
}

export function hullGeometry(spec: BoatSpec): HullPieces {
  const positions: number[] = [];
  const index: number[] = [];
  const ring = ROUND * 2 + 1;
  for (let i = 0; i <= STATIONS; i += 1) {
    const t = i / STATIONS;
    const x = (t - 0.5) * spec.length;
    const half = halfBeamAt(spec, t);
    const top = sheerAt(spec, t);
    const keel = keelAt(spec, t);
    for (let j = 0; j < ring; j += 1) {
      /* -1 at the port gunwale, 0 at the keel, 1 at the starboard gunwale. */
      const u = j / ROUND - 1;
      const phi = (Math.abs(u) * Math.PI) / 2;
      const across = Math.pow(Math.sin(phi), 0.55) * half * Math.sign(u);
      const y = top - (top - keel) * Math.pow(Math.cos(phi), 0.7);
      positions.push(x, y, across);
    }
    if (i < STATIONS) {
      const a = i * ring;
      const b = a + ring;
      for (let j = 0; j < ring - 1; j += 1) {
        index.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
      }
    }
  }
  const hull = new BufferGeometry();
  /*
   * The transom: its own vertices, so its flat face does not share (and
   * spoil) the hull's smooth normals; a fan from the stern's keel point
   * across to each pair of section points. Sharing them left a dark
   * wedge beside the hull (founder's circle, 16 December).
   */
  const transomFrom = positions.length / 3;
  for (let j = 0; j < ring; j += 1) {
    positions.push(positions[j * 3] ?? 0, positions[j * 3 + 1] ?? 0, positions[j * 3 + 2] ?? 0);
  }
  for (let j = 0; j < ring - 1; j += 1) {
    if (j === ROUND || j + 1 === ROUND) continue;
    index.push(transomFrom + ROUND, transomFrom + j, transomFrom + j + 1);
  }
  hull.setAttribute('position', new Float32BufferAttribute(positions, 3));
  hull.setIndex(index);
  hull.computeVertexNormals();
  /* The transom faces straight aft. */
  const normals = hull.getAttribute('normal');
  for (let j = 0; j < ring; j += 1) normals.setXYZ(transomFrom + j, -1, 0, 0);

  /* The deck: a strip between the gunwales, set down inside the bulwark. */
  const deckPositions: number[] = [];
  const deckIndex: number[] = [];
  for (let i = 0; i <= STATIONS; i += 1) {
    const t = i / STATIONS;
    const x = (t - 0.5) * spec.length;
    const half = Math.max(0, halfBeamAt(spec, t) - 0.08);
    const y = sheerAt(spec, t) - 0.14;
    deckPositions.push(x, y, -half, x, y, half);
    if (i < STATIONS) {
      const a = i * 2;
      deckIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const deck = new BufferGeometry();
  deck.setAttribute('position', new Float32BufferAttribute(deckPositions, 3));
  deck.setIndex(deckIndex);
  deck.computeVertexNormals();
  return { hull, deck };
}
