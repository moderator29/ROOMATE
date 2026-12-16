/**
 * What the towers wear (`TOWER_SIGNAGE`, `TOWER_TENANTS`, `LANDMARK_TOWER`).
 *
 * Every tower is tagged commercial or residential. Commercial towers carry
 * their tenant's lit name on the crown, tall lit banners down the face that
 * looks at the district and, on the hotels, the mall and the towers that
 * close a main street's view, a lit sign standing on the roof. Homes carry
 * only a name plate over the lobby. The district's tallest tower is the
 * landlord's, Keyhole Tower, with a gold ring and gold corner lines.
 *
 * Pure: the same towers give the same signs everywhere, as a `BannerPlan`
 * the banners' own renderer draws.
 */

import { LANDMARK_TOWER, TOWER_SIGNAGE, TOWER_TENANTS, type TowerUse } from '@roomate/content';
import type { Bounds, CityTower, TowerTier } from '@roomate/world';
import type { BannerFace, BannerPiece, BannerPlan } from './bannerPlan.ts';

function hash(text: string): number {
  let h = 2_166_136_261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16_777_619);
  return h >>> 0;
}

/** The main streets' lines, district metres: a ring tower on one closes its view. */
const STREET_LINES = { z: [26, -26], x: [0] } as const;
const CLOSES_VIEW = 45;

/** A ring tower standing at the end of a main street, in the view down it. */
export function closesAStreet(tower: CityTower, bounds: Bounds): boolean {
  if (tower.near) return false;
  const base = tower.tiers[0];
  if (base === undefined) return false;
  const cx = (base.minX + base.maxX) / 2;
  const cz = (base.minZ + base.maxZ) / 2;
  const outX = cx < bounds.minX || cx > bounds.maxX;
  const outZ = cz < bounds.minZ || cz > bounds.maxZ;
  return (
    (outX && STREET_LINES.z.some((z) => Math.abs(cz - z) < CLOSES_VIEW)) ||
    (outZ && STREET_LINES.x.some((x) => Math.abs(cx - x) < CLOSES_VIEW))
  );
}

/** Commercial or residential, and which: from the facade and a hash of the id. */
export function towerUse(tower: CityTower, bounds: Bounds): TowerUse {
  if (tower.id === LANDMARK_TOWER.towerId) return 'office';
  const roll = hash(`${tower.id}:use`);
  if (!closesAStreet(tower, bounds)) {
    if (tower.facade === 'residential') return 'residential';
    if ((roll % 1000) / 1000 < TOWER_SIGNAGE.residentialShare) return 'residential';
  }
  const total = TOWER_SIGNAGE.uses.reduce((sum, entry) => sum + entry.weight, 0);
  let at = ((roll >>> 10) % 1000) / (1000 / total);
  for (const entry of TOWER_SIGNAGE.uses) {
    at -= entry.weight;
    if (at < 0) return entry.use;
  }
  return 'office';
}

/** The tenant of a tower of this use. */
function tenantOf(tower: CityTower, use: TowerUse): string {
  if (tower.id === LANDMARK_TOWER.towerId) return 'keyhole';
  const mine = TOWER_TENANTS.filter((tenant) => tenant.use === use && tenant.id !== 'keyhole');
  return mine[hash(tower.id) % Math.max(1, mine.length)]?.id ?? 'quillstone';
}

interface Face {
  readonly x: number;
  readonly z: number;
  readonly rotationY: number;
  readonly span: number;
  /** How squarely it looks at the district's centre, -1 to 1. */
  readonly toward: number;
}

function facesOf(tier: TowerTier): readonly Face[] {
  const cx = (tier.minX + tier.maxX) / 2;
  const cz = (tier.minZ + tier.maxZ) / 2;
  const sx = tier.maxX - tier.minX;
  const sz = tier.maxZ - tier.minZ;
  const length = Math.hypot(cx, cz) || 1;
  const look = (nx: number, nz: number): number => -(nx * cx + nz * cz) / length;
  return [
    { x: cx, z: tier.maxZ + 0.15, rotationY: 0, span: sx, toward: look(0, 1) },
    { x: cx, z: tier.minZ - 0.15, rotationY: Math.PI, span: sx, toward: look(0, -1) },
    { x: tier.maxX + 0.15, z: cz, rotationY: Math.PI / 2, span: sz, toward: look(1, 0) },
    { x: tier.minX - 0.15, z: cz, rotationY: -Math.PI / 2, span: sz, toward: look(-1, 0) },
  ];
}

function along(face: Face, by: number, out: number): { x: number; z: number } {
  const nx = Math.sin(face.rotationY);
  const nz = Math.cos(face.rotationY);
  return {
    x: face.x + Math.cos(face.rotationY) * by + nx * out,
    z: face.z - Math.sin(face.rotationY) * by + nz * out,
  };
}

function lit(
  art: string,
  format: BannerFace['format'],
  at: Omit<BannerFace, 'art' | 'format' | 'finish' | 'sway' | 'twoSided'>,
): BannerFace {
  return { art, format, finish: 'lit', sway: 0, twoSided: false, ...at };
}

function keyholeLights(tower: CityTower, pieces: BannerPiece[]): void {
  const k = LANDMARK_TOWER;
  const tiers = tower.tiers.slice(-k.corner.tiers);
  const top = tower.tiers[tower.tiers.length - 1];
  if (top === undefined) return;
  /* The gold ring round the top. */
  const y = top.top - k.ring.below;
  for (const face of facesOf(top)) {
    pieces.push({
      x: face.x + Math.sin(face.rotationY) * 0.05,
      y,
      z: face.z + Math.cos(face.rotationY) * 0.05,
      sx: face.span + 0.3,
      sy: k.ring.thick,
      sz: 0.2,
      rotationY: face.rotationY,
      lit: true,
      colour: k.gold,
    });
  }
  /* Gold lines up the corners of the top tiers. */
  for (const tier of tiers) {
    const cut = tier.chamfer ?? 0;
    const tall = tier.top - tier.base;
    for (const [x, z] of [
      [tier.minX + cut / 2, tier.minZ + cut / 2],
      [tier.maxX - cut / 2, tier.minZ + cut / 2],
      [tier.minX + cut / 2, tier.maxZ - cut / 2],
      [tier.maxX - cut / 2, tier.maxZ - cut / 2],
    ] as const) {
      pieces.push({
        x,
        y: tier.base + tall / 2,
        z,
        sx: k.corner.width + 0.25,
        sy: tall,
        sz: k.corner.width + 0.25,
        rotationY: 0,
        lit: true,
        colour: k.gold,
      });
    }
  }
}

/** Every tower's signs, banners, roof signs and plates. */
export function planTowerSignage(towers: readonly CityTower[], bounds: Bounds): BannerPlan {
  const s = TOWER_SIGNAGE;
  const faces: BannerFace[] = [];
  const pieces: BannerPiece[] = [];
  for (const tower of towers) {
    const top = tower.tiers[tower.tiers.length - 1];
    const base = tower.tiers[0];
    if (top === undefined || base === undefined) continue;
    const use = towerUse(tower, bounds);
    const art = tenantOf(tower, use);
    const ends = closesAStreet(tower, bounds);
    if (use === 'residential') {
      if (!tower.near) continue;
      /* A name plate over the lobby, on the face toward the street. */
      const face = [...facesOf(base)].sort((a, b) => b.toward - a.toward)[0];
      if (face === undefined) continue;
      const at = along(face, 0, s.plate.proud);
      const width = Math.min(s.plate.width, face.span * 0.5);
      faces.push(
        lit(art, 'crown', {
          ...at,
          y: s.plate.y,
          rotationY: face.rotationY,
          width,
          height: width / s.crown.aspect,
        }),
      );
      continue;
    }
    const tier = tower.near ? s.crown.near : s.crown.far;
    const ranked = [...facesOf(top)].sort((a, b) => b.toward - a.toward);
    const crownFaces = tower.near
      ? ranked
      : ranked.slice(0, s.crown.far.faces).filter((f) => f.toward > 0);
    let crownBottom = top.top;
    for (const face of crownFaces) {
      const width = Math.min(tier.max, face.span * tier.share);
      const height = width / s.crown.aspect;
      const y = top.top - tier.under - height / 2;
      crownBottom = Math.min(crownBottom, y - height / 2);
      faces.push(
        lit(art, 'crown', { ...along(face, 0, 0.05), y, rotationY: face.rotationY, width, height }),
      );
    }
    /* Tall banners down the face that looks at the district, near or close in. */
    const near = tower.near || ends || distanceOut(base, bounds) < s.vertical.ring;
    const front = ranked[0];
    if (near && front !== undefined && front.toward > 0) {
      const scale = tower.near ? 1 : 2.6;
      const width = s.vertical.width * scale;
      const topY = crownBottom - 2.5 * scale;
      const height = Math.min(s.vertical.tallest * scale, topY - (base.base + 30));
      if (height > 8) {
        const sides = ends || tower.near ? [1, -1] : [hash(tower.id) % 2 === 0 ? 1 : -1];
        for (const side of sides) {
          const by = side * (front.span / 2 - width / 2 - 1.2 * scale);
          const at = along(front, by, s.vertical.proud);
          faces.push(
            lit(art, 'facade', {
              ...at,
              y: topY - height / 2,
              rotationY: front.rotationY,
              width,
              height,
            }),
          );
          for (const edge of [1, -1]) {
            const e = along(front, by + edge * (width / 2 + s.vertical.edge / 2), s.vertical.proud);
            pieces.push({
              ...e,
              y: topY - height / 2,
              sx: s.vertical.edge * scale,
              sy: height + 0.4,
              sz: s.vertical.edge * scale,
              rotationY: front.rotationY,
              lit: true,
            });
          }
        }
      }
    }
    /* A lit sign on the roof of the hotels, the mall and every tower closing a street. */
    const roofSign =
      (s.rooftop.uses as readonly string[]).includes(use) &&
      (hash(`${tower.id}:roof`) % 100) / 100 < s.rooftop.share;
    if ((roofSign || ends) && front !== undefined && tower.id !== LANDMARK_TOWER.towerId) {
      const width = Math.min(s.rooftop.max * (tower.near ? 1 : 2.2), front.span * 0.85);
      const height = width / s.crown.aspect;
      const at = along(front, 0, -1.2);
      const y = top.top + s.rooftop.lift + height / 2;
      faces.push(lit(art, 'crown', { ...at, y, rotationY: front.rotationY, width, height }));
      const back = along(front, 0, -1.45);
      pieces.push({
        ...back,
        y,
        sx: width + 0.2,
        sy: height + 0.2,
        sz: 0.3,
        rotationY: front.rotationY,
        lit: false,
      });
      for (const side of [-0.35, 0.35]) {
        const leg = along(front, width * side, -1.45);
        pieces.push({
          ...leg,
          y: top.top + (s.rooftop.lift + height) / 2,
          sx: 0.3,
          sy: s.rooftop.lift + height,
          sz: 0.3,
          rotationY: front.rotationY,
          lit: false,
        });
      }
    }
    if (tower.id === LANDMARK_TOWER.towerId) keyholeLights(tower, pieces);
  }
  return { faces, pieces, wires: [] };
}

function distanceOut(tier: TowerTier, bounds: Bounds): number {
  const cx = (tier.minX + tier.maxX) / 2;
  const cz = (tier.minZ + tier.maxZ) / 2;
  const dx = Math.max(bounds.minX - cx, 0, cx - bounds.maxX);
  const dz = Math.max(bounds.minZ - cz, 0, cz - bounds.maxZ);
  return Math.hypot(dx, dz);
}
