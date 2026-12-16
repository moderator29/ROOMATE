import { describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  FLAT_WORK,
  INTERACT,
  INTERACTIONS,
  REFUSAL,
  type ObjectDef,
} from '@roomate/content';
import { createClock } from '../clock/clock.js';
import { createNeeds } from '../needs/needs.js';
import { createHousehold } from '../economy/household.js';
import { findInteraction, interactionsForKind, primaryInteraction } from './catalogue.js';
import {
  interactSpot,
  interactablesInRange,
  resolveInteraction,
  roomAt,
  tagAnchor,
  type ActorState,
  type InteractWorld,
} from './interact.js';

function object(id: string): ObjectDef {
  const found = FLAT_3B.objects.find((o) => o.id === id);
  if (!found) throw new Error(`flat-3b has no ${id}; the interaction tests need one`);
  return found;
}

const FRIDGE = object('fridge');

function ofKind(kind: ObjectDef['kind']): ObjectDef {
  const found = FLAT_3B.objects.find((o) => o.kind === kind);
  if (!found) throw new Error(`flat-3b has no ${kind}; the interaction tests need one`);
  return found;
}

function world(actor: Partial<ActorState> = {}): InteractWorld {
  const spot = interactSpot(FRIDGE);
  return {
    apartment: FLAT_3B,
    clock: createClock(),
    household: createHousehold(),
    actors: [
      { id: 'p1', x: spot.x, z: spot.z, needs: createNeeds(), busy: false, feet: 'none', ...actor },
    ],
  };
}

describe('interaction catalogue', () => {
  it('finds every verb a fridge offers', () => {
    const verbs = interactionsForKind('fridge').map((def) => def.verb);
    expect(verbs).toContain('raid');
    expect(verbs).toContain('open');
  });

  it('offers a primary verb for a kind with any interaction', () => {
    expect(primaryInteraction('sofa')?.verb).toBe('sit');
    /*
     * `bunting`, not `window`: the window used to be an example of a kind
     * with nothing to do, and now it opens and you can lean on the sill.
     * Bunting and the sign are the only two kinds left that are purely
     * decorative, which is the point this assertion is making.
     */
    expect(primaryInteraction('bunting')).toBeUndefined();
  });

  it('has a unique id and a short label for every interaction', () => {
    const ids = new Set<string>();
    for (const def of INTERACTIONS) {
      expect(ids.has(def.id)).toBe(false);
      ids.add(def.id);
      expect(def.label.split(' ').length).toBeLessThanOrEqual(12);
      expect(def.tag.length).toBeGreaterThan(0);
      expect(def.tag.split(' ').length).toBeLessThanOrEqual(3);
      // Never a string built from an id: no hyphens, no lower-case ids.
      expect(def.tag).not.toMatch(/-/);
      expect(def.durationMinutes).toBeGreaterThan(0);
    }
  });
});

describe('what the player is offered (ACT-095)', () => {
  it('never shows the player the same tag twice on one kind', () => {
    const kinds = new Set(INTERACTIONS.flatMap((def) => def.kinds));
    for (const kind of kinds) {
      const tags = interactionsForKind(kind)
        .filter((def) => def.roommatesOnly !== true)
        .map((def) => def.tag);
      expect(new Set(tags).size, `${kind} offers ${tags.join(', ')}`).toBe(tags.length);
    }
  });

  it('keeps the roommates\' own Cook off the cooker for the player', () => {
    const cooker = FLAT_3B.objects.find((o) => o.kind === 'cooker');
    expect(cooker).toBeDefined();
    if (cooker === undefined) return;
    const spot = interactSpot(cooker);
    const here = world({ x: spot.x, z: spot.z });
    const offered = interactablesInRange(here, 'p1').find((one) => one.objectId === cooker.id);
    expect(offered?.interactions.map((def) => def.verb)).toContain('prepare');
    expect(offered?.interactions.map((def) => def.verb)).not.toContain('cook');
    const asked = resolveInteraction(here, 'p1', cooker.id, 'cook');
    expect(asked).toEqual({ ok: false, reason: REFUSAL.noSuchVerb });
  });
});

describe('resolveInteraction', () => {
  it('allows a verb in range and hands back its effects', () => {
    const result = resolveInteraction(world(), 'p1', 'fridge', 'raid');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.effects.interactionId).toBe('fridge-raid');
    expect(result.effects.needDeltas.hunger).toBeGreaterThan(0);
  });

  it('refuses out of range, with a line the player can read', () => {
    const spot = interactSpot(FRIDGE);
    const result = resolveInteraction(
      world({ x: spot.x + INTERACT.reachMetres + 0.5 }),
      'p1',
      'fridge',
      'raid',
    );
    expect(result).toEqual({ ok: false, reason: REFUSAL.outOfRange });
  });

  it('refuses an object that is not there, and a verb it does not have', () => {
    expect(resolveInteraction(world(), 'p1', 'hot-tub', 'raid')).toEqual({
      ok: false,
      reason: REFUSAL.unknownObject,
    });
    expect(resolveInteraction(world(), 'p1', 'fridge', 'sleep')).toEqual({
      ok: false,
      reason: REFUSAL.noSuchVerb,
    });
  });

  it('refuses while another action is running', () => {
    expect(resolveInteraction(world({ busy: true }), 'p1', 'fridge', 'raid')).toEqual({
      ok: false,
      reason: REFUSAL.busy,
    });
  });

  it('refuses a gated verb and says why in the gate own words', () => {
    /* The cooker's own Cook is the roommates' now (ACT-095): the table's eat is gated too. */
    const table = ofKind('table');
    const spot = interactSpot(table);
    const full = world({ x: spot.x, z: spot.z, needs: createNeeds({ hunger: 99 }) });
    const result = resolveInteraction(full, 'p1', table.id, 'eat');
    expect(result.ok).toBe(false);
    const gate = findInteraction('table', 'eat')?.requires?.[0];
    if (!result.ok) expect(result.reason).toBe(gate?.refusal);
  });

  it('refuses a verb the jar cannot pay for', () => {
    const kettle = ofKind('kettle');
    const spot = interactSpot(kettle);
    const broke: InteractWorld = {
      ...world({ x: spot.x, z: spot.z }),
      household: { ...createHousehold(), balance: 0 },
    };
    expect(findInteraction(kettle.kind, 'brew')?.moneyDelta).toBeLessThan(0);
    expect(resolveInteraction(broke, 'p1', kettle.id, 'brew')).toEqual({
      ok: false,
      reason: REFUSAL.broke,
    });
  });

  it("pays for a meal from the raccoon's own pocket, never the rent jar (SYS-117)", () => {
    const cooker = object('cooker');
    const spot = interactSpot(cooker);
    const cost = -(findInteraction('cooker', 'cook')?.moneyDelta ?? 0);
    expect(cost).toBeGreaterThan(0);
    const emptyJar: InteractWorld = {
      ...world({ x: spot.x, z: spot.z }),
      household: { ...createHousehold(), balance: 0 },
      pocketMinor: cost,
    };
    const paid = resolveInteraction(emptyJar, 'p1', 'cooker', 'cook');
    expect(paid.ok).toBe(true);
    if (paid.ok) {
      expect(paid.effects.pocketDelta).toBe(-cost);
      expect(paid.effects.moneyDelta).toBe(0);
    }
    const short = { ...emptyJar, pocketMinor: cost - 1 };
    expect(resolveInteraction(short, 'p1', 'cooker', 'cook')).toEqual({
      ok: false,
      reason: REFUSAL.brokePocket,
    });
  });

  it("caps paid flat work at the day's limit (SYS-115)", () => {
    const laptop = object('laptop-table');
    const spot = interactSpot(laptop);
    const w = world({ x: spot.x, z: spot.z });
    const day = w.clock.day;
    const worked: InteractWorld = {
      ...w,
      household: { ...w.household, flatWork: { day, paid: FLAT_WORK.paidPerDay } },
    };
    expect(resolveInteraction(worked, 'p1', 'laptop-table', 'work')).toEqual({
      ok: false,
      reason: FLAT_WORK.refusal,
    });
    const yesterday: InteractWorld = {
      ...w,
      household: { ...w.household, flatWork: { day: day - 1, paid: FLAT_WORK.paidPerDay } },
    };
    expect(resolveInteraction(yesterday, 'p1', 'laptop-table', 'work').ok).toBe(true);
  });

  it('is pure: resolving twice changes nothing and gives the same answer', () => {
    const w = world();
    const first = resolveInteraction(w, 'p1', 'fridge', 'raid');
    const second = resolveInteraction(w, 'p1', 'fridge', 'raid');
    expect(first).toEqual(second);
    expect(w.household).toEqual(createHousehold());
  });
});

describe('what is in reach', () => {
  it('puts the fridge first when standing at it, and out of reach from the far bedroom', () => {
    const spot = interactSpot(FRIDGE);
    const near = interactablesInRange(world({ x: spot.x, z: spot.z }), 'p1');
    expect(near[0]?.objectId).toBe('fridge');

    /*
     * This used to assert an empty list from the far bedroom, which passed
     * for the wrong reason: that spot is 0.48 m from the bedroom pinboard,
     * and the pinboard simply had no interactions, so "nothing in reach"
     * and "nothing worth reaching for" looked identical. Now that almost
     * every object in the flat offers something, the real claim is the one
     * worth testing — the kitchen is not reachable from the bedroom.
     */
    const far = interactablesInRange(world({ x: 0.5, z: 8.5 }), 'p1');
    expect(far.map((item) => item.objectId)).not.toContain('fridge');
    expect(far.every((item) => item.distance <= INTERACT.reachMetres)).toBe(true);
  });

  it('sorts by distance, nearest first, within a band', () => {
    const found = interactablesInRange(world({ x: 9.6, z: 1.3 }), 'p1', 4);
    const real = found.filter((f) => !f.incidental).map((f) => f.distance);
    const incidental = found.filter((f) => f.incidental).map((f) => f.distance);
    expect([...real].sort((a, b) => a - b)).toEqual(real);
    expect([...incidental].sort((a, b) => a - b)).toEqual(incidental);
  });

  it('never offers the rug under your feet before the thing you walked to', () => {
    // Standing on the living-room rug, right beside the sofa. The rug's
    // middle is nearer than the sofa's, so by distance alone it won first.
    const found = interactablesInRange(world({ x: 4.2, z: 2.9 }), 'p1', 2.5);
    const rug = found.findIndex((f) => f.kind === 'rug');
    const sofa = found.findIndex((f) => f.kind === 'sofa');
    expect(rug).toBeGreaterThan(-1);
    expect(sofa).toBeGreaterThan(-1);
    expect(sofa).toBeLessThan(rug);
    expect(found[0]?.incidental).toBe(false);
  });

  it('knows which room a point is in', () => {
    expect(roomAt(FLAT_3B, 5, 2)?.id).toBe('living');
    expect(roomAt(FLAT_3B, 10, 2)?.id).toBe('kitchen');
    expect(roomAt(FLAT_3B, 100, 100)).toBeUndefined();
  });

  it('hangs an action tag above the object', () => {
    const [x, y, z] = tagAnchor(FRIDGE);
    expect(x).toBe(FRIDGE.x);
    expect(z).toBe(FRIDGE.z);
    expect(y).toBeGreaterThan(FRIDGE.height);
  });
});

describe('residency', () => {
  it('lets a resident at their own bed and fridge', () => {
    expect(resolveInteraction(world(), 'p1', 'fridge', 'raid', 'resident').ok).toBe(true);
  });

  it('refuses a guest the things that are not theirs', () => {
    const result = resolveInteraction(world(), 'p1', 'fridge', 'raid', 'guest');
    expect(result).toEqual({ ok: false, reason: REFUSAL.guest });
  });

  it('still lets a guest sit down and watch the telly', () => {
    const sofa = object('sofa');
    const spot = interactSpot(sofa);
    const guest = world({ x: spot.x, z: spot.z });
    expect(resolveInteraction(guest, 'p1', sofa.id, 'sit', 'guest').ok).toBe(true);
  });

  it('treats an actor as a resident when nothing says otherwise', () => {
    expect(resolveInteraction(world(), 'p1', 'fridge', 'raid')).toEqual(
      resolveInteraction(world(), 'p1', 'fridge', 'raid', 'resident'),
    );
  });
});
