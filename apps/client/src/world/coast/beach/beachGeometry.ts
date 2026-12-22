/**
 * The beach furniture's shapes, built once in code: a hired umbrella's
 * canopy in eight panels with a scalloped valance, its pole, a timber
 * lounger and its cushion, a towel with woven stripes, a windbreak, a cool
 * box and a timber walkway. Every shape stands on its own origin at the
 * sand, facing +z, so an instanced mesh places it with one matrix.
 *
 * Panelled things come in two halves (the white panels and the coloured
 * ones) so the coloured half can take each instance's colour while the
 * white stays white.
 */

import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Height of an umbrella's canopy rim above the sand. */
export const UMBRELLA_RIM_Y = 2.05;
const UMBRELLA_APEX_Y = 2.42;
const UMBRELLA_RADIUS = 1.22;
const PANELS = 8;

function merged(parts: BufferGeometry[]): BufferGeometry {
  const out = mergeGeometries(
    parts.map((p) => (p.index === null ? p : p.toNonIndexed())),
    false,
  );
  for (const p of parts) p.dispose();
  if (out === null) throw new Error('Beach geometry would not merge.');
  out.computeVertexNormals();
  return out;
}

function box(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  tiltX = 0,
): BufferGeometry {
  const g = new BoxGeometry(w, h, d);
  if (tiltX !== 0) g.rotateX(tiltX);
  g.translate(x, y, z);
  return g;
}

/**
 * The canopy: each panel is a curved triangle from the apex to two ribs,
 * sagging a little between the ribs, with a valance hanging below the rim.
 * `half` 0 is the white panels, 1 the coloured. `lean` is the phone's, with
 * fewer rings and a plainer hem on the same outline.
 */
export function canopyGeometry(half: 0 | 1, lean = false): BufferGeometry {
  const positions: number[] = [];
  const rings = lean ? 2 : 3;
  const point = (a: number, k: number, sag: number): [number, number, number] => {
    const r = UMBRELLA_RADIUS * k;
    const droop = Math.sin(k * Math.PI) * 0.05;
    const y = UMBRELLA_APEX_Y - (UMBRELLA_APEX_Y - UMBRELLA_RIM_Y) * k ** 1.3 + droop - sag * k;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  for (let p = 0; p < PANELS; p += 1) {
    if (p % 2 !== half) continue;
    const a0 = (p / PANELS) * Math.PI * 2;
    const a1 = ((p + 1) / PANELS) * Math.PI * 2;
    const mid = (a0 + a1) / 2;
    for (let i = 0; i < rings; i += 1) {
      const k0 = i / rings;
      const k1 = (i + 1) / rings;
      /* Three columns across the panel: rib, middle (sagging), rib. */
      const cols = [a0, mid, a1];
      for (let c = 0; c < 2; c += 1) {
        const ca = cols[c] ?? a0;
        const cb = cols[c + 1] ?? a1;
        const sa = c === 0 ? 0 : 0.06;
        const sb = c === 0 ? 0.06 : 0;
        const p00 = point(ca, k0, sa);
        const p01 = point(cb, k0, sb);
        const p10 = point(ca, k1, sa);
        const p11 = point(cb, k1, sb);
        positions.push(...p00, ...p11, ...p10);
        /* At the apex the inner edge is a point, so the ring there is one triangle. */
        if (i > 0) positions.push(...p00, ...p01, ...p11);
      }
    }
    /* The valance: a hanging strip with a scalloped hem. */
    const steps = lean ? 2 : 3;
    for (let s = 0; s < steps; s += 1) {
      const aa = a0 + ((a1 - a0) * s) / steps;
      const ab = a0 + ((a1 - a0) * (s + 1)) / steps;
      const top = (a: number): [number, number, number] => point(a, 1, a === mid ? 0.06 : 0);
      const ta = top(aa);
      const tb = top(ab);
      const hem = (a: number, t: [number, number, number]): [number, number, number] => {
        const u = (a - a0) / (a1 - a0);
        const scallop = 0.16 + Math.sin(u * Math.PI) * 0.06;
        return [t[0] * 1.01, t[1] - scallop, t[2] * 1.01];
      };
      const ha = hem(aa, ta);
      const hb = hem(ab, tb);
      positions.push(...ta, ...hb, ...ha, ...ta, ...tb, ...hb);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

/** The pole, the finial and the hub under the canopy; `lean` is the pole alone. */
export function poleGeometry(lean = false): BufferGeometry {
  if (lean) {
    const bare = new CylinderGeometry(0.026, 0.03, UMBRELLA_APEX_Y + 0.25, 5, 1, true);
    bare.translate(0, (UMBRELLA_APEX_Y + 0.25) / 2 - 0.25, 0);
    return merged([bare]);
  }
  const pole = new CylinderGeometry(0.024, 0.028, UMBRELLA_APEX_Y + 0.25, 8);
  pole.translate(0, (UMBRELLA_APEX_Y + 0.25) / 2 - 0.25, 0);
  const finial = new CylinderGeometry(0.035, 0.02, 0.12, 8);
  finial.translate(0, UMBRELLA_APEX_Y + 0.06, 0);
  const hub = new CylinderGeometry(0.05, 0.05, 0.1, 8);
  hub.translate(0, 1.72, 0);
  return merged([pole, finial, hub]);
}

/** A timber sun lounger, its back raised, feet towards +z. `lean` leaves out what the cushion hides. */
export function loungerFrameGeometry(lean = false): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const len = 1.9;
  const seatY = 0.3;
  if (lean) {
    for (const x of [-0.32, 0.32]) {
      parts.push(box(0.05, 0.07, len * 0.68, x, seatY, 0.3));
      for (const z of [0.9, -0.2]) {
        const leg = new CylinderGeometry(0.035, 0.035, 0.3, 4, 1, true);
        leg.translate(x, seatY / 2, z);
        parts.push(leg);
      }
    }
    parts.push(box(0.68, 0.05, 0.66, 0, seatY + 0.26, -0.36, -0.75));
    return merged(parts);
  }
  /* Side rails and legs. */
  for (const x of [-0.32, 0.32]) {
    parts.push(box(0.05, 0.07, len * 0.68, x, seatY, 0.3));
    parts.push(box(0.05, 0.3, 0.05, x, seatY / 2, 0.9));
    parts.push(box(0.05, 0.3, 0.05, x, seatY / 2, -0.2));
    /* The raised back's rails. */
    parts.push(box(0.05, 0.06, 0.66, x, seatY + 0.26, -0.36, -0.75));
  }
  /* The seat board: the cushion covers it, so it is one board, not slats. */
  parts.push(box(0.64, 0.025, 1.06, 0, seatY + 0.045, 0.46));
  /* Wheels at the head end. */
  for (const x of [-0.36, 0.36]) {
    const wheel = new CylinderGeometry(0.07, 0.07, 0.04, 6);
    wheel.rotateZ(Math.PI / 2);
    wheel.translate(x, 0.07, -0.55);
    parts.push(wheel);
  }
  return merged(parts);
}

/** The lounger's cushion: the seat and the raised back. */
export function loungerCushionGeometry(): BufferGeometry {
  return merged([
    box(0.6, 0.06, 1.18, 0, 0.375, 0.36),
    box(0.6, 0.06, 0.64, 0, 0.62, -0.38, -0.75),
  ]);
}

/**
 * A towel laid on the sand, 0.9 by 1.8, with woven stripes across one end.
 * `half` 0 is the coloured body, 1 the white stripes and fringe.
 */
export function towelGeometry(half: 0 | 1): BufferGeometry {
  const parts: BufferGeometry[] = [];
  if (half === 0) {
    parts.push(box(0.9, 0.012, 1.8, 0, 0.012, 0));
  } else {
    for (const z of [0.62, 0.7, -0.62, -0.7]) parts.push(box(0.9, 0.016, 0.04, 0, 0.013, z));
    for (const z of [0.905, -0.905]) parts.push(box(0.86, 0.008, 0.03, 0, 0.008, z));
  }
  return merged(parts);
}

/** A windbreak: four poles and a fabric screen between them. `half` as the towel's. */
export function windbreakGeometry(half: 0 | 1): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const xs = [-1.2, -0.4, 0.4, 1.2];
  if (half === 0) {
    for (let i = 0; i < 3; i += 1) {
      const a = xs[i] ?? 0;
      const b = xs[i + 1] ?? 0;
      parts.push(box(b - a, 0.95, 0.012, (a + b) / 2, 0.62, (i % 2) * 0.08));
    }
  } else {
    for (const [i, x] of xs.entries())
      parts.push(box(0.035, 1.3, 0.035, x, 0.5, i === 1 || i === 3 ? 0.04 : 0.04 * (i % 2)));
  }
  return merged(parts);
}

/** A cool box with a lid and handle. */
export function coolerGeometry(): BufferGeometry {
  return merged([
    box(0.5, 0.3, 0.32, 0, 0.15, 0),
    box(0.52, 0.06, 0.34, 0, 0.33, 0),
    box(0.3, 0.03, 0.04, 0, 0.39, 0),
  ]);
}

/** A run of timber walkway, 1.6 wide, `length` long, laid along z, slats across. */
export function walkwayGeometry(length: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let z = -length / 2; z < length / 2; z += 0.16)
    parts.push(box(1.6, 0.035, 0.13, 0, 0.02, z));
  return merged(parts);
}
