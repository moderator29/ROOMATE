import { describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  HOME_PROPS,
  KIT_COLOURS,
  PALETTE,
  PROPS,
  FLOOR,
  WALL_TRIM,
  type ObjectDef,
} from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';
import { CANVAS_COUNT, canvasIndexFor } from './kinds/walls.ts';

const build = (id: string) => {
  const object = FLAT_3B.objects.find((o) => o.id === id);
  if (!object) throw new Error(`no object ${id}`);
  return { object, parts: BUILDERS[object.kind](object) };
};

const nodesOf = (parts: ReturnType<(typeof BUILDERS)['fridge']>) =>
  new Set(parts.flatMap((p) => (p.node ? [p.node] : [])));

describe('pictures on the wall', () => {
  it('hangs every canvas somewhere in the flat', () => {
    const hung = new Set(
      FLAT_3B.objects.filter((o) => o.kind === 'picture').map((o) => canvasIndexFor(o.id)),
    );
    for (let i = 0; i < CANVAS_COUNT; i += 1) {
      expect(hung.has(i), `canvas ${String(i)} is painted by nothing in the flat`).toBe(true);
    }
  });
});

describe('prop builders', () => {
  it('has a builder for every kind the flat uses', () => {
    for (const object of FLAT_3B.objects) {
      expect(BUILDERS[object.kind], `${object.kind} has no builder`).toBeTypeOf('function');
      expect(BUILDERS[object.kind](object).length, `${object.id} builds nothing`).toBeGreaterThan(
        0,
      );
    }
  });

  it('exposes the moving parts other systems animate', () => {
    expect(nodesOf(build('fridge').parts)).toContain('door');
    expect(nodesOf(build('washer').parts)).toContain('door');
    // The one door a raccoon walks through, and the last one to get a node.
    expect(nodesOf(build('door-front').parts)).toContain('door');
    expect(nodesOf(build('tv').parts)).toContain('screen');
    expect(nodesOf(build('lamp').parts)).toContain('light');
  });

  it('hinges a door on its own edge, not on the middle of the cabinet', () => {
    const { object, parts } = build('fridge');
    const door = parts.find((p) => p.node === 'door');
    expect(door?.pivot).toBeDefined();
    expect(door?.pivot?.[0]).toBeCloseTo(-object.width / 2, 5);
    expect(door?.pivot?.[2]).toBeCloseTo(object.depth / 2, 5);
  });

  it('hinges the front door on the edge away from its handle', () => {
    const { object, parts } = build('door-front');
    // This leaf is thin in x and wide in z, so its hinge is an edge in z.
    for (const part of parts.filter((p) => p.node === 'door')) {
      expect(part.pivot?.[2]).toBeCloseTo(-object.depth / 2, 5);
    }
    // Every piece of the leaf swings, handle included.
    expect(parts.every((p) => p.node === 'door')).toBe(true);
  });

  it('paints only with colours from the palette', () => {
    const allowed = new Set<string>([
      ...Object.values(PALETTE),
      ...Object.values(PROPS),
      // The interior kit's own fittings: `interior/kit.ts`.
      ...Object.values(KIT_COLOURS),
      // The home devices' own finishes (fans, wall units): `homes/styles.ts`.
      ...Object.values(HOME_PROPS).flat(),
      FLOOR.boardJoint,
      FLOOR.tileJoint,
      FLOOR.slabSide,
      FLOOR.slabEdge,
      WALL_TRIM.grooveColour,
    ]);
    for (const object of FLAT_3B.objects) {
      for (const part of BUILDERS[object.kind](object)) {
        expect(allowed.has(part.colour), `${object.id} uses ${part.colour}`).toBe(true);
      }
    }
  });

  it('keeps every part inside a sane box around its own object', () => {
    // A prop that reaches far outside its footprint is a prop the collision
    // grid lies about, so the two are kept honest here.
    // A light hung high throws its pool on the floor under it, so it may
    // reach down as far as it hangs.
    const reach = (o: ObjectDef): number =>
      Math.max(o.width, o.depth, o.height) + 1.2 + (o.elevation ?? 0);
    for (const object of FLAT_3B.objects) {
      for (const part of BUILDERS[object.kind](object)) {
        const limit = reach(object);
        for (const axis of [0, 1, 2] as const) {
          expect(
            Math.abs(part.at[axis]),
            `${object.id} has a part ${part.at[axis]} m off centre`,
          ).toBeLessThanOrEqual(limit);
        }
      }
    }
  });
});
