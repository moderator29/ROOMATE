import { describe, expect, it } from 'vitest';
import { EXPRESSIONS } from '@roomate/content';
import { createNeeds } from '../needs/needs.js';
import { expressionFromState } from './expression.js';

describe('expressionFromState', () => {
  it('reads a content raccoon in a good mood as happy', () => {
    expect(expressionFromState(createNeeds(), { valence: 80 })).toBe('happy');
  });

  it('puts a raccoon about to drop asleep before a hungry one', () => {
    expect(expressionFromState(createNeeds({ energy: 5, hunger: 5 }), { valence: 80 })).toBe(
      'asleep',
    );
    expect(expressionFromState(createNeeds({ energy: 20, hunger: 5 }), { valence: 0 })).toBe(
      'sleepy',
    );
  });

  it('shows hunger before mood', () => {
    expect(expressionFromState(createNeeds({ hunger: 10 }), { valence: 90 })).toBe('hungry');
  });

  it('walks the mood bands from angry to happy', () => {
    const needs = createNeeds();
    expect(expressionFromState(needs, { valence: -100 })).toBe('angry');
    expect(expressionFromState(needs, { valence: -40 })).toBe('sad');
    expect(expressionFromState(needs, { valence: 0 })).toBe('neutral');
    expect(expressionFromState(needs, { valence: 30 })).toBe('smug');
  });

  it('always names a face the client can draw', () => {
    for (let v = -100; v <= 100; v += 5) {
      for (const level of [0, 10, 20, 50, 100]) {
        const face = expressionFromState(
          createNeeds({ hunger: level, energy: level, sanity: level }),
          { valence: v },
        );
        expect(EXPRESSIONS).toContain(face);
      }
    }
  });
});
