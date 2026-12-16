/**
 * The flat, as the contextual panel reads it.
 *
 * `docs/INTERACTION-CONTRACT.md` §3 and §9: everything near the player in
 * one shape, with availability decided here and arriving as a written
 * sentence. These are the facts the panel is allowed to depend on.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, INTERACT, REFUSAL } from '@roomate/content';
import { interactionTargetSchema } from '@roomate/shared';
import { interactablesInRange, type ActorState, type HouseholdState } from './interact.js';
import { interactionTargets, type TargetsInput } from './targets.js';

const HOUSEHOLD: HouseholdState = {
  balance: 500_00,
  cleanliness: 60,
  rentPaidThroughDay: 0,
  choresDone: 0,
  lateFeesMinor: 0,
  rentMinor: 120_000,
};

const WELL: ActorState['needs'] = {
  hunger: 60,
  energy: 70,
  hygiene: 70,
  social: 50,
  sanity: 70,
};

/** Standing at the first object in the flat that offers a verb. */
function standingAtSomething(needs = WELL, busy = false): TargetsInput {
  const object =
    FLAT_3B.objects.find((candidate) => candidate.id === 'fridge') ?? FLAT_3B.objects[0];
  expect(object).toBeDefined();
  const spot = object === undefined ? { x: 0, z: 0 } : (object.interactAt ?? object);
  const actor: ActorState = { id: 'me', x: spot.x, z: spot.z, needs, busy, feet: 'none' };
  const world = {
    apartment: FLAT_3B,
    actors: [actor],
    household: HOUSEHOLD,
    clock: { day: 1, minuteOfDay: 600 },
  };
  const nearby = interactablesInRange(world, 'me');
  const within = interactablesInRange(world, 'me', 6).filter(
    (thing) => !nearby.some((close) => close.objectId === thing.objectId),
  );
  return { nearby, within, greetable: [], needs, busy, household: HOUSEHOLD, running: null };
}

describe('the flat as interaction targets', () => {
  it('gives every target the shape the panel was agreed to read', () => {
    const targets = interactionTargets(standingAtSomething());
    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) {
      expect(interactionTargetSchema.safeParse(target).success, target.id).toBe(true);
      expect(target.name).not.toBe(target.id);
    }
  });

  it('puts what is in reach ahead of what is a walk away', () => {
    const targets = interactionTargets(standingAtSomething());
    const firstWalk = targets.findIndex((target) => target.reach === 'walk');
    const lastNow = targets.map((target) => target.reach).lastIndexOf('now');
    if (firstWalk >= 0) expect(firstWalk).toBeGreaterThan(lastNow);
  });

  it('draws a verb it cannot allow, with the reason, rather than hiding it', () => {
    const exhausted = interactionTargets(standingAtSomething({ ...WELL, energy: 0, hunger: 0 }));
    const states = exhausted.flatMap((target) => target.actions.map((action) => action.state));
    const refused = states.filter((state) => state.kind === 'cannot');
    expect(refused.length).toBeGreaterThan(0);
    for (const state of refused) {
      if (state.kind !== 'cannot') continue;
      expect(state.line.length).toBeGreaterThan(0);
      /* A sentence, not a code: the panel prints it unchanged. */
      expect(state.line).toMatch(/[a-z]/);
    }
  });

  it('says a busy raccoon is busy, on everything', () => {
    const busy = interactionTargets(standingAtSomething(WELL, true));
    for (const target of busy) {
      for (const action of target.actions) {
        expect(action.state).toEqual({ kind: 'cannot', line: REFUSAL.busy });
      }
    }
  });

  it('draws the ring on the one action that is running', () => {
    const input = standingAtSomething();
    const first = input.nearby[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    const action = first.interactions[0];
    expect(action).toBeDefined();
    if (action === undefined) return;
    const targets = interactionTargets({
      ...input,
      running: { targetId: first.objectId, actionId: action.id, progress: 0.4 },
    });
    const running = targets
      .flatMap((target) => target.actions)
      .filter((candidate) => candidate.state.kind === 'running');
    expect(running).toHaveLength(1);
    expect(running[0]?.state).toEqual({ kind: 'running', progress: 0.4 });
  });

  it('offers a roommate you have not met, with one verb', () => {
    const input = standingAtSomething();
    const targets = interactionTargets({
      ...input,
      greetable: [{ id: 'nightowl', name: 'The Night Owl', distance: INTERACT.reachMetres - 0.1 }],
    });
    const who = targets.find((target) => target.kind === 'character');
    expect(who?.name).toBe('The Night Owl');
    expect(who?.actions).toHaveLength(1);
    expect(who?.reach).toBe('now');
  });

  /*
   * The flat has two plants and two pairs of slippers within a few steps of
   * each other, and each pair arrived as two rows reading "Water Plant —
   * the plant", with nothing to choose between them. A choice that is not a
   * choice is not offered.
   */
  it('never offers two rows that read the same', () => {
    const plant = FLAT_3B.objects.find((o) => o.id === 'plant-balcony-1');
    expect(plant).toBeDefined();
    if (plant === undefined) return;
    const actor: ActorState = {
      id: 'me',
      x: plant.x,
      z: plant.z,
      needs: WELL,
      busy: false,
      feet: 'none',
    };
    const world = {
      apartment: FLAT_3B,
      actors: [actor],
      household: HOUSEHOLD,
      clock: { day: 1, minuteOfDay: 600 },
    };
    const nearby = interactablesInRange(world, 'me', 6);
    /* The balcony has four of them: the test is worth nothing if the
       fixture only ever had one. */
    expect(nearby.filter((thing) => thing.kind === 'plant').length).toBeGreaterThan(1);

    const targets = interactionTargets({
      nearby,
      within: [],
      greetable: [],
      needs: WELL,
      busy: false,
      household: HOUSEHOLD,
      running: null,
    });
    const names = targets.map((target) => `${target.kind}:${target.name}`);
    expect(new Set(names).size).toBe(names.length);
    /* The nearest of them is the one kept: he is standing on it. */
    const kept = targets.find((target) => target.name === 'the plant');
    expect(kept?.id).toBe(plant.id);
  });

  it('keeps the thing he is busy with, even when a twin of it is nearer', () => {
    const plant = FLAT_3B.objects.find((o) => o.id === 'plant-balcony-1');
    expect(plant).toBeDefined();
    if (plant === undefined) return;
    const actor: ActorState = {
      id: 'me',
      x: plant.x,
      z: plant.z,
      needs: WELL,
      busy: true,
      feet: 'none',
    };
    const world = {
      apartment: FLAT_3B,
      actors: [actor],
      household: HOUSEHOLD,
      clock: { day: 1, minuteOfDay: 600 },
    };
    const nearby = interactablesInRange(world, 'me', 6);
    const far = nearby.filter((thing) => thing.kind === 'plant').at(-1);
    expect(far).toBeDefined();
    if (far === undefined) return;
    expect(far.objectId).not.toBe(plant.id);
    const action = far.interactions[0];
    expect(action).toBeDefined();
    if (action === undefined) return;

    const targets = interactionTargets({
      nearby,
      within: [],
      greetable: [],
      needs: WELL,
      busy: true,
      household: HOUSEHOLD,
      running: { targetId: far.objectId, actionId: action.id, progress: 0.5 },
    });
    const kept = targets.find((target) => target.name === 'the plant');
    expect(kept?.id).toBe(far.objectId);
    expect(kept?.actions.some((a) => a.state.kind === 'running')).toBe(true);
  });

  it('never puts the rug first', () => {
    const targets = interactionTargets(standingAtSomething());
    const first = targets[0];
    if (targets.some((target) => !target.incidental)) {
      expect(first?.incidental).toBe(false);
    }
  });
});
