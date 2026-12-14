import { describe, expect, it } from 'vitest';
import {
  INTERIOR_STYLES,
  KIT_COLOURS,
  styleSwap,
  swapColour,
  type InteriorObjectDef,
  type ObjectKind,
} from '@roomate/content';
import { BUILDERS } from './registry.ts';
import { interiorSwap } from './swap.ts';

const piece = (
  kind: ObjectKind,
  size: readonly [number, number, number],
  elevation = 0,
): InteriorObjectDef => ({
  id: `${kind}-${String(elevation)}`,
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
