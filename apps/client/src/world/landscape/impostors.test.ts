import { describe, expect, it } from 'vitest';
import { impostorCards } from './impostors.ts';
import { lightBothSides } from './windMaterial.ts';

describe('far tree cards', () => {
  const cards = impostorCards(1);
  const position = cards.getAttribute('position');
  const normal = cards.getAttribute('normal');
  /** The normal half way across a card's top or foot, where it meets the other card. */
  const middle = (card: number, a: number, b: number): readonly number[] =>
    (['getX', 'getY', 'getZ'] as const).map(
      (axis) => (normal[axis](card * 4 + a) + normal[axis](card * 4 + b)) / 2,
    );

  it('has no fold: both cards are lit the same where they cross', () => {
    for (const [a, b] of [
      [0, 1],
      [3, 2],
    ] as const) {
      expect(middle(0, a, b)).toEqual(middle(1, a, b));
    }
  });

  it('lights every corner from above, leaning out the way it stands', () => {
    for (let i = 0; i < normal.count; i++) {
      expect(normal.getY(i)).toBeGreaterThan(0);
      expect(normal.getX(i) * position.getX(i)).toBeGreaterThanOrEqual(0);
      expect(normal.getZ(i) * position.getZ(i)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('lightBothSides', () => {
  it('puts the normal back after three has turned it for the back face', () => {
    const shader = { fragmentShader: 'a\n#include <normal_fragment_begin>\nb' };
    lightBothSides(shader);
    const lines = shader.fragmentShader.split('\n');
    expect(lines.indexOf('normal = normalize( vNormal );')).toBe(
      lines.indexOf('#include <normal_fragment_begin>') + 1,
    );
  });
});
