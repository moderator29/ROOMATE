import { describe, expect, it } from 'vitest';
import {
  ATRIUM_PLANTERS,
  MALL_BENCHES,
  MALL_KIOSKS,
  MALL_GALLERY_PLANTER,
  MALL_GALLERY_PLANTERS,
  MALL_INFO_DESK,
  MALL_COLUMN_XS,
  MALL_LEVELS,
  MALL_UNITS,
  MALL_VOID,
  mallLevelY,
  mallTenantById,
  type MallLevelId,
} from '@roomate/content';
import { floorRects } from '../plan.ts';
import { openAt } from '../ShopFronts.tsx';
import { mallCast } from './mallCast.ts';
import { routePlan, routePose, type RoutePose } from './route.ts';
import { sidestep, type Walker } from './sidestep.ts';

const LEVEL_AT = new Map(MALL_LEVELS.map((level) => [level.y, level.id] as const));

function levelAt(y: number): MallLevelId | undefined {
  return LEVEL_AT.get(Math.round(y * 100) / 100);
}

function inside(
  r: { x0: number; x1: number; z0: number; z1: number },
  x: number,
  z: number,
  grow = 0,
): boolean {
  return x > r.x0 - grow && x < r.x1 + grow && z > r.z0 - grow && z < r.z1 + grow;
}

/** Columns stand on the void's edge every 7.5 m, a metre back from it. */
function nearColumn(x: number, z: number): boolean {
  for (const cx of MALL_COLUMN_XS)
    for (const cz of [MALL_VOID.z0 - 1, MALL_VOID.z1 + 1])
      if (Math.hypot(x - cx, z - cz) < 0.6) return true;
  return false;
}

/** Whether a walker can stand here on this level: on the slab, out of the shops, clear of fixtures. */
function walkable(level: MallLevelId, x: number, z: number): boolean {
  if (!floorRects(level).some((r) => inside(r, x, z))) return false;
  if (
    MALL_UNITS.some(
      (u) => u.level === level && u.side !== 'east' && Math.abs(z) > 12 && x > u.x0 && x < u.x1,
    )
  )
    return false;
  if (nearColumn(x, z)) return false;
  const gp = MALL_GALLERY_PLANTER;
  if (
    MALL_GALLERY_PLANTERS.some(
      (p) =>
        p.level === level &&
        Math.abs(x - p.x) < gp.length / 2 + 0.15 &&
        Math.abs(z - p.z) < gp.depth / 2 + 0.15,
    )
  )
    return false;
  if (level === 'g') {
    const desk = MALL_INFO_DESK;
    if (Math.hypot(x - desk.x, z - desk.z) < desk.radius + 0.15) return false;
    if (ATRIUM_PLANTERS.some((p) => inside(p, x, z, 0.15))) return false;
    if (
      MALL_BENCHES.some((b) => Math.abs(x - b.x) < b.length / 2 + 0.2 && Math.abs(z - b.z) < 0.45)
    )
      return false;
    if (MALL_KIOSKS.some((k) => Math.abs(x - k.x) < 1.4 && Math.abs(z - k.z) < 1.0)) return false;
  }
  return true;
}

describe('the mall at one in the afternoon', () => {
  const cast = mallCast(13);

  it('is full: hundreds of people, most of them moving', () => {
    expect(cast.moving.length + cast.still.length).toBeGreaterThan(250);
    expect(cast.moving.length).toBeGreaterThan(120);
  });

  it('walks nobody through a wall, a column, a planter, a bench or the void', () => {
    const pose: RoutePose = { x: 0, y: 0, z: 0, facing: 0, speed: 0, riding: false };
    const bad: string[] = [];
    for (const who of cast.moving) {
      for (let t = 0; t < who.plan.seconds; t += 0.25) {
        routePose(who.plan, t, pose);
        if (pose.riding) continue;
        const level = levelAt(pose.y);
        if (level === undefined) continue;
        if (!walkable(level, pose.x, pose.z)) {
          bad.push(`${who.id} at ${pose.x.toFixed(1)},${pose.z.toFixed(1)} on ${level}`);
          break;
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('has the rota on: a guard, a cleaner with a cart and the information desk', () => {
    const roles = [...cast.moving, ...cast.still].map((who) => who.role);
    expect(roles).toContain('mall-guard');
    expect(roles).toContain('mall-desk');
    expect(cast.moving.some((who) => who.role === 'mall-cleaner' && who.cart)).toBe(true);
  });

  it('puts a cashier in every shop that is open', () => {
    const open = MALL_UNITS.filter((unit) => {
      const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
      return brand !== undefined && openAt(brand, 13 * 60);
    });
    for (const unit of open) {
      expect(
        cast.still.some((who) => who.id.startsWith(`${unit.id}-mall-cashier`)),
        unit.id,
      ).toBe(true);
    }
  });

  it('rides the escalators: some people are on the steps at any moment', () => {
    const pose: RoutePose = { x: 0, y: 0, z: 0, facing: 0, speed: 0, riding: false };
    const riding = cast.moving.filter((who) => {
      routePose(who.plan, 10 + who.offset, pose);
      return pose.riding;
    });
    expect(riding.length).toBeGreaterThan(3);
  });
});

describe('the mall at night', () => {
  it('has no shoppers and no shop or kiosk staff at three in the morning', () => {
    const cast = mallCast(3);
    const trading = new Set(['mall-shopper', 'mall-cashier', 'mall-assistant', 'mall-cook']);
    expect([...cast.moving, ...cast.still].filter((who) => trading.has(who.role))).toEqual([]);
  });
});

describe('a route', () => {
  it('walks, stops and rides by the clock, and wraps round', () => {
    const plan = routePlan(
      [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0, pause: 2, ride: true },
        { x: 2, y: 2, z: 2 },
      ],
      1,
      0.5,
    );
    const pose: RoutePose = { x: 0, y: 0, z: 0, facing: 0, speed: 0, riding: false };
    routePose(plan, 1, pose);
    expect(pose.x).toBeCloseTo(1);
    expect(pose.speed).toBe(1);
    routePose(plan, 3, pose);
    expect(pose.speed).toBe(0);
    expect(pose.riding).toBe(false);
    routePose(plan, 5, pose);
    expect(pose.riding).toBe(true);
    expect(pose.y).toBeGreaterThan(0);
    routePose(plan, plan.seconds + 1, pose);
    expect(pose.x).toBeCloseTo(1);
  });
});

describe('the walkers of Level 1, with their step aside', () => {
  const cast = mallCast(13);
  const floorY = mallLevelY('l1');
  const at = (t: number): { walkers: Walker[]; still: Walker[] } => {
    const pose: RoutePose = { x: 0, y: 0, z: 0, facing: 0, speed: 0, riding: false };
    const walkers: Walker[] = [];
    for (const who of cast.moving) {
      routePose(who.plan, t + who.offset, pose);
      if (pose.riding || Math.abs(pose.y - floorY) > 0.1) continue;
      walkers.push({
        id: who.id,
        x: pose.x,
        z: pose.z,
        floorY,
        facing: pose.facing,
      });
    }
    const still = cast.still
      .filter((who) => Math.abs(who.y - floorY) < 0.1)
      .map(({ id, x, z, facing }) => ({ id, x, z, facing, floorY }));
    return { walkers, still };
  };
  /** Pairs with one inside the other. */
  const overlaps = ({ walkers, still }: ReturnType<typeof at>): number => {
    const all = [...walkers, ...still];
    let pairs = 0;
    walkers.forEach((a, i) =>
      all.slice(i + 1).forEach((b) => {
        if (Math.hypot(a.x - b.x, a.z - b.z) < 0.35) pairs += 1;
      }),
    );
    return pairs;
  };

  it('puts far fewer of them inside one another, and none in a column or the void', () => {
    let before = 0;
    let after = 0;
    const bad: string[] = [];
    for (let t = 0; t < 600; t += 1.7) {
      const now = at(t);
      before += overlaps(now);
      sidestep(now.walkers, now.still);
      after += overlaps(now);
      for (const { id, x, z } of now.walkers)
        if (!walkable('l1', x, z)) bad.push(`${id} at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
    expect(after).toBeLessThan(before / 4);
    expect(bad).toEqual([]);
  });
});
