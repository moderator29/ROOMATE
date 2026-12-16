import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  FLAT_3B,
  INTERACTIONS,
  INTERIORS,
  LIVED_IN_PROFILES,
  MOVEMENT,
  livedInProfileOf,
  messObjectId,
  type InteriorDef,
} from '@roomate/content';
import { createRng } from '../core/rng.js';
import { applyInteractionToHousehold, createHousehold } from '../economy/household.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import {
  WASH_UP,
  dressHome,
  dressingSlots,
  livedInMess,
  livedInObjects,
  noteChoreDone,
  type LivedInState,
} from './livedIn.js';

const CHARACTER_IDS = CHARACTERS.map((character) => character.id);
const DAY_TWO_EVENING = 2 * 1440 + 19 * 60;

function state(over: Partial<LivedInState> = {}): LivedInState {
  return {
    cleanliness: 55,
    jarMinor: 20_000,
    hasPet: false,
    nowMinute: DAY_TWO_EVENING,
    lastDone: {},
    ...over,
  };
}

const boss = livedInProfileOf('boss');
const freeloader = livedInProfileOf('freeloader');
const DISHES = messObjectId('dishes');

function ids(objects: readonly { readonly id: string }[]): readonly string[] {
  return objects.map((object) => object.id);
}

describe('the mess a home shows', () => {
  it('DOING THE DISHES REMOVES THE DISH PILE', () => {
    const before = state({ cleanliness: 40 });
    expect(ids(livedInMess(freeloader, before))).toContain(DISHES);

    /* The real chore, through the real household rule. */
    const washUp = INTERACTIONS.find((def) => def.id === WASH_UP);
    if (washUp === undefined) throw new Error('the washing up has left the game');
    const effects = {
      interactionId: washUp.id,
      actorId: 'local',
      objectId: 'sink',
      verb: washUp.verb,
      durationMinutes: washUp.durationMinutes,
      needDeltas: washUp.needDeltas,
      moneyDelta: washUp.moneyDelta,
      pocketDelta: 0,
      cleanlinessDelta: washUp.cleanlinessDelta,
      anim: washUp.anim,
      isChore: washUp.chore === true,
    };
    const household = applyInteractionToHousehold(
      { ...createHousehold(), cleanliness: before.cleanliness },
      effects,
      1,
    );
    const after = noteChoreDone(before, effects);
    expect(after.cleanliness).toBe(household.cleanliness);
    /* Still a grubby home by the number, and the pile is gone all the same. */
    expect(after.cleanliness).toBeLessThan(70);
    expect(ids(livedInMess(freeloader, after))).not.toContain(DISHES);
  });

  it('the pile comes back, sooner for the Freeloader than for the Boss', () => {
    const washed = noteChoreDone(state({ cleanliness: 90 }), {
      interactionId: WASH_UP,
      cleanlinessDelta: 0,
    });
    const eightHoursOn = { ...washed, nowMinute: washed.nowMinute + 8 * 60 };
    expect(ids(livedInMess(freeloader, eightHoursOn))).toContain(DISHES);
    expect(ids(livedInMess(boss, eightHoursOn))).not.toContain(DISHES);
    const twoDaysOn = { ...washed, nowMinute: washed.nowMinute + 48 * 60 };
    expect(ids(livedInMess(boss, twoDaysOn))).toContain(DISHES);
  });

  it('the same number is a tidier home for the Boss than for the Freeloader', () => {
    const middling = state({ cleanliness: 62 });
    expect(livedInMess(boss, middling).length).toBeLessThan(
      livedInMess(freeloader, middling).length,
    );
  });
});

describe('somewhere to put things', () => {
  const slots = dressingSlots(FLAT_3B);

  it('finds surfaces and floor in the flat, each one once', () => {
    expect(slots.length).toBeGreaterThan(8);
    expect(new Set(slots.map((slot) => slot.id)).size).toBe(slots.length);
    const wheres = new Set(slots.map((slot) => slot.where));
    for (const where of ['desk', 'bedside', 'table', 'shelf'] as const) {
      expect(wheres, `the flat has no ${where} slot`).toContain(where);
    }
  });

  it('puts a top slot on the top, inside the piece', () => {
    for (const slot of slots.filter((s) => s.where !== 'floor')) {
      const pieceId = slot.id.split(':')[0];
      const piece = FLAT_3B.objects.find((object) => object.id === pieceId);
      if (piece === undefined) throw new Error(`${slot.id} sits on nothing`);
      expect(slot.elevation).toBeCloseTo((piece.elevation ?? 0) + piece.height, 3);
      const reach = Math.max(piece.width, piece.depth) / 2;
      expect(Math.hypot(slot.x - piece.x, slot.z - piece.z), slot.id).toBeLessThan(reach);
    }
  });

  it('keeps floor slots on floor a body is not standing on', () => {
    const obstacles = buildObstacles(FLAT_3B);
    for (const slot of slots.filter((s) => s.where === 'floor')) {
      expect(isWalkable(slot.x, slot.z, MOVEMENT.radius * 0.6, obstacles), slot.id).toBe(true);
      for (const object of FLAT_3B.objects) {
        if (object.interactAt === undefined) continue;
        expect(
          Math.hypot(object.interactAt.x - slot.x, object.interactAt.z - slot.z),
          `${slot.id} is where you stand to use ${object.id}`,
        ).toBeGreaterThanOrEqual(0.55);
      }
    }
  });

  it('works in every interior that ships, with nothing in the air', () => {
    const interiors: readonly InteriorDef[] = Object.values(INTERIORS);
    for (const interior of interiors) {
      for (const slot of dressingSlots(interior)) {
        expect(slot.elevation, `${interior.id} ${slot.id}`).toBeGreaterThanOrEqual(0);
        expect(slot.elevation, `${interior.id} ${slot.id}`).toBeLessThan(1.6);
      }
    }
  });
});

describe('whose home it is', () => {
  const dress = (who: Parameters<typeof livedInProfileOf>[0], over: Partial<LivedInState> = {}) =>
    dressHome({
      interior: FLAT_3B,
      ownRoom: 'bedroom-a',
      profile: livedInProfileOf(who),
      state: state(over),
      rng: createRng(14),
    });

  it('TWO CHARACTERS, ONE FLAT, TWO DIFFERENT HOMES', () => {
    const bossHome = dress('boss');
    const freeHome = dress('freeloader');
    expect(ids(bossHome).some((id) => id.includes('trophy'))).toBe(true);
    expect(ids(freeHome).some((id) => id.includes('takeaway'))).toBe(true);
    expect(ids(freeHome).some((id) => id.includes('trophy'))).toBe(false);
    expect(bossHome.length).toBeGreaterThanOrEqual(4);
    expect(freeHome.length).toBeGreaterThanOrEqual(5);
  });

  it('is the same home for everybody on the same seed', () => {
    expect(dress('boss')).toEqual(dress('boss'));
  });

  it('never puts two things in one place', () => {
    for (const who of ['boss', 'freeloader', 'cryptodegen', 'billpayer'] as const) {
      const home = dress(who, { cleanliness: 20, hasPet: true, jarMinor: 90_000 });
      const at = home.map(
        (o) => `${o.x.toString()},${o.z.toString()},${(o.elevation ?? 0).toString()}`,
      );
      expect(new Set(at).size, who).toBe(at.length);
      for (const object of home) expect(object.solid).toBe(false);
    }
  });

  it('changes with the jar and the pet', () => {
    expect(ids(dress('boss', { jarMinor: 90_000 }))).toContain('lived-boss-orchid-0');
    expect(ids(dress('boss', { jarMinor: 100 }))).not.toContain('lived-boss-orchid-0');
    expect(ids(dress('billpayer', { jarMinor: 100 }))).toContain('lived-bills-red-letter-0');
    expect(ids(dress('boss', { hasPet: true }))).toContain('lived-pet-bowl-0');
    expect(ids(dress('boss', { hasPet: false }))).not.toContain('lived-pet-bowl-0');
  });

  it('changes as the home is cleaned', () => {
    expect(ids(dress('freeloader', { cleanliness: 30 }))).toContain('lived-free-bag-0');
    expect(ids(dress('freeloader', { cleanliness: 95 }))).not.toContain('lived-free-bag-0');
  });

  it('gives every character a home, and every profile a real character', () => {
    for (const id of Object.keys(LIVED_IN_PROFILES)) expect(CHARACTER_IDS).toContain(id);
    for (const id of CHARACTER_IDS) {
      const all = livedInObjects({
        interior: FLAT_3B,
        ownRoom: 'bedroom-a',
        profile: livedInProfileOf(id),
        state: state(),
        rng: createRng(3),
      });
      expect(new Set(ids(all)).size, id).toBe(all.length);
    }
  });
});
