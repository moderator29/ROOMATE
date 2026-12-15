import { describe, expect, it } from 'vitest';
import { EXPRESSIONS, FACE_CUES, FLAT_3B } from '@roomate/content';
import { createNeeds } from '../needs/needs.js';
import { createAgents } from '../ai/agents.js';
import type { Agent, Mess } from '../ai/types.js';
import { createRng } from '../core/rng.js';
import { caughtOut, cueExpression, expressionFromState } from './expression.js';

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

describe("the moment's face", () => {
  it('is surprised before guilty, and nothing when nothing happened', () => {
    expect(cueExpression({ startled: true, caught: true })).toBe('surprised');
    expect(cueExpression({ startled: false, caught: true })).toBe('guilty');
    expect(cueExpression({ startled: false, caught: false })).toBeNull();
  });

  const agents = createAgents(FLAT_3B, createRng(3)).agents;
  const [me, other] = agents;
  if (me === undefined || other === undefined)
    throw new Error('the flat has fewer than two roommates');
  const at = (agent: Agent, x: number, z: number): Agent => ({
    ...agent,
    mover: { ...agent.mover, x, z },
  });
  const mess: Mess = { objectId: 'sink', byId: me.id, day: 1 };

  it('is caught only with his own mess out and somebody within reach', () => {
    const close = [at(me, 0, 0), at(other, FACE_CUES.caughtMetres - 0.5, 0)];
    const far = [at(me, 0, 0), at(other, FACE_CUES.caughtMetres + 2, 0)];
    expect(caughtOut(close, [mess], me.id)).toBe(true);
    expect(caughtOut(far, [mess], me.id)).toBe(false);
    expect(caughtOut(close, [], me.id)).toBe(false);
    expect(caughtOut(close, [{ ...mess, byId: other.id }], me.id)).toBe(false);
  });

  it('counts the player watching', () => {
    const alone = [at(me, 0, 0), at(other, 20, 0)];
    expect(caughtOut(alone, [mess], me.id, [{ x: 1, z: 0 }])).toBe(true);
  });
});
