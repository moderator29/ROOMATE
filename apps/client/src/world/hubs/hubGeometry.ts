/**
 * A hub's buildings, merged per material (`HUBS` in content): the hall and
 * its roof (a rolling wave, one great arch, or a low timber pitch), the
 * canopy over the walk on its columns, the forecourt, the kerb and the road,
 * and what makes each one read from the air: the ferry's quay, water and
 * boarding bridges; the interchange's platforms and tracks fanning out
 * under the arch; the regional airport's apron and little tower.
 *
 * The glazing of the front is not here: it is the hub's own lit material
 * (`HubFront.tsx`), so each hub glows its own colour at night.
 */

import { BufferGeometry, Float32BufferAttribute } from 'three';
import { hubRoadWidth, type HubDef } from '@roomate/content';
import { Structure } from '../airport/buildings/structure.ts';
import { palm } from '../airport/buildings/Landside.tsx';

/** How far the plot runs either side of the hall, metres. */
const PLOT_MARGIN = 60;

function slab(
  s: Structure,
  slot: 'road' | 'paving' | 'green' | 'white' | 'dark' | 'concrete',
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: number,
  thick = 0.3,
): void {
  s.box(slot, [(x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2], [x1 - x0, thick, z1 - z0]);
}

/**
 * A roof skin across x, its height along x set by a profile (0 at x0, 1 at
 * x1), running back from z0 to z1: an arch seen from the front, or a wave.
 */
function sweepAcross(
  s: Structure,
  slot: 'roof' | 'glass' | 'white',
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  profile: (t: number) => number,
  steps = 20,
): void {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const span = x1 - x0;
  const point = (t: number): { x: number; y: number; nx: number; ny: number } => {
    const e = 0.5 / steps;
    const dy =
      (profile(Math.min(1, t + e)) - profile(Math.max(0, t - e))) /
      (span * (Math.min(1, t + e) - Math.max(0, t - e)));
    const len = Math.hypot(dy, 1);
    return { x: x0 + t * span, y: profile(t), nx: -dy / len, ny: 1 / len };
  };
  let arc = 0;
  for (let i = 0; i < steps; i += 1) {
    const a = point(i / steps);
    const b = point((i + 1) / steps);
    const step = Math.hypot(b.x - a.x, b.y - a.y);
    const quad: [number, number, typeof a][] = [
      [z0, arc, a],
      [z1, arc, a],
      [z1, arc + step, b],
      [z0, arc + step, b],
    ];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [z, v, p] = quad[k] ?? [z0, 0, a];
      positions.push(p.x, p.y, z);
      normals.push(p.nx, p.ny, 0);
      uvs.push(z, v);
    }
    arc += step;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  s.add(slot, g);
}

/** An arch's profile: eaves at both ends, a crown a rise above them. */
function archProfile(eaves: number, rise: number): (t: number) => number {
  return (t) => {
    const u = t * 2 - 1;
    return eaves + rise * (1 - u * u);
  };
}

function vaultAcross(
  s: Structure,
  slot: 'roof' | 'glass' | 'white',
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  eaves: number,
  rise: number,
  steps = 20,
): void {
  sweepAcross(s, slot, x0, x1, z0, z1, archProfile(eaves, rise), steps);
}

/** The flat end of an arch, from its eaves up: a fan of triangles, facing +z. */
export function archEnd(
  x0: number,
  x1: number,
  z: number,
  eaves: number,
  rise: number,
  steps = 24,
): BufferGeometry {
  const positions: number[] = [];
  const span = x1 - x0;
  const cx = (x0 + x1) / 2;
  for (let i = 0; i < steps; i += 1) {
    const ta = i / steps;
    const tb = (i + 1) / steps;
    const ua = ta * 2 - 1;
    const ub = tb * 2 - 1;
    positions.push(
      cx,
      eaves,
      z,
      x0 + ta * span,
      eaves + rise * (1 - ua * ua),
      z,
      x0 + tb * span,
      eaves + rise * (1 - ub * ub),
      z,
    );
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

/** A tall, narrow tree: a trunk and three stacked tiers of foliage. */
function tree(s: Structure, x: number, z: number, height: number): void {
  s.cylinder('bark', [x, 0, z], 0.16, 0.24, height * 0.4, 8);
  for (let i = 0; i < 3; i += 1) {
    const base = height * (0.3 + i * 0.2);
    const r = 2.2 - i * 0.55;
    s.cylinder('foliage', [x, base, z], 0.15, r, height * 0.36, 10);
  }
}

/** The hall's shell: a back wall, two ends and a floor; the front is the hub's glass. */
function hall(s: Structure, hub: HubDef): void {
  const { length, depth, height } = hub.hall;
  const x0 = -length / 2;
  const x1 = length / 2;
  slab(s, 'paving', x0, x1, -depth, 0, 0.12);
  s.box('cladding', [0, height / 2, -depth], [length, height, 0.4]);
  for (const x of [x0, x1]) s.box('cladding', [x, height / 2, -depth / 2], [0.4, height, depth]);
  /* Mullions and a transom across the front glass, in steel. */
  for (let x = x0; x <= x1 + 0.01; x += 3)
    s.box('steel', [x, height / 2, 0.02], [0.14, height, 0.18]);
  s.box('steel', [0, 3.2, 0.03], [length, 0.16, 0.2]);
}

function waveRoof(s: Structure, hub: HubDef): void {
  const { length, depth, height } = hub.hall;
  /* Two and a half swells along the front, building toward the sea end: a wave rolling in. */
  const wave = (t: number): number =>
    height + 0.6 + (1.6 + 3.6 * t) * (0.5 - 0.5 * Math.cos(t * Math.PI * 5));
  sweepAcross(
    s,
    'roof',
    -length / 2 - 1,
    length / 2 + 1,
    -depth - 1,
    hub.canopy.depth * 0.3,
    wave,
    60,
  );
  /* The underside, in white, a hand lower, so the swell reads as a thick shell. */
  sweepAcross(
    s,
    'white',
    -length / 2 - 1,
    length / 2 + 1,
    -depth - 1,
    hub.canopy.depth * 0.3,
    (t) => wave(t) - 0.35,
    60,
  );
  /* The glass rises to meet the shell: clerestory panels over the front wall. */
  for (let i = 0; i < 30; i += 1) {
    const t = (i + 0.5) / 30;
    const top = wave(t) - 0.4;
    if (top - height < 0.2) continue;
    s.box(
      'glass',
      [-length / 2 + t * length, (height + top) / 2, 0],
      [length / 30 - 0.08, top - height, 0.12],
    );
  }
}

function archRoof(s: Structure, hub: HubDef): void {
  const { length, depth, height } = hub.hall;
  const rise = length * 0.32;
  vaultAcross(s, 'roof', -length / 2, length / 2, -depth, 0.6, height, rise);
  /* Ribs over the arch, every six metres back. */
  for (let z = -depth + 2; z < 0; z += 6) {
    vaultAcross(
      s,
      'white',
      -length / 2 - 0.15,
      length / 2 + 0.15,
      z - 0.25,
      z + 0.25,
      height + 0.05,
      rise + 0.15,
    );
  }
  /* Glazing bars up the lunette, a mullion every three metres, each up to the arch. */
  const arch = archProfile(height, rise);
  for (let x = -length / 2 + 3; x < length / 2 - 0.5; x += 3) {
    const top = arch((x + length / 2) / length) - 0.2;
    s.box('white', [x, (height + top) / 2, 0.2], [0.16, top - height, 0.2]);
  }
  s.box('white', [0, height + rise * 0.3, 0.2], [length * 0.83, 0.16, 0.2]);
  /* The front arch's own rib, and the clock's ring of stone. */
  vaultAcross(s, 'white', -length / 2 - 0.3, length / 2 + 0.3, 0.3, 1.0, height - 0.2, rise + 0.5);
  s.box('white', [0, height - 0.1, 0.6], [length + 0.6, 0.6, 0.8]);
}

/** A gable's triangle at x, from the eaves' line up to the ridge, both faces. */
function gable(
  x: number,
  zBack: number,
  zFront: number,
  eaves: number,
  ridge: number,
): BufferGeometry {
  const zMid = (zBack + zFront) / 2;
  const tri = [x, eaves, zBack, x, eaves, zFront, x, ridge, zMid];
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      [...tri, tri[0] ?? x, eaves, zFront, tri[3] ?? x, eaves, zBack, x, ridge, zMid],
      3,
    ),
  );
  g.computeVertexNormals();
  return g;
}

function pitchedRoof(s: Structure, hub: HubDef): void {
  const { length, depth, height } = hub.hall;
  /* A low pitch, ridge running along the front, its eave out over the walk. */
  const pitch = 0.3;
  const half = depth / 2 + 2;
  const drop = Math.sin(pitch) * half;
  const ridge = height + drop + 0.9;
  for (const side of [-1, 1]) {
    const g = new Structure()
      .box('roof', [0, 0, 0], [length + 3, 0.35, half / Math.cos(pitch)])
      .build()
      .get('roof');
    if (g === undefined) continue;
    g.rotateX(side * pitch);
    g.translate(0, ridge - drop / 2, -depth / 2 + side * (half / 2));
    s.add('roof', g);
  }
  /* The gables, in the hub's cladding, and the band between the glass and the eave. */
  for (const x of [-length / 2, length / 2]) {
    s.add('cladding', gable(x, -depth / 2 - half + 2, -depth / 2 + half - 2, height, ridge - 0.2));
  }
  s.box('glass', [0, height + 0.45, 0], [length, 0.9, 0.12]);
  /* Timber fins down the glass and a timber soffit under the eave. */
  for (let x = -length / 2 + 1.5; x < length / 2; x += 3) {
    s.box('bark', [x, height / 2, 0.35], [0.22, height, 0.5]);
  }
  s.box('bark', [0, height + 1.0, 1.2], [length + 2, 0.25, 2.2]);
}

/** The canopy over the walk: a slab on two rows of slim columns. */
function canopy(s: Structure, hub: HubDef): void {
  const { length } = hub.hall;
  const { depth, height } = hub.canopy;
  s.box(
    hub.roof === 'pitched' ? 'bark' : 'white',
    [0, height, depth / 2],
    [length * 0.9, 0.4, depth],
  );
  for (let x = -length * 0.42; x <= length * 0.42 + 0.01; x += 9) {
    s.cylinder('steel', [x, 0.18, depth - 0.6], 0.14, 0.18, height - 0.2, 10);
  }
}

function forecourt(s: Structure, hub: HubDef): void {
  const half = hub.hall.length / 2 + PLOT_MARGIN;
  slab(s, 'paving', -half, half, 0, hub.kerbZ, 0.18);
  s.box('concrete', [0, 0.12, hub.kerbZ - 0.2], [half * 2, 0.24, 0.4]);
  const road = hubRoadWidth(hub);
  slab(s, 'road', -half - 40, half + 40, hub.kerbZ, hub.kerbZ + road, 0.08);
  for (let lane = 1; lane < hub.lanes; lane += 1) {
    const z = hub.kerbZ + lane * 3.4;
    for (let x = -half - 40; x < half + 40; x += 12)
      s.box('white', [x + 3, 0.1, z], [6, 0.03, 0.15]);
  }
  /* The far pavement, then a planted verge with trees, kept clear of the front's middle. */
  const far = hub.kerbZ + road;
  slab(s, 'paving', -half - 40, half + 40, far, far + 5, 0.18);
  s.box('concrete', [0, 0.12, far + 0.2], [(half + 40) * 2, 0.24, 0.4]);
  slab(s, 'green', -half - 40, half + 40, far + 5, far + 16, 0.2);
  for (let x = -half; x <= half; x += 16) {
    if (Math.abs(x) < hub.hall.length * 0.32) continue;
    const h = 7 + (Math.abs(x) % 3);
    if (hub.id === 'harbourlight') palm(s, x, far + 9, h, Math.round(x + 50));
    else tree(s, x, far + 9, h);
  }
  /* Behind the hall: the plot's ground, or for the ferry only as far as the quay, then the sea. */
  const back = hub.id === 'harbourlight' ? -hub.hall.depth - 14 : -hub.hall.depth - 140;
  slab(s, 'green', -half - 40, half + 40, back, 0, 0.05, 0.2);
}

/** The ferry's quay behind the hall: the water, the quay edge and three covered bridges out to it. */
function harbour(s: Structure, hub: HubDef): void {
  const { length, depth } = hub.hall;
  const quayZ = -depth - 14;
  slab(s, 'concrete', -length, length, quayZ, -depth, 0.6, 1.2);
  for (const x of [-length * 0.3, 0, length * 0.3]) {
    s.beam('white', [x, -depth], [x, quayZ - 8], 3, 5.2, 2.6);
    s.box('glass', [x, 6.5, (-depth + quayZ - 8) / 2], [3.1, 0.9, Math.abs(quayZ - 8 + depth)]);
    for (let z = -depth - 4; z > quayZ - 5; z -= 6)
      s.cylinder('steel', [x, 0, z], 0.2, 0.24, 5.2, 8);
  }
  /* The cruise ship at the quay: a long white hull, decks stepping up, a funnel. */
  const shipZ = quayZ - 16;
  s.box('white', [0, 4, shipZ], [length * 1.6, 8, 16]);
  s.box('dark', [0, 0.6, shipZ], [length * 1.6 + 0.2, 1.4, 16.2]);
  s.box('white', [-4, 10.5, shipZ], [length * 1.2, 5, 13]);
  s.box('white', [-10, 15, shipZ], [length * 0.7, 4, 11]);
  s.box('lit', [0, 6.2, shipZ + 8.06], [length * 1.5, 0.4, 0.05]);
  s.box('lit', [-4, 11.2, shipZ + 6.56], [length * 1.15, 0.35, 0.05]);
  s.cylinder('dark', [-length * 0.35, 17, shipZ], 2.2, 2.6, 7, 16);
}

/** Under and behind the arch: platforms and the tracks fanning out to the city. */
function tracks(s: Structure, hub: HubDef): void {
  const { length, depth } = hub.hall;
  for (let i = 0; i < 4; i += 1) {
    const x = -length * 0.36 + i * (length * 0.24);
    slab(s, 'concrete', x - 2.4, x + 2.4, -depth - 120, -4, 0.9, 0.9);
    for (const side of [-1, 1]) {
      const tx = x + side * 4.4;
      s.box('dark', [tx, 0.1, -depth / 2 - 60], [2.6, 0.2, depth + 120]);
      for (const r of [-0.72, 0.72])
        s.box('steel', [tx + r, 0.26, -depth / 2 - 60], [0.08, 0.12, depth + 120]);
    }
  }
  /* A train at platform two, its nose under the arch. */
  const tx = -length * 0.12 + 4.4;
  s.box('paint', [tx, 2.1, -depth * 0.6 - 30], [2.9, 3.6, 60]);
  s.box('lit', [tx + 1.47, 2.4, -depth * 0.6 - 30], [0.04, 0.9, 58]);
}

/** The regional airport's apron, its stand lines and a little tower with a lit cab. */
function apron(s: Structure, hub: HubDef): void {
  const { length, depth } = hub.hall;
  slab(s, 'concrete', -length * 1.5, length * 1.5, -depth - 90, -depth, 0.1, 0.3);
  for (const x of [-length * 0.5, 0, length * 0.5]) {
    s.box('hivis', [x, 0.12, -depth - 30], [0.25, 0.03, 50]);
  }
  const tx = length / 2 + 12;
  s.cylinder('cladding', [tx, 0, -depth / 2], 2, 2.4, 16, 16);
  s.cylinder('glass', [tx, 16, -depth / 2], 3.4, 3, 3, 16);
  s.cylinder('roof', [tx, 19, -depth / 2], 0.5, 3.8, 0.8, 16);
}

export function buildHub(hub: HubDef): Structure {
  const s = new Structure();
  hall(s, hub);
  if (hub.roof === 'wave') waveRoof(s, hub);
  else if (hub.roof === 'arch') archRoof(s, hub);
  else pitchedRoof(s, hub);
  canopy(s, hub);
  forecourt(s, hub);
  if (hub.id === 'harbourlight') harbour(s, hub);
  else if (hub.id === 'central') tracks(s, hub);
  else apron(s, hub);
  return s;
}

/** The front glass's height under the roof, where it meets each roof form. */
export function frontGlassHeight(hub: HubDef): number {
  return hub.hall.height;
}
