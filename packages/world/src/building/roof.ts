/**
 * Roofs and what stands on them.
 *
 * Every roof in the kit is flat: image 2's roofline is a thin dark coping
 * over the cladding, and a tower's is a parapet with plant, tanks, a lift
 * overrun and a mast behind it. The rooftop is what makes a skyline read as
 * a city rather than a row of boxes, so the big items survive to the middle
 * level of detail and the mast and overrun survive even to the far one.
 */

import {
  OPENING,
  volumeTop,
  type FaceSide,
  type KitTier,
  type RooftopItem,
  type VolumeDef,
} from '@roomate/content';
import { type PartSink } from './sink.js';
import type { LocalRecords } from './records.js';

const T = OPENING.wall;
const COPING = 0.16;
const OVER = 0.03;

/** The roof slab, the parapet and its coping, a terrace's balustrade. */
export function emitRoof(sink: PartSink, volume: VolumeDef, tier: KitTier): void {
  const { x, z, width, depth, roof } = volume;
  const x1 = x + width;
  const z1 = z + depth;
  const top = volumeTop(volume);
  /* A car-park roof is a deck to park on, cut for its ramps by the car park's
     own slabs; its parapet is the full upstand. */
  if (roof.type === 'vault') {
    emitVault(sink, volume, tier);
    return;
  }
  if (roof.type === 'gable') {
    emitGable(sink, volume, tier);
    return;
  }
  if (roof.type !== 'deck')
    sink.span('concrete-grey', x + T, x1 - T, top - 0.22, top, z + T, z1 - T);

  if (roof.type === 'overhang') {
    const o = roof.overhang ?? 0.6;
    const t = roof.fascia ?? 0.26;
    sink.span(roof.coping, x - o, x1 + o, top + 0.04, top + t, z - o, z1 + o);
    sink.span(
      roof.soffit ?? roof.coping,
      x - o + 0.02,
      x1 + o - 0.02,
      top,
      top + 0.04,
      z - o + 0.02,
      z1 + o - 0.02,
    );
    if (o > 1.2 && tier === 'near') {
      /* Downlights in the soffit, a ring of them round the house. */
      const ring = (ax: number, az: number): void =>
        sink.cylinder('lamp', ax, top - 0.01, az, 0.07, 0.02, { segments: 8, under: true });
      for (let lx = x + 1; lx < x1 - 0.5; lx += 2.4) {
        ring(lx, z1 + o / 2);
        ring(lx, z - o / 2);
      }
      for (let lz = z + 1; lz < z1 - 0.5; lz += 2.4) {
        ring(x - o / 2, lz);
        ring(x1 + o / 2, lz);
      }
    }
    return;
  }

  const glassSides = new Set<FaceSide>(roof.type === 'terrace' ? (roof.balustrade ?? []) : []);
  const parapetTop = top + roof.parapet;
  const wallTop = Math.max(top, parapetTop - COPING);
  const edge = (side: FaceSide): void => {
    const glazed = glassSides.has(side);
    const upTo = glazed ? top + 0.1 : wallTop;
    const capTop = glazed ? top + 0.14 : parapetTop;
    const cap = glazed ? 'metal-black' : roof.coping;
    switch (side) {
      case 'front':
        sink.span(volume.finish, x, x1, top, upTo, z1 - T, z1);
        sink.span(cap, x - OVER, x1 + OVER, upTo, capTop, z1 - T, z1 + OVER);
        break;
      case 'back':
        sink.span(volume.finish, x, x1, top, upTo, z, z + T);
        sink.span(cap, x - OVER, x1 + OVER, upTo, capTop, z - OVER, z + T);
        break;
      case 'left':
        sink.span(volume.finish, x, x + T, top, upTo, z + T, z1 - T);
        sink.span(cap, x - OVER, x + T, upTo, capTop, z + T, z1 - T);
        break;
      case 'right':
        sink.span(volume.finish, x1 - T, x1, top, upTo, z + T, z1 - T);
        sink.span(cap, x1 - T, x1 + OVER, upTo, capTop, z + T, z1 - T);
        break;
    }
    if (glazed) balustradeOn(sink, volume, side, top + 0.14, top + OPENING.balustrade, tier);
  };
  (['front', 'back', 'left', 'right'] as const).forEach(edge);

  if (roof.type === 'terrace') {
    sink.span('deck-timber', x + T, x1 - T, top, top + 0.06, z + T, z1 - T);
  }
  if (roof.frame !== undefined) emitFrame(sink, volume, roof.frame, tier);
}

/**
 * A pitched roof: the walls' own finish carried up into a gable at each end,
 * a thin dark roof in two slopes over it with its eaves past the walls, and
 * a ridge cap. The ceiling slab stays, so the storey below is closed.
 */
export function emitGable(sink: PartSink, volume: VolumeDef, tier: KitTier): void {
  const { x, z, width, depth, roof } = volume;
  const top = volumeTop(volume);
  const pitch = ((roof.pitch ?? 30) * Math.PI) / 180;
  const alongX = (roof.ridge ?? 'x') === 'x';
  const span = alongX ? depth : width;
  const length = alongX ? width : depth;
  const eaves = roof.overhang ?? 0.45;
  const verge = Math.min(0.35, eaves);
  const rise = (span / 2) * Math.tan(pitch);
  const cx = x + width / 2;
  const cz = z + depth / 2;
  /* The roof's own frame: u along the ridge, v across it, down each slope. */
  const rot = alongX ? 0 : Math.PI / 2;
  const at = (v: number): { x: number; z: number } => ({
    x: cx + v * Math.sin(rot),
    z: cz + v * Math.cos(rot),
  });
  const cover = roof.cover ?? roof.coping;

  if (tier !== 'far')
    sink.span('concrete-grey', x + T, x + width - T, top - 0.22, top, z + T, z + depth - T);
  sink.prism(volume.finish, cx, top, cz, span, rise, length, rot + Math.PI / 2);

  const thick = 0.16;
  const slopeLength = (span / 2 + eaves) / Math.cos(pitch);
  for (const side of [1, -1] as const) {
    /* The middle of the slope's pitch line, lifted half the roof's thickness off it. */
    const run = (span / 2 + eaves) / 2;
    const v = side * (run + (thick / 2) * Math.sin(pitch));
    const y = top + rise - run * Math.tan(pitch) + (thick / 2) * Math.cos(pitch);
    const centre = at(v);
    sink.box(
      cover,
      centre.x,
      y,
      centre.z,
      length + verge * 2,
      thick,
      slopeLength,
      rot,
      side * pitch,
    );
  }
  if (tier === 'far') return;
  /* The ridge cap and a gutter along each eave. */
  const ridge = at(0);
  sink.box(cover, ridge.x, top + rise + thick * 0.9, ridge.z, length + verge * 2, 0.08, 0.26, rot);
  for (const side of [1, -1] as const) {
    const edge = at(side * (span / 2 + eaves - 0.04));
    const y = top + rise - (span / 2 + eaves) * Math.tan(pitch) - 0.02;
    sink.box('metal-black', edge.x, y, edge.z, length + verge * 2, 0.12, 0.12, rot);
  }
}

/** The deep frame round a front face: roof band, cheeks, timber soffit and downlights, a floor. */
function emitFrame(
  sink: PartSink,
  volume: VolumeDef,
  frame: NonNullable<VolumeDef['roof']['frame']>,
  tier: KitTier,
): void {
  const { x, z, width, depth, base, finish } = volume;
  const x1 = x + width;
  const z1 = z + depth;
  const top = volumeTop(volume) + volume.roof.parapet;
  const p = frame.projection;
  const cheek = 0.45;
  sink.span(finish, x, x1, top - frame.band, top, z1, z1 + p);
  sink.span(volume.roof.coping, x - OVER, x1 + OVER, top, top + 0.05, z1, z1 + p + OVER);
  sink.span(finish, x, x + cheek, base - (frame.floor ? 0.35 : 0), top - frame.band, z1, z1 + p);
  sink.span(finish, x1 - cheek, x1, base - (frame.floor ? 0.35 : 0), top - frame.band, z1, z1 + p);
  const soffit = top - frame.band;
  sink.span(frame.soffit, x + cheek, x1 - cheek, soffit - 0.04, soffit, z1, z1 + p);
  if (tier === 'near') {
    for (let lx = x + cheek + 1.2; lx < x1 - cheek - 0.6; lx += 2.4) {
      for (const lz of [z1 + p * 0.3, z1 + p * 0.72]) {
        sink.cylinder('lamp', lx, soffit - 0.05, lz, 0.07, 0.02, { segments: 8, under: true });
      }
    }
  }
  if (!frame.floor) return;
  sink.span(finish, x + cheek, x1 - cheek, base - 0.35, base, z1, z1 + p);
  sink.span('deck-timber', x + cheek, x1 - cheek, base, base + 0.04, z1, z1 + p - 0.1);
  sink.quad(
    'glass',
    (x + x1) / 2,
    base + OPENING.balustrade / 2 + 0.04,
    z1 + p - 0.06,
    width - cheek * 2,
    OPENING.balustrade,
    0,
  );
  if (tier === 'near')
    sink.span(
      'steel',
      x + cheek,
      x1 - cheek,
      base + OPENING.balustrade + 0.02,
      base + OPENING.balustrade + 0.07,
      z1 + p - 0.09,
      z1 + p - 0.03,
    );
}

/** Segments across a vault, by tier. */
const VAULT_SEGMENTS: Readonly<Record<KitTier, number>> = { near: 28, mid: 14, far: 8 };

/**
 * A metal vault across the volume's width: a run of flat strips on an arc,
 * each one a box turned to run the roof's length and tilted to its slope;
 * standing seams on the strip edges near to; the crown glazed; the gables
 * filled with glass under the arc, between black mullions.
 */
export function emitVault(sink: PartSink, volume: VolumeDef, tier: KitTier): void {
  const vault = volume.roof.vault ?? { rise: volume.width / 6, eaves: 1, canopy: 2, glazed: 0.15 };
  const { x, z, width, depth } = volume;
  const top = volumeTop(volume);
  const span = width + vault.eaves * 2;
  const radius = (span * span) / 4 / (2 * vault.rise) + vault.rise / 2;
  const cx = x + width / 2;
  const cy = top + vault.rise - radius;
  const theta0 = Math.asin(Math.min(1, span / 2 / radius));
  const count = VAULT_SEGMENTS[tier];
  const length = depth + vault.canopy + vault.eaves;
  /* The roof runs from a little behind the back wall to the canopy's tip in front. */
  const zMid = z - vault.eaves + length / 2;
  const thick = 0.35;
  const at = (theta: number): { px: number; py: number } => ({
    px: cx + radius * Math.sin(theta),
    py: cy + radius * Math.cos(theta),
  });
  for (let i = 0; i < count; i += 1) {
    const ta = -theta0 + (2 * theta0 * i) / count;
    const tb = -theta0 + (2 * theta0 * (i + 1)) / count;
    const a = at(ta);
    const b = at(tb);
    const chord = Math.hypot(b.px - a.px, b.py - a.py);
    const slope = Math.atan2(b.py - a.py, b.px - a.px);
    const mid = (ta + tb) / 2;
    const glazed = Math.abs(mid) < theta0 * vault.glazed;
    const px = (a.px + b.px) / 2;
    const py = (a.py + b.py) / 2 - thick / 2;
    sink.box(
      glazed ? 'glass-dark' : 'metal-pale',
      px,
      py,
      zMid,
      length,
      thick,
      chord + 0.02,
      Math.PI / 2,
      -slope,
    );
    if (tier === 'near' && !glazed) {
      sink.box('steel', a.px, a.py + 0.05, zMid, length, 0.1, 0.08, Math.PI / 2, -slope);
    }
    if (tier === 'far') continue;
    /* The gables: glass under this strip of arc, where it is over the walls. */
    const g0 = Math.max(a.px, x);
    const g1 = Math.min(b.px, x + width);
    if (g1 - g0 > 0.05) {
      const ga = at(Math.asin(Math.max(-1, Math.min(1, (g0 - cx) / radius)))).py;
      const gb = at(Math.asin(Math.max(-1, Math.min(1, (g1 - cx) / radius)))).py;
      const h = Math.min(ga, gb) - thick - top;
      if (h > 0.1) {
        sink.quad('glass-dark', (g0 + g1) / 2, top + h / 2, z + depth - 0.2, g1 - g0, h, 0);
        sink.quad('glass-dark', (g0 + g1) / 2, top + h / 2, z + 0.2, g1 - g0, h, Math.PI);
        sink.span(
          'metal-black',
          g0 - 0.06,
          g0 + 0.06,
          top,
          top + h,
          z + depth - 0.3,
          z + depth - 0.1,
        );
      }
    }
  }
  /* A clerestory along both sides, from the wall top up under the eaves. */
  const side = at(Math.asin(Math.min(1, width / 2 / radius))).py - thick - top;
  if (side > 0.1 && tier !== 'far') {
    sink.quad('glass-dark', x + 0.15, top + side / 2, z + depth / 2, depth, side, -Math.PI / 2);
    sink.quad(
      'glass-dark',
      x + width - 0.15,
      top + side / 2,
      z + depth / 2,
      depth,
      side,
      Math.PI / 2,
    );
  } else if (side > 0.1) {
    sink.span('glass-dark', x, x + 0.2, top, top + side, z, z + depth);
    sink.span('glass-dark', x + width - 0.2, x + width, top, top + side, z, z + depth);
  }
  /* The eaves' edge beam at the back. */
  sink.span(
    'metal-black',
    x - vault.eaves,
    x + width + vault.eaves,
    top - 0.1,
    top + 0.2,
    z - vault.eaves,
    z - vault.eaves + 0.3,
  );
  if (tier !== 'far') {
    /* Raking struts under the canopy, from the gable to the roof's edge. */
    for (let i = 1; i < 6; i += 1) {
      const sx = x + (width * i) / 6;
      const sy = at(Math.asin(Math.max(-1, Math.min(1, (sx - cx) / radius)))).py - thick;
      sink.span(
        'steel',
        sx - 0.15,
        sx + 0.15,
        sy - 0.4,
        sy,
        z + depth,
        z + depth + vault.canopy - 0.4,
      );
    }
  }
}

function balustradeOn(
  sink: PartSink,
  volume: VolumeDef,
  side: FaceSide,
  y0: number,
  y1: number,
  tier: KitTier,
): void {
  const inset = 0.12;
  const { x, z, width, depth } = volume;
  const runs: Record<FaceSide, { cx: number; cz: number; length: number; theta: number }> = {
    front: { cx: x + width / 2, cz: z + depth - inset, length: width - 0.1, theta: 0 },
    back: { cx: x + width / 2, cz: z + inset, length: width - 0.1, theta: Math.PI },
    left: { cx: x + inset, cz: z + depth / 2, length: depth - 0.1, theta: -Math.PI / 2 },
    right: { cx: x + width - inset, cz: z + depth / 2, length: depth - 0.1, theta: Math.PI / 2 },
  };
  const run = runs[side];
  sink.quad('glass', run.cx, (y0 + y1) / 2, run.cz, run.length, y1 - y0, run.theta);
  if (tier !== 'near') return;
  sink.box('steel', run.cx, y1 + 0.025, run.cz, run.length, 0.05, 0.06, run.theta);
}

/** Defaults per kind: width, depth, height. */
const ITEM_SIZE: Readonly<Record<RooftopItem['kind'], readonly [number, number, number]>> = {
  plant: [3, 2, 1.6],
  tank: [1.8, 1.8, 2.2],
  solar: [4, 3, 0.9],
  'lift-overrun': [2.6, 2.8, 3.2],
  antenna: [0.6, 0.6, 8],
  skylight: [1.4, 1.0, 0.3],
  'ac-unit': [0.95, 0.4, 0.7],
  cradle: [2, 1.2, 1.4],
  vent: [0.3, 0.3, 0.8],
  'lamp-post': [0.3, 0.3, 5],
  pergola: [4, 3, 2.6],
  planter: [3, 1, 0.5],
  lounger: [0.7, 1.9, 0.35],
  pool: [10, 4, 0.6],
};

/** Which items still stand at each level of detail. */
function keeps(kind: RooftopItem['kind'], tier: KitTier): boolean {
  if (tier === 'near') return true;
  if (tier === 'mid')
    return kind !== 'vent' && kind !== 'ac-unit' && kind !== 'skylight' && kind !== 'lounger';
  return kind === 'lift-overrun' || kind === 'antenna';
}

export function emitRooftop(
  sink: PartSink,
  records: LocalRecords,
  volume: VolumeDef,
  tier: KitTier,
): void {
  const top = volumeTop(volume) + (volume.roof.type === 'terrace' ? 0.06 : 0);
  /* Nothing stands on a pitched roof. */
  if (volume.roof.type === 'gable') return;
  for (const item of volume.roof.items ?? []) {
    const [dw, dd, dh] = ITEM_SIZE[item.kind];
    const w = item.width ?? dw;
    const d = item.depth ?? dd;
    const h = item.height ?? dh;
    const count = item.count ?? 1;
    for (let i = 0; i < count; i += 1) {
      const cx = item.x + (i - (count - 1) / 2) * (w + 0.6);
      /* A planter is a planting slot at every tier, drawn or not. */
      if (item.kind === 'planter') {
        records.planting.push({
          x0: cx - w / 2,
          x1: cx + w / 2,
          z0: item.z - d / 2,
          z1: item.z + d / 2,
          y: top + h,
          kind: 'planter',
        });
      }
      if (!keeps(item.kind, tier)) continue;
      /* Up on the roof: not a ground collider. The volume under it already is one. */
      emitItem(sink, item.kind, cx, top, item.z, w, d, h, tier);
    }
  }
}

function emitItem(
  sink: PartSink,
  kind: RooftopItem['kind'],
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  tier: KitTier,
): void {
  const near = tier === 'near';
  switch (kind) {
    case 'plant': {
      sink.box('concrete-grey', x, y + 0.08, z, w + 0.3, 0.16, d + 0.3);
      sink.box('metal-graphite', x, y + 0.16 + h / 2, z, w, h, d);
      if (!near) return;
      sink.box('metal-black', x, y + 0.16 + h + 0.03, z, w - 0.2, 0.06, d - 0.2);
      sink.cylinder('metal-black', x - w / 4, y + 0.16 + h + 0.12, z, Math.min(0.45, d / 3), 0.12);
      sink.cylinder('metal-black', x + w / 4, y + 0.16 + h + 0.12, z, Math.min(0.45, d / 3), 0.12);
      for (let i = 1; i < 6; i += 1) {
        const ly = y + 0.16 + (h * i) / 6;
        sink.box('metal-black', x, ly, z + d / 2 + 0.01, w - 0.3, 0.03, 0.02);
      }
      return;
    }
    case 'tank':
      sink.box('concrete-grey', x, y + 0.15, z, w + 0.2, 0.3, d + 0.2);
      sink.cylinder('steel', x, y + 0.3 + h / 2, z, w / 2, h);
      if (near) sink.cylinder('metal-graphite', x, y + 0.3 + h + 0.05, z, w / 2 - 0.05, 0.1);
      return;
    case 'solar': {
      const rows = Math.max(1, Math.floor(d / 1.6));
      for (let r = 0; r < rows; r += 1) {
        const rz = z - d / 2 + 0.8 + r * 1.6;
        sink.box('spandrel', x, y + 0.55, rz, w, 0.05, 1.1, 0, -0.35);
        if (!near) continue;
        sink.box('steel', x, y + 0.55, rz, w + 0.04, 0.07, 1.14, 0, -0.35);
        sink.box('steel', x - w / 2 + 0.2, y + 0.3, rz - 0.3, 0.05, 0.5, 0.05);
        sink.box('steel', x + w / 2 - 0.2, y + 0.3, rz - 0.3, 0.05, 0.5, 0.05);
      }
      return;
    }
    case 'lift-overrun':
      sink.box('concrete-pale', x, y + h / 2, z, w, h, d);
      sink.box('metal-black', x, y + h + 0.06, z, w + 0.06, 0.12, d + 0.06);
      if (near) sink.box('metal-black', x, y + 1.05, z + d / 2 + 0.03, 0.95, 2.1, 0.06);
      return;
    case 'antenna':
      sink.box('steel', x, y + 0.15, z, w, 0.3, d);
      sink.cylinder('steel', x, y + 0.3 + h / 2, z, 0.07, h);
      sink.cylinder('lamp', x, y + 0.3 + h + 0.1, z, 0.09, 0.2);
      if (!near) return;
      for (const t of [0.45, 0.7]) {
        sink.box('steel', x, y + 0.3 + h * t, z, 1.4, 0.05, 0.05);
      }
      return;
    case 'skylight':
      sink.box('metal-black', x, y + h / 2, z, w, h, d);
      sink.quad('glass', x, y + h + 0.005, z, w - 0.1, d - 0.1, 0, -Math.PI / 2);
      return;
    case 'ac-unit':
      sink.box('render-white', x, y + h / 2 + 0.1, z, w, h, d);
      sink.box('metal-black', x, y + h + 0.11, z, w - 0.1, 0.02, d - 0.1);
      sink.box('metal-graphite', x, y + 0.05, z, w + 0.1, 0.1, d + 0.1);
      return;
    case 'cradle':
      sink.box('steel', x, y + h / 2, z, w, h, d);
      sink.box('steel', x, y + h + 0.1, z + d, 0.2, 0.2, d * 2.4);
      return;
    case 'vent':
      sink.cylinder('steel', x, y + h / 2, z, w / 2, h);
      sink.cylinder('steel', x, y + h + 0.04, z, w / 2 + 0.08, 0.08);
      return;
    case 'lamp-post':
      sink.cylinder('metal-graphite', x, y + h / 2, z, 0.07, h);
      sink.box('metal-graphite', x, y + h, z + 0.4, 0.1, 0.08, 0.8);
      sink.box('lamp', x, y + h - 0.06, z + 0.7, 0.22, 0.05, 0.4);
      return;
    case 'pergola': {
      /* Four posts, two beams and a run of slats: shade over a roof terrace. */
      for (const [px, pz] of [
        [x - w / 2 + 0.1, z - d / 2 + 0.1],
        [x + w / 2 - 0.1, z - d / 2 + 0.1],
        [x - w / 2 + 0.1, z + d / 2 - 0.1],
        [x + w / 2 - 0.1, z + d / 2 - 0.1],
      ] as const) {
        sink.box('metal-black', px, y + h / 2, pz, 0.12, h, 0.12);
      }
      sink.box('metal-black', x, y + h - 0.09, z - d / 2 + 0.1, w, 0.18, 0.1);
      sink.box('metal-black', x, y + h - 0.09, z + d / 2 - 0.1, w, 0.18, 0.1);
      if (!near) {
        sink.box('timber-honey', x, y + h + 0.03, z, w, 0.06, d);
        return;
      }
      for (let sx = x - w / 2 + 0.15; sx < x + w / 2 - 0.05; sx += 0.28) {
        sink.box('timber-honey', sx, y + h + 0.05, z, 0.07, 0.1, d + 0.2);
      }
      return;
    }
    case 'planter':
      sink.box('render-white', x, y + h / 2, z, w, h, d);
      sink.box('hedge', x, y + h + 0.12, z, w - 0.16, 0.28, d - 0.16);
      if (near) sink.blob('foliage', x - w * 0.25, y + h + 0.45, z, 0.35, 0.45, 0.35);
      return;
    case 'pool': {
      /* A raised pool on a roof deck: stone rim, glass edge to the view, water at the brim. */
      const rim = 0.3;
      sink.box('stone-pale', x, y + h / 2, z - d / 2 + rim / 2, w, h, rim);
      sink.box('stone-pale', x - w / 2 + rim / 2, y + h / 2, z, rim, h, d - rim * 2);
      sink.box('stone-pale', x + w / 2 - rim / 2, y + h / 2, z, rim, h, d - rim * 2);
      sink.quad('glass-dark', x, y + h / 2, z + d / 2 - 0.05, w, h, 0);
      sink.box('stone-pale', x, y + 0.05, z, w - rim * 2, 0.1, d - rim * 2);
      sink.quad('water', x, y + h - 0.06, z, w - rim * 2, d - rim, 0, -Math.PI / 2);
      return;
    }
    case 'lounger':
      sink.box('render-white', x, y + 0.16, z, w, 0.06, d);
      sink.box('render-white', x, y + 0.36, z - d / 2 + 0.25, w, 0.06, 0.5, 0, 0.7);
      sink.box('metal-graphite', x, y + 0.07, z, w - 0.1, 0.14, d - 0.2);
      return;
  }
}
