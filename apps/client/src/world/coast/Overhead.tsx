/**
 * The overhead line along the whole visible track: galvanised H-section
 * masts on the sea side every span, each with a cantilever (a horizontal
 * top tube, a diagonal stay and a registration arm, brown insulators at the
 * mast), the messenger wire sagging between masts, droppers, and the contact
 * wire staggered left and right so it wears the pantograph evenly.
 */

import { useMemo } from 'react';
import { COAST_LAYOUT } from '@roomate/content';
import { Many, type Piece } from '../rail/parts.tsx';
import { Segments, type Segment } from './coastParts.tsx';
import type { CoastMaterials } from './coastMaterials.ts';

const L = COAST_LAYOUT;
const K = L.catenary;
const CONTACT = L.railTop + K.contactY;
const MESSENGER = L.railTop + K.messengerY;
const STAGGER = 0.2;
const SAG = 0.32;
const WIRE = 0.016;
const MAST_TOP = MESSENGER + 0.7;

/** Mast positions, skipping the road at the crossing. */
export function mastXs(): number[] {
  const out: number[] = [];
  const c = L.crossing;
  for (let x = L.trackFrom + 2; x <= L.trackTo; x += K.spacing) {
    const clash = Math.abs(x - c.centreX) < c.roadWidth / 2 + 1.5;
    out.push(clash ? c.centreX + c.roadWidth / 2 + 4 : x);
  }
  return out;
}

interface Kit {
  readonly masts: Piece[];
  readonly flanges: Piece[];
  readonly wires: Segment[];
  readonly steel: Segment[];
  readonly insulators: Piece[];
}

function kit(): Kit {
  const out: Kit = { masts: [], flanges: [], wires: [], steel: [], insulators: [] };
  const xs = mastXs();
  const mz = K.mastZ;
  xs.forEach((x, i) => {
    /* An H-section: a web and two flanges. */
    out.masts.push({ at: [x, MAST_TOP / 2, mz], size: [0.04, MAST_TOP, 0.22] });
    for (const f of [-0.1, 0.1]) {
      out.flanges.push({ at: [x + f, MAST_TOP / 2, mz], size: [0.025, MAST_TOP, 0.22] });
    }
    out.masts.push({ at: [x, 0.25, mz], size: [0.5, 0.5, 0.5] });
    const stagger = (i % 2 === 0 ? 1 : -1) * STAGGER;
    /* Cantilever: top tube to over the track, stay from lower on the mast, registration arm. */
    out.steel.push({
      from: [x, MESSENGER + 0.05, mz],
      to: [x, MESSENGER + 0.05, L.trackZ + 0.5],
      thickness: 0.06,
    });
    out.steel.push({
      from: [x, CONTACT - 0.25, mz],
      to: [x, MESSENGER + 0.05, L.trackZ + 0.1],
      thickness: 0.05,
    });
    out.steel.push({
      from: [x, CONTACT + 0.15, L.trackZ - 0.4],
      to: [x, CONTACT, L.trackZ + stagger],
      thickness: 0.03,
    });
    out.insulators.push({ at: [x, MESSENGER + 0.05, mz + 0.35], size: [0.1, 0.1, 0.35] });
    out.insulators.push({ at: [x, CONTACT - 0.18, mz + 0.3], size: [0.09, 0.09, 0.3] });
    /* The span to the next mast. */
    const next = xs[i + 1];
    if (next === undefined) return;
    const nextStagger = -stagger;
    out.wires.push({
      from: [x, CONTACT, L.trackZ + stagger],
      to: [next, CONTACT, L.trackZ + nextStagger],
      thickness: WIRE,
    });
    const steps = 8;
    for (let k = 0; k < steps; k += 1) {
      const t0 = k / steps;
      const t1 = (k + 1) / steps;
      const y0 = MESSENGER - SAG * 4 * t0 * (1 - t0);
      const y1 = MESSENGER - SAG * 4 * t1 * (1 - t1);
      out.wires.push({
        from: [x + (next - x) * t0, y0, L.trackZ],
        to: [x + (next - x) * t1, y1, L.trackZ],
        thickness: WIRE * 0.9,
      });
      if (k > 0) {
        const z = L.trackZ + stagger + (nextStagger - stagger) * t0;
        out.wires.push({
          from: [x + (next - x) * t0, y0, L.trackZ],
          to: [x + (next - x) * t0, CONTACT, z],
          thickness: 0.008,
        });
      }
    }
  });
  return out;
}

export function Overhead({
  materials: m,
}: {
  readonly materials: CoastMaterials;
}): React.JSX.Element {
  const parts = useMemo(kit, []);
  return (
    <group>
      <Many pieces={parts.masts} material={m.galvanised} />
      <Many pieces={parts.flanges} material={m.galvanised} />
      <Segments segments={parts.steel} material={m.galvanised} round castShadow />
      {/* Thin: a merge leaves the far strips' wires off (`MergeLocal`'s `thinFrom`). */}
      <group userData={{ thin: true }}>
        <Segments segments={parts.wires} material={m.wire} />
      </group>
      <Many pieces={parts.insulators} material={m.insulator} castShadow={false} />
    </group>
  );
}
