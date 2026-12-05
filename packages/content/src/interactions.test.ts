import { describe, expect, it } from 'vitest';
import { INTERACTIONS, OBJECT_LABEL, VERB_LABEL } from './interactions.js';
import type { InteractionTargetKind, InteractionVerb } from './interactions.js';

/**
 * The catalogue's invariants.
 *
 * The important one is uniqueness of (kind, verb): `findInteraction` in
 * `packages/sim/src/interact/catalogue.ts` resolves a pair, so a second
 * entry claiming the same pair would be unreachable for ever and the
 * action list would silently offer the player one of the two at random.
 * Nothing enforced that until the catalogue grew past a handful of
 * entries, which is exactly when it stops being obvious by eye.
 */
describe('the interaction catalogue', () => {
  it('gives every entry a unique id', () => {
    const ids = INTERACTIONS.map((def) => def.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('never claims the same verb twice for one kind', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const def of INTERACTIONS) {
      for (const kind of def.kinds) {
        const pair = `${kind}:${def.verb}`;
        const owner = seen.get(pair);
        if (owner !== undefined) clashes.push(`${pair} claimed by ${owner} and ${def.id}`);
        else seen.set(pair, def.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('gives every verb in use a label the player can read', () => {
    const missing = [...new Set(INTERACTIONS.map((def) => def.verb))].filter(
      (verb: InteractionVerb) => VERB_LABEL[verb] === undefined,
    );
    expect(missing).toEqual([]);
  });

  it('writes a tag and a label for every entry, both short enough to fit', () => {
    for (const def of INTERACTIONS) {
      expect(def.tag.length, def.id).toBeGreaterThan(0);
      // CLAUDE.md section 6: twelve words or fewer per line in game.
      expect(def.label.trim().split(/\s+/).length, def.id).toBeLessThanOrEqual(12);
      expect(def.tag.trim().split(/\s+/).length, def.id).toBeLessThanOrEqual(3);
    }
  });

  it('keeps every duration and need delta inside a sane range', () => {
    for (const def of INTERACTIONS) {
      expect(def.durationMinutes, def.id).toBeGreaterThan(0);
      expect(def.durationMinutes, def.id).toBeLessThanOrEqual(480);
      for (const [need, delta] of Object.entries(def.needDeltas)) {
        expect(Math.abs(delta), `${def.id}.${need}`).toBeLessThanOrEqual(100);
      }
      expect(Math.abs(def.cleanlinessDelta), def.id).toBeLessThanOrEqual(100);
    }
  });

  it('offers something to do in every room, not only the kitchen', () => {
    const kinds = new Set<InteractionTargetKind>();
    for (const def of INTERACTIONS) for (const kind of def.kinds) kinds.add(kind);
    // The depth pass: the flat had fifteen kinds you could walk past and not
    // touch. This is the floor, not a target — raise it when more are added.
    expect(kinds.size).toBeGreaterThanOrEqual(40);
  });
});

describe('object names', () => {
  it('writes a name for every kind that offers a verb', () => {
    const named = new Set(Object.keys(OBJECT_LABEL));
    const unnamed = [...new Set(INTERACTIONS.flatMap((def) => def.kinds))].filter(
      (kind) => !named.has(kind),
    );
    // The action sheet groups what is in reach by object, so a kind with a
    // verb and no name shows a group with no heading.
    expect(unnamed).toEqual([]);
  });
});
