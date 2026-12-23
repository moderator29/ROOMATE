import { describe, expect, it } from 'vitest';
import {
  INTERIOR_STYLES,
  KIT_COLOURS,
  styleSwap,
  swapColour,
  type InteriorObjectDef,
  type ObjectKind,
  type ObjectLook,
} from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';
import { interiorSwap } from './swap.ts';

const piece = (
  kind: ObjectKind,
  size: readonly [number, number, number],
  elevation = 0,
  look?: ObjectLook,
): InteriorObjectDef => ({
  id: `${kind}-${look ?? String(elevation)}`,
  kind,
  room: 'living',
  x: 0,
  z: 0,
  width: size[0],
  depth: size[1],
  height: size[2],
  elevation,
  rotation: 0,
  solid: true,
  ...(look === undefined ? {} : { look }),
});

/** Every kit piece a home lane can place, at a size it would. */
const PIECES: readonly InteriorObjectDef[] = [
  piece('curtains', [2.4, 0.12, 2.6], 0.05),
  piece('cable', [0.6, 0.06, 0.01], 0.75),
  piece('charger', [0.2, 0.15, 0.03], 0.75),
  piece('towel', [0.5, 0.1, 0.5], 1.1),
  piece('towel', [0.35, 0.3, 0.15], 0.4),
  piece('throw', [0.6, 0.4, 0.5], 0.3),
  piece('floor-lamp', [0.4, 0.4, 1.55]),
  piece('floating-stair', [0.95, 3.6, 2.9]),
  piece('pool-edge', [3, 7, 0.04]),
  piece('glass-balustrade', [3, 0.08, 1.05]),
  piece('towel-rail', [0.5, 0.08, 0.9], 0.3),
  piece('sofa', [1.6, 0.95, 0.8], 0, 'modern'),
  piece('sofa', [2.3, 0.95, 0.8], 0, 'modern'),
  piece('sofa', [2.8, 1.9, 0.8], 0, 'corner'),
  piece('bed', [1.6, 2.1, 0.6], 0, 'modern'),
  piece('counter', [2.4, 0.62, 0.9], 0, 'modern'),
  piece('counter', [2.2, 1.0, 0.9], 0, 'island'),
  piece('cooker', [0.6, 0.62, 0.9], 0, 'modern'),
  piece('sink', [0.9, 0.62, 0.9], 0, 'modern'),
  piece('fridge', [0.6, 0.65, 2.0], 0, 'modern'),
  piece('basin', [0.8, 0.46, 0.9], 0, 'modern'),
  piece('toilet', [0.4, 0.56, 0.5], 0, 'modern'),
  piece('shower', [1.2, 0.9, 2.1], 0, 'modern'),
  piece('shower', [1.7, 0.75, 0.56], 0, 'bath'),
];

const KIT = new Set<string>(Object.values(KIT_COLOURS));

describe('the kit pieces', () => {
  for (const object of PIECES) {
    it(`builds ${object.id} from the kit's palette`, () => {
      const parts = BUILDERS[object.kind](object);
      expect(parts.length).toBeGreaterThan(0);
      for (const part of parts) {
        expect(KIT.has(part.colour), `${object.id} uses ${part.colour}`).toBe(true);
        for (const axis of [0, 1, 2] as const) {
          expect(Number.isFinite(part.at[axis])).toBe(true);
        }
      }
    });
  }

  it('keeps the modern fridge door on its hinge for the animator', () => {
    const fridge = PIECES.find((o) => o.id === 'fridge-modern');
    if (!fridge) throw new Error('no modern fridge');
    const door = BUILDERS.fridge(fridge).filter((p) => p.node === 'door');
    expect(door.length).toBeGreaterThan(0);
    expect(door[0]?.pivot?.[0]).toBeCloseTo(-fridge.width / 2, 5);
  });

  it('draws the house build when no look is asked for', () => {
    const house = piece('sofa', [2.3, 0.95, 0.8]);
    const modern = piece('sofa', [2.3, 0.95, 0.8], 0, 'modern');
    expect(BUILDERS.sofa(house)).not.toEqual(BUILDERS.sofa(modern));
  });
});

describe('the material swap', () => {
  it('swaps a colour it names and leaves the rest', () => {
    const swap = { [KIT_COLOURS.curtain]: '#123456' };
    expect(swapColour(swap, KIT_COLOURS.curtain)).toBe('#123456');
    expect(swapColour(swap, KIT_COLOURS.towel)).toBe(KIT_COLOURS.towel);
  });

  it("recolours a style's frames, curtains and metal", () => {
    const style = INTERIOR_STYLES.clinical;
    const swap = styleSwap(style);
    expect(swap[KIT_COLOURS.curtain]).toBe(style.curtain);
    expect(swap[KIT_COLOURS.metal]).toBe(style.metal);
    expect(interiorSwap('the-mend', 'clinical')).toEqual(swap);
  });

  it('swaps nothing for an interior that is not on the kit', () => {
    expect(interiorSwap('number-14', undefined)).toEqual({});
  });
});
