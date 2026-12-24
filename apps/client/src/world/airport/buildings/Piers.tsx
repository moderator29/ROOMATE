/**
 * The terminal's two piers, east and west of the hall: long two-level
 * concourses along the apron, every contact stand's gate on them.
 *
 * Matching `docs/refs/benchmark/2026-12-15-times-square-level/10-airport-terminal-roof-monorail.jpg`:
 * a glazed upper level under one long curved metal roof that overhangs the
 * glass, over a clad ground level where the baggage and the crews work.
 * Each stand has its fixed link and rotunda on a column, the jet bridge's
 * pivot (`apron/JetBridges.tsx`), a docking screen high on the facade, and
 * floodlight masts stand between the stands.
 */

import { useMemo } from 'react';
import { AIRFIELD, PIER_GLASS_Z, STANDS } from '@roomate/content';
import { Structure } from './structure.ts';
import { StructureMeshes } from './StructureMeshes.tsx';

/** The piers' extents along x, either side of the hall (x 0 to 50). */
export const PIERS = [
  { from: 50, to: 400 },
  { from: -290, to: 0 },
] as const;

/** The pier's depth back from the apron glass, and its levels. */
export const PIER = {
  depth: 16,
  apronLevel: 4.6,
  glassTop: 9.2,
  eaves: 9.6,
  rise: 2.6,
  overhang: 2.4,
  /** The rotunda's floor: where a bridge leaves the building. */
  linkFloor: 3.4,
} as const;

/** Where floodlight masts stand along the facade: between the stands. */
export function mastSpots(): number[] {
  const xs = STANDS.filter((s) => s.kind === 'contact')
    .map((s) => s.x)
    .sort((a, b) => a - b);
  const out: number[] = [];
  for (let i = 1; i < xs.length; i += 1) {
    const a = xs[i - 1] ?? 0;
    const b = xs[i] ?? 0;
    if (b - a > 40) out.push((a + b) / 2);
  }
  return out;
}

function buildPiers(): Structure {
  const s = new Structure();
  const z0 = PIER_GLASS_Z;
  const z1 = PIER_GLASS_Z + PIER.depth;
  for (const pier of PIERS) {
    const mid = (pier.from + pier.to) / 2;
    const length = pier.to - pier.from;
    /* Ground level: clad, set back a little under the glass. */
    s.box(
      'cladding',
      [mid, PIER.apronLevel / 2, (z0 + z1) / 2 + 0.4],
      [length, PIER.apronLevel, PIER.depth - 0.8],
    );
    /* A dark band of service doors along the apron face. */
    for (let x = pier.from + 12; x < pier.to - 6; x += 26) {
      s.box('dark', [x, 1.9, z0 + 0.38], [5.2, 3.8, 0.1]);
    }
    /* The slab edge between the levels. */
    s.box('white', [mid, PIER.apronLevel + 0.25, z0 + 0.1], [length, 0.5, 0.4]);
    /* Upper level: glass to the apron, cladding landside with a glazed band. */
    s.box(
      'glass',
      [mid, (PIER.apronLevel + 0.5 + PIER.glassTop) / 2, z0 + 0.15],
      [length, PIER.glassTop - PIER.apronLevel - 0.5, 0.12],
    );
    for (let x = pier.from; x <= pier.to; x += 2.4) {
      s.box(
        'steel',
        [x, (PIER.apronLevel + PIER.glassTop) / 2, z0 + 0.08],
        [0.12, PIER.glassTop - PIER.apronLevel, 0.22],
      );
    }
    s.box('steel', [mid, PIER.apronLevel + 2.6, z0 + 0.06], [length, 0.1, 0.2]);
    s.box(
      'cladding',
      [mid, (PIER.apronLevel + PIER.glassTop) / 2, z1 - 0.2],
      [length, PIER.glassTop - PIER.apronLevel, 0.4],
    );
    s.box('glass', [mid, PIER.apronLevel + 2.4, z1 + 0.02], [length - 2, 1.6, 0.06]);
    s.box(
      'cladding',
      [mid, (PIER.apronLevel + PIER.glassTop) / 2, (z0 + z1) / 2],
      [length, PIER.glassTop - PIER.apronLevel, PIER.depth - 0.6],
    );
    /* End walls. */
    for (const x of [pier.from, pier.to]) {
      s.box('cladding', [x, PIER.eaves / 2, (z0 + z1) / 2], [0.4, PIER.eaves, PIER.depth]);
    }
    /* The curved roof over both, overhanging the glass, with a white fascia. */
    s.vault(
      'roof',
      pier.from - 1,
      pier.to + 1,
      z0 - PIER.overhang,
      z1 + 1,
      PIER.eaves,
      PIER.rise,
      14,
    );
    s.box('white', [mid, PIER.eaves - 0.25, z0 - PIER.overhang], [length + 2, 0.5, 0.3]);
    s.box('white', [mid, PIER.eaves - 0.25, z1 + 1], [length + 2, 0.5, 0.3]);
    /* Roof lights along the crown. */
    s.box(
      'glass',
      [mid, PIER.eaves + PIER.rise + 0.05, (z0 - PIER.overhang + z1 + 1) / 2],
      [length - 6, 0.1, 2.4],
    );
  }

  /* Each contact stand's fixed link, rotunda column and docking screen. */
  for (const stand of STANDS) {
    const r = stand.rotunda;
    if (r === undefined) continue;
    s.beam('cladding', [r.x, z0], [r.x, r.z], 2.6, PIER.linkFloor, 2.9);
    s.cylinder('steel', [r.x, 0, r.z], 0.45, 0.55, PIER.linkFloor);
    s.cylinder('cladding', [r.x, PIER.linkFloor - 0.1, r.z], 2.1, 2.1, 3.1, 20);
    s.cylinder('roof', [r.x, PIER.linkFloor + 3.0, r.z], 1.6, 2.3, 0.35, 20);
    s.box('dark', [stand.x, PIER.glassTop - 1.2, z0 - 0.35], [2.2, 1.4, 0.3]);
    s.box('lit', [stand.x, PIER.glassTop - 1.2, z0 - 0.52], [1.9, 0.5, 0.04]);
  }

  /* Floodlight masts between the stands, a ring of lamps at the top. */
  for (const x of mastSpots()) {
    s.cylinder('steel', [x, 0, z0 - 5], 0.28, 0.45, 26, 10);
    s.box('steel', [x, 26.4, z0 - 5], [3.2, 0.5, 1.4]);
    s.box('lit', [x, 26.1, z0 - 5.6], [3, 0.12, 0.3]);
  }
  buildBlastFences(s);
  return s;
}

/**
 * The blast fence: angled steel slats past the runway's west end, behind
 * the line-up point where every departure opens up.
 */
function buildBlastFences(s: Structure): void {
  const fence = (x: number, z0: number, z1: number): void => {
    for (let z = z0; z < z1; z += 1.2) {
      const slat = new Structure().box('steel', [0, 0, 0], [0.08, 1.4, 1.25]).build().get('steel');
      if (slat === undefined) continue;
      for (const y of [0.8, 2.1, 3.4]) {
        const g = slat.clone();
        g.rotateZ(-0.5);
        g.translate(x, y, z + 0.6);
        s.add('steel', g);
      }
    }
    for (let z = z0; z <= z1; z += 6) s.box('dark', [x + 0.4, 2.1, z], [0.25, 4.2, 0.25]);
  };
  const r = AIRFIELD.runway;
  fence(r.lineUpX - 120, r.z - 60, r.z + 60);
}

/** Metres along the facade: the blast fence stands at one end of it, by itself. */
const PIER_CUTS = [-250, -100, -20, 25, 60, 120, 250] as const;

export function Piers(): React.JSX.Element {
  const parts = useMemo(() => buildPiers().build(), []);
  return <StructureMeshes parts={parts} name="airport-piers" shadows="takes" cuts={PIER_CUTS} />;
}
