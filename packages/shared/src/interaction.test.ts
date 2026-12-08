/**
 * The interaction shape, held to the contract it was agreed as.
 *
 * Two things are worth a test here and nothing else is: that the written
 * TypeScript shape and the zod schema still describe the same value, and
 * that the schema refuses the things the contract forbids — an action with
 * no state, a target with no verbs under it, a progress outside 0 to 1.
 */

import { describe, expect, it } from 'vitest';
import {
  actIntentSchema,
  interactionTargetSchema,
  type InteractionTarget,
} from './interaction.js';

const FRIDGE: InteractionTarget = {
  id: 'fridge',
  kind: 'object',
  name: 'the fridge',
  line: null,
  distance: 0.8,
  reach: 'now',
  incidental: false,
  actions: [
    {
      id: 'fridge-eat',
      label: 'Take Food',
      note: 'Whatever is left in there.',
      rank: 'primary',
      state: { kind: 'ready' },
      seconds: 600,
    },
    {
      id: 'fridge-clean',
      label: 'Clean Fridge',
      note: 'Somebody has to.',
      rank: 'secondary',
      state: { kind: 'cannot', line: 'Too tired to face it.' },
      seconds: 900,
    },
  ],
};

describe('an interaction target', () => {
  it('passes the schema it was written against', () => {
    expect(interactionTargetSchema.parse(FRIDGE)).toEqual(FRIDGE);
  });

  it('refuses a heading with no verbs under it', () => {
    expect(interactionTargetSchema.safeParse({ ...FRIDGE, actions: [] }).success).toBe(false);
  });

  it('refuses a refusal with no sentence, and progress off the dial', () => {
    const noLine = { ...FRIDGE, actions: [{ ...FRIDGE.actions[0], state: { kind: 'cannot' } }] };
    expect(interactionTargetSchema.safeParse(noLine).success).toBe(false);
    const offDial = {
      ...FRIDGE,
      actions: [{ ...FRIDGE.actions[0], state: { kind: 'running', progress: 2 } }],
    };
    expect(interactionTargetSchema.safeParse(offDial).success).toBe(false);
  });
});

describe('the one call the panel makes', () => {
  it('carries a target and an action and nothing else', () => {
    const parsed = actIntentSchema.parse({
      targetId: 'fridge',
      actionId: 'fridge-eat',
      priceMinor: 400,
    });
    expect(parsed).toEqual({ targetId: 'fridge', actionId: 'fridge-eat' });
  });
});
