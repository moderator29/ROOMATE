import { describe, expect, it } from 'vitest';
import {
  EVERYDAY_CLIP_DEFS,
  EVERYDAY_CLIP_NAMES,
  HANDHELD_CUES,
  HANDHELD_FLOWS,
  INTERACTIONS,
  MANNERS,
  NEED_KEYS,
  clipMinutes,
  outcomeAs,
  phaseSeconds,
  type EverydayClip,
} from '@roomate/content';
import { createRng, type RngState } from '../core/rng.js';
import { levelAfter, rollHandheld, withHandheldOutcome } from './handheld.js';
import type { InteractionEffects } from './interact.js';

const water = INTERACTIONS.find((def) => def.id === 'fridge-water');

function effectsOf(id: string): InteractionEffects {
  const def = INTERACTIONS.find((d) => d.id === id);
  if (def === undefined) throw new Error(`no interaction ${id}`);
  return {
    interactionId: def.id,
    actorId: 'local',
    objectId: 'fridge',
    verb: def.verb,
    durationMinutes: def.durationMinutes,
    needDeltas: def.needDeltas,
    moneyDelta: def.moneyDelta,
    pocketDelta: 0,
    cleanlinessDelta: def.cleanlinessDelta,
    anim: def.anim,
    isChore: false,
  };
}

function rollMany(id: string, times: number): Map<string, number> {
  const seen = new Map<string, number>();
  let rng: RngState = createRng(20261222);
  for (let i = 0; i < times; i += 1) {
    const went = rollHandheld(rng, id);
    rng = went.rng;
    const key = went.outcome?.id ?? 'none';
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return seen;
}

describe('an everyday thing in the paw', () => {
  it('has a flat interaction behind every flow, and a clip behind every outcome', () => {
    for (const [id, flow] of Object.entries(HANDHELD_FLOWS)) {
      expect(INTERACTIONS.some((def) => def.id === id)).toBe(true);
      expect(flow.outcomes.length).toBeGreaterThan(0);
      expect(flow.cancelFrom).toBeGreaterThan(0);
      expect(flow.cancelFrom).toBeLessThanOrEqual(1);
      for (const outcome of flow.outcomes) {
        expect(EVERYDAY_CLIP_DEFS[outcome.clip]).toBeDefined();
        expect(HANDHELD_CUES[outcome.clip]?.props.some((cue) => cue.prop === flow.prop)).toBe(true);
        expect((outcome.line ?? '').split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('cuts every clip into a way in, the action and a way out that fill it', () => {
    for (const clip of EVERYDAY_CLIP_NAMES) {
      const { enter, hold, leave } = phaseSeconds(clip);
      expect(enter).toBeGreaterThan(0);
      expect(hold).toBeGreaterThan(0);
      expect(leave).toBeGreaterThan(0);
      expect(enter + hold + leave).toBeCloseTo(EVERYDAY_CLIP_DEFS[clip].seconds, 6);
      /* The thing is in a paw for the whole of the action itself. */
      const cue = HANDHELD_CUES[clip]?.props[0];
      expect(cue?.take ?? 0).toBeLessThanOrEqual(enter);
      expect(cue?.release ?? Number.POSITIVE_INFINITY).toBeGreaterThanOrEqual(enter + hold);
    }
  });

  it('lasts as long as its clip takes to play', () => {
    expect(water?.durationMinutes).toBeCloseTo(clipMinutes('drink-bottle'), 6);
  });

  it('rolls the same way from the same seed, and moves the dice on', () => {
    const rng = createRng(7);
    const a = rollHandheld(rng, 'fridge-water');
    const b = rollHandheld(rng, 'fridge-water');
    expect(a.outcome).toBe(b.outcome);
    expect(a.rng).not.toEqual(rng);
  });

  it('is done by each raccoon in his own way, and takes as long as he takes', () => {
    const [drink] = HANDHELD_FLOWS['fridge-water']?.outcomes ?? [];
    if (drink === undefined) throw new Error('nothing to drink');
    const his = {
      boss: 'drink-bottle-grand',
      student: 'drink-bottle-nervy',
      freeloader: 'drink-bottle-greedy',
      billpayer: 'drink-bottle',
    } as const;
    for (const [who, clip] of Object.entries(his) as [keyof typeof his, EverydayClip][]) {
      const own = outcomeAs(drink, who);
      expect(own.clip).toBe(clip);
      const effects = withHandheldOutcome(effectsOf('fridge-water'), own);
      expect(effects.durationMinutes).toBeCloseTo(clipMinutes(clip), 6);
      /* Only the way it looks is his: nobody drinks more good out of it than anybody else. */
      expect(effects.needDeltas).toEqual(
        withHandheldOutcome(effectsOf('fridge-water'), drink).needDeltas,
      );
    }
    expect(levelAfter('drink-bottle-greedy')).toBeLessThan(0.03);
  });

  it('has a clip behind every manner, holding the same thing, and a line short enough to read', () => {
    for (const flow of Object.values(HANDHELD_FLOWS)) {
      for (const outcome of flow.outcomes) {
        for (const own of Object.values(outcome.manners ?? {})) {
          expect(HANDHELD_CUES[own.clip]?.props.some((cue) => cue.prop === flow.prop)).toBe(true);
          expect((own.line ?? '').split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(12);
        }
      }
    }
    expect(Object.keys(MANNERS)).toHaveLength(20);
  });

  it('leaves the dice alone for an action with nothing in the paw', () => {
    const rng = createRng(7);
    expect(rollHandheld(rng, 'fridge-open')).toEqual({ rng, outcome: null });
  });

  it('mostly goes down, and now and then comes back', () => {
    const seen = rollMany('fridge-water', 700);
    const fine = seen.get('fine') ?? 0;
    const splutter = seen.get('splutter') ?? 0;
    expect(fine + splutter).toBe(700);
    /* One in seven by weight: between one in twelve and one in five over 700 goes. */
    expect(splutter).toBeGreaterThan(700 / 12);
    expect(splutter).toBeLessThan(700 / 5);
  });

  it('drinks: the needs rise, and the bottle is not full after', () => {
    const fine = HANDHELD_FLOWS['fridge-water']?.outcomes.find((o) => o.id === 'fine');
    if (fine === undefined) throw new Error('no fine drink');
    const effects = withHandheldOutcome(effectsOf('fridge-water'), fine);
    expect(effects.needDeltas).toEqual(water?.needDeltas);
    expect(NEED_KEYS.some((key) => (effects.needDeltas[key] ?? 0) > 0)).toBe(true);
    expect(effects.durationMinutes).toBeCloseTo(clipMinutes('drink-bottle'), 6);
    expect(levelAfter('drink-bottle')).toBeLessThan(0.6);
    expect(levelAfter('drink-bottle')).toBeGreaterThan(0);
  });

  it('splutters: worth less, a little mess, as long as its own clip, and he says so', () => {
    const splutter = HANDHELD_FLOWS['fridge-water']?.outcomes.find((o) => o.id === 'splutter');
    if (splutter === undefined) throw new Error('no splutter');
    const base = effectsOf('fridge-water');
    const effects = withHandheldOutcome(base, splutter);
    expect(effects.needDeltas.sanity).toBe((base.needDeltas.sanity ?? 0) - 3);
    expect(effects.needDeltas.hygiene).toBe(-2);
    expect(effects.needDeltas.energy).toBe(base.needDeltas.energy);
    expect(effects.cleanlinessDelta).toBe(base.cleanlinessDelta - 1);
    expect(effects.durationMinutes).toBeCloseTo(clipMinutes('drink-bottle-splutter'), 6);
    expect(splutter.line).toBeTruthy();
    /* Less drunk than the drink that went down: the rest is on the floor. */
    expect(levelAfter('drink-bottle-splutter')).toBeGreaterThan(levelAfter('drink-bottle'));
    /* The interaction's own table is not written to. */
    expect(base.needDeltas).toEqual(water?.needDeltas);
  });
});
