/**
 * Where the city's banners hang (`STREET_BANNERS`): pairs on lamp columns in
 * district sequences, a few spans of overhead banners across the Row, tall
 * lit banners down the bigger fronts, lit signs on the lower roofs and the
 * roadside billboards. Pure, so the placement is tested without a renderer
 * (`bannerPlan.test.ts`); the same inputs give the same street everywhere.
 */

import { STREET_BANNERS, bannerArt } from '@roomate/content';
import type { BuildingRecord, Fascia, TowerBox } from '@roomate/world';
import type { StreetlightSpot } from '../road/streetlights.ts';

/** The shape of a banner's face, which is also its cell in the atlas. */
export type BannerFormat = 'pole' | 'hang' | 'facade' | 'board' | 'crown';

export interface BannerFace {
  readonly art: string;
  readonly format: BannerFormat;
  /** Centre of the face, district metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Which way the face looks, radians about y; 0 faces +z. */
  readonly rotationY: number;
  readonly width: number;
  readonly height: number;
  /** Cloth that lamps light, or a panel with its own light behind it. */
  readonly finish: 'fabric' | 'lit';
  /** How far the free bottom edge swings in the wind, metres; 0 is rigid. */
  readonly sway: number;
  /** Printed on both sides: a second face looking the other way. */
  readonly twoSided: boolean;
}

/** A box of metal or of light: brackets, frames, posts, lit edge strips. */
export interface BannerPiece {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly rotationY: number;
  readonly lit: boolean;
  /** A lit piece's colour; the edge light when left out. */
  readonly colour?: string;
}

/** A wire across the street, sagging between two columns. */
export interface BannerWire {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly sag: number;
}

export interface BannerPlan {
  readonly faces: readonly BannerFace[];
  readonly pieces: readonly BannerPiece[];
  readonly wires: readonly BannerWire[];
}

export interface BannerInputs {
  readonly lamps: readonly StreetlightSpot[];
  readonly fascias: readonly Fascia[];
  readonly buildings: readonly BuildingRecord[];
  readonly wall: readonly TowerBox[];
}

/** The lamp column's radius, metres, so a bracket starts at its skin. */
const COLUMN_R = 0.09;

function hash(text: string): number {
  let h = 2_166_136_261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16_777_619);
  return h >>> 0;
}

function pick(sequence: readonly string[], i: number): string {
  return sequence[((i % sequence.length) + sequence.length) % sequence.length] ?? '';
}

const LAMP_SLOT = /^(.*)-(left|right)-(\d+)-lamp$/;

/** A lamp's segment, kerb and place in the street's rhythm, from its id. */
function slotOf(lamp: StreetlightSpot): { segment: string; side: string; index: number } | null {
  const found = LAMP_SLOT.exec(lamp.id);
  if (found === null) return null;
  return { segment: found[1] ?? '', side: found[2] ?? '', index: Number(found[3]) };
}

function poleBanners(
  lamps: readonly StreetlightSpot[],
  faces: BannerFace[],
  pieces: BannerPiece[],
): void {
  const k = STREET_BANNERS.lamp;
  for (const street of k.streets) {
    const mine = lamps
      .map((lamp) => ({ lamp, slot: slotOf(lamp) }))
      .filter((entry) => entry.slot !== null && entry.slot.segment.includes(street.match));
    /* Counted along the street, kerb by kerb, so the rhythm runs through the junctions. */
    const sides = new Map<string, StreetlightSpot[]>();
    for (const { lamp, slot } of mine) {
      if (slot === null) continue;
      const across = Math.round(
        lamp.foot.x * Math.abs(lamp.toRoad.x) + lamp.foot.z * Math.abs(lamp.toRoad.z),
      );
      const key = String(across);
      sides.set(key, [...(sides.get(key) ?? []), lamp]);
    }
    for (const [key, row] of sides) {
      row.sort((a, b) => a.foot.x + a.foot.z - (b.foot.x + b.foot.z));
      row.forEach((lamp, ordinal) => {
        if (ordinal % k.every !== 0) return;
        const step = Math.floor(ordinal / k.every) + (hash(key) % street.sequence.length);
        hangPair(lamp, pick(street.sequence, step), faces, pieces);
      });
    }
  }
}

function hangPair(
  lamp: StreetlightSpot,
  art: string,
  faces: BannerFace[],
  pieces: BannerPiece[],
): void {
  const k = STREET_BANNERS.lamp;
  /* The street runs across the column's arm: the faces look along it. */
  const along = { x: -lamp.toRoad.z, z: lamp.toRoad.x };
  const rotationY = Math.atan2(along.x, along.z);
  const centreY = k.top - k.height / 2;
  for (const side of [1, -1] as const) {
    const out = COLUMN_R + k.gap + k.width / 2;
    const cx = lamp.foot.x + lamp.toRoad.x * out * side;
    const cz = lamp.foot.z + lamp.toRoad.z * out * side;
    faces.push({
      art,
      format: 'pole',
      x: cx,
      y: centreY,
      z: cz,
      rotationY,
      width: k.width,
      height: k.height,
      finish: 'fabric',
      sway: k.sway,
      twoSided: true,
    });
    /* The two arms the banner hangs between, top and bottom. */
    const reach = k.gap + k.width + k.arm;
    const armX = lamp.foot.x + lamp.toRoad.x * (COLUMN_R + reach / 2) * side;
    const armZ = lamp.foot.z + lamp.toRoad.z * (COLUMN_R + reach / 2) * side;
    for (const y of [k.top + 0.03, k.top - k.height - 0.03]) {
      pieces.push({
        x: armX,
        y,
        z: armZ,
        sx: 0.035,
        sy: 0.035,
        sz: reach,
        rotationY: Math.atan2(lamp.toRoad.x, lamp.toRoad.z),
        lit: false,
      });
    }
  }
}

function overheadBanners(
  fascias: readonly Fascia[],
  faces: BannerFace[],
  wires: BannerWire[],
): void {
  const k = STREET_BANNERS.overhead;
  /* Wired from front to front across the Row, above the shop canopies. */
  const south = fascias.filter((f) => f.z > 0 && f.z < k.streetZ).map((f) => f.z);
  const north = fascias.filter((f) => f.z > k.streetZ && f.z < k.streetZ * 2).map((f) => f.z);
  if (south.length === 0 || north.length === 0) return;
  const fromZ = Math.max(...south) + 0.2;
  const toZ = Math.min(...north) - 0.2;
  let panel = 0;
  for (let i = 0; i < k.spans; i += 1) {
    const x = k.fromX + ((k.toX - k.fromX) * i) / Math.max(1, k.spans - 1);
    const from = [x, k.height, fromZ] as const;
    const to = [x, k.height, toZ] as const;
    wires.push({ from, to, sag: k.sag });
    const span = toZ - fromZ;
    for (let p = 0; p < k.perSpan; p += 1) {
      /* Across the street, front to front, clear of the walls. */
      const t = (1 - k.spread) / 2 + (k.spread * (p + 0.5)) / k.perSpan;
      const wireY = k.height - k.sag * 4 * t * (1 - t);
      faces.push({
        art: pick(k.sequence, panel + i),
        format: 'hang',
        x,
        y: wireY - k.drop - k.tall / 2,
        z: fromZ + span * t,
        /* The faces look down the street. */
        rotationY: Math.PI / 2,
        width: Math.min(k.width, (span * k.spread) / k.perSpan - 0.4),
        height: k.tall,
        finish: 'fabric',
        sway: k.sway,
        twoSided: true,
      });
      panel += 1;
    }
  }
}

/** The tallest wall box over a building's footprint, metres: its roof. */
function roofOf(building: BuildingRecord, wall: readonly TowerBox[]): number {
  let top = 0;
  for (const box of wall) {
    if (box.kind !== 'facade') continue;
    if (building.x < box.minX || building.x > box.maxX) continue;
    if (building.z < box.minZ || building.z > box.maxZ) continue;
    top = Math.max(top, box.top);
  }
  return top;
}

function onMainStreet(x: number, z: number): boolean {
  /* The Row, the avenue and the street of nights out: within a pavement of their kerbs. */
  return Math.abs(z - 26) < 16 || Math.abs(x) < 16 || Math.abs(z + 26) < 16;
}

function frontBanners(inputs: BannerInputs, faces: BannerFace[], pieces: BannerPiece[]): void {
  const f = STREET_BANNERS.facade;
  const r = STREET_BANNERS.rooftop;
  const byId = new Map(inputs.buildings.map((building) => [building.id, building]));
  const fronts = [...inputs.fascias]
    .filter((fascia) => onMainStreet(fascia.x, fascia.z))
    .sort((a, b) => a.x - b.x || a.z - b.z);
  let tall = 0;
  let low = 0;
  for (const fascia of fronts) {
    const building = byId.get(fascia.buildingId);
    if (building === undefined) continue;
    const roof = roofOf(building, inputs.wall);
    const nx = Math.sin(fascia.rotationY);
    const nz = Math.cos(fascia.rotationY);
    const ax = Math.cos(fascia.rotationY);
    const az = -Math.sin(fascia.rotationY);
    const frontWidth = fascia.span / 0.7;
    const podium = fascia.y / 0.9;
    if (roof >= f.minTop) {
      tall += 1;
      if (tall % f.every !== 0) continue;
      const bottom = podium + f.above;
      const height = Math.min(f.tallest, roof - 2.5 - bottom);
      if (height < 6) continue;
      const end = hash(building.id) % 2 === 0 ? 1 : -1;
      const along = end * (frontWidth / 2 - f.width / 2 - 0.5);
      const x = fascia.x + ax * along + nx * f.proud;
      const z = fascia.z + az * along + nz * f.proud;
      const y = bottom + height / 2;
      const art = pick(f.sequence, Math.floor(tall / f.every) + (hash(building.id) % 3));
      faces.push({
        art,
        format: 'facade',
        x,
        y,
        z,
        rotationY: fascia.rotationY,
        width: f.width,
        height,
        finish: 'lit',
        sway: 0,
        twoSided: false,
      });
      for (const side of [1, -1] as const) {
        const off = side * (f.width / 2 + f.edge / 2);
        pieces.push({
          x: x + ax * off,
          y,
          z: z + az * off,
          sx: f.edge,
          sy: height + 0.3,
          sz: f.edge,
          rotationY: fascia.rotationY,
          lit: true,
        });
      }
      continue;
    }
    low += 1;
    if (low % r.every !== 0 || roof < 8) continue;
    /* On the roof, set back a little from the front edge, on a steel frame. */
    const depth = building.depth;
    const back = Math.min(2.2, depth * 0.25);
    const front = depth / 2 - back;
    const cx = building.x + nx * front;
    const cz = building.z + nz * front;
    const width = Math.min(r.width, frontWidth * 0.8);
    const tallSign = (width * r.tall) / r.width;
    const signY = roof + r.lift + tallSign / 2;
    faces.push({
      art: pick(r.sequence, Math.floor(low / r.every) + (hash(building.id) % 2)),
      format: 'board',
      x: cx,
      y: signY,
      z: cz,
      rotationY: fascia.rotationY,
      width,
      height: tallSign,
      finish: 'lit',
      sway: 0,
      twoSided: false,
    });
    for (const side of [-0.38, 0.38]) {
      pieces.push({
        x: cx + ax * width * side - nx * 0.25,
        y: roof + (r.lift + tallSign) / 2,
        z: cz + az * width * side - nz * 0.25,
        sx: 0.12,
        sy: r.lift + tallSign,
        sz: 0.12,
        rotationY: fascia.rotationY,
        lit: false,
      });
    }
    /* The frame's back rail, behind the face. */
    pieces.push({
      x: cx - nx * 0.12,
      y: signY,
      z: cz - nz * 0.12,
      sx: width + 0.1,
      sy: tallSign + 0.1,
      sz: 0.14,
      rotationY: fascia.rotationY,
      lit: false,
    });
  }
}

function billboards(faces: BannerFace[], pieces: BannerPiece[]): void {
  for (const board of STREET_BANNERS.billboards) {
    const nx = Math.sin(board.facing);
    const nz = Math.cos(board.facing);
    const ax = Math.cos(board.facing);
    const az = -Math.sin(board.facing);
    const y = board.post + board.tall / 2;
    faces.push({
      art: board.art,
      format: 'board',
      x: board.x + nx * 0.2,
      y,
      z: board.z + nz * 0.2,
      rotationY: board.facing,
      width: board.width,
      height: board.tall,
      finish: 'lit',
      sway: 0,
      twoSided: false,
    });
    /* The cabinet behind the face, and two legs. */
    pieces.push({
      x: board.x,
      y,
      z: board.z,
      sx: board.width + 0.3,
      sy: board.tall + 0.3,
      sz: 0.36,
      rotationY: board.facing,
      lit: false,
    });
    for (const side of [-0.3, 0.3]) {
      pieces.push({
        x: board.x + ax * board.width * side,
        y: board.post / 2,
        z: board.z + az * board.width * side,
        sx: 0.34,
        sy: board.post,
        sz: 0.34,
        rotationY: board.facing,
        lit: false,
      });
    }
  }
}

export function planBanners(inputs: BannerInputs): BannerPlan {
  const faces: BannerFace[] = [];
  const pieces: BannerPiece[] = [];
  const wires: BannerWire[] = [];
  poleBanners(inputs.lamps, faces, pieces);
  overheadBanners(inputs.fascias, faces, wires);
  frontBanners(inputs, faces, pieces);
  billboards(faces, pieces);
  return { faces: faces.filter((face) => bannerArt(face.art) !== undefined), pieces, wires };
}

/** Every art and the formats it is drawn in, once each, in a stable order. */
export function artFormats(
  faces: readonly BannerFace[],
): readonly { readonly art: string; readonly format: BannerFormat }[] {
  const seen = new Set<string>();
  const out: { art: string; format: BannerFormat }[] = [];
  for (const face of faces) {
    const key = `${face.format}:${face.art}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ art: face.art, format: face.format });
  }
  return out.sort((a, b) => a.format.localeCompare(b.format) || a.art.localeCompare(b.art));
}
