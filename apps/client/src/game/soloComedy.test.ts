import { describe, expect, it } from 'vitest';
import { FLAT_3B, buyable } from '@roomate/content';
import {
  createAgents,
  createLandlord,
  createNeeds,
  createRng,
  emptyLarder,
  putAway,
  type Larder,
} from '@roomate/sim';
import {
  SOLO_PLAYER,
  answerSolo,
  askAgain,
  landSolo,
  openSoloComedy,
  soloScene,
  tickSolo,
  tickSoloAway,
  type SoloComedy,
  type SoloFlat,
  type SoloShop,
} from './soloComedy.ts';

function kitchen(): Larder {
  const done = putAway(
    emptyLarder(),
    { itemId: 'meat-pie', count: 2, place: 'chiller', paidMinor: 0 },
    1,
  );
  if (!done.ok) throw new Error('the pies go in the chiller');
  return done.larder;
}

function flatAt(minute: number, day = 2): SoloFlat {
  return {
    clock: { day, minuteOfDay: minute },
    seed: 'solo-test',
    character: 'gymbro',
    needs: createNeeds(),
    agents: createAgents(FLAT_3B, createRng(7), 'gymbro').agents,
    cleanliness: 70,
    landlord: createLandlord(),
    larder: kitchen(),
    arriving: false,
    busy: false,
  };
}

/** Evening after evening until the flat plays a bit the player is asked to answer. */
function untilAsked(): { solo: SoloComedy; flat: SoloFlat; runId: string } {
  for (let seed = 1; seed < 100; seed += 1) {
    let solo = openSoloComedy(`seed-${String(seed)}`);
    for (let minute = 18 * 60; minute < 23 * 60; minute += 10) {
      const flat = flatAt(minute);
      const ran = tickSolo(solo, flat);
      solo = ran.solo;
      const setup = ran.turn.stages.find((s) => s.part === 'setup');
      if (setup?.choice?.chooserId === SOLO_PLAYER) return { solo, flat, runId: setup.runId };
    }
  }
  throw new Error('the solo flat never asked the player anything');
}

const noShop: SoloShop = { buy: () => false, cook: () => false };

describe('comedy in the solo game', () => {
  it('reads the player and the roommates the local game is running', () => {
    const flat = flatAt(19 * 60);
    const scene = soloScene(flat, openSoloComedy('x'));
    expect(scene.actors[0]).toMatchObject({ id: SOLO_PLAYER, isPlayer: true, character: 'gymbro' });
    expect(scene.actors.slice(1).map((a) => a.id)).toEqual(flat.agents.map((a) => a.id));
    expect(scene.facts).toEqual(expect.arrayContaining(['labelled-food', 'pizza-in']));
  });

  it('never plays a bit on rent day', () => {
    let solo = openSoloComedy('rent');
    for (let minute = 18 * 60; minute < 23 * 60; minute += 10) {
      const ran = tickSolo(solo, flatAt(minute, 7));
      solo = ran.solo;
      expect(ran.turn.stages.filter((s) => s.part === 'setup')).toEqual([]);
    }
  });

  it('puts the choice to the player and lands the answer on the flat', () => {
    const { solo, flat, runId } = untilAsked();
    const run = solo.desk.director.running;
    const choice = run?.setup.choice?.options[0]?.kind;
    if (choice === undefined) throw new Error('the bit offers answers');
    expect(answerSolo(solo, 'd0-0-old', choice, flat.clock)).toBeNull();
    const done = answerSolo(solo, runId, choice, flat.clock);
    expect(done).not.toBeNull();
    if (done === null) return;
    expect(done.solo.desk.director.running).toBeNull();
    const landed = landSolo(done.solo, done.answered, flat, noShop);
    expect(landed.stage.part).toBe('outcome');
    expect(landed.agents).toHaveLength(flat.agents.length);
    expect(landed.landlord.patience).toBeGreaterThan(0);
  });
});

describe('a solo bit buys only through the real purse', () => {
  const answered = (who: string) => ({
    landed: true,
    stage: {
      runId: 'd2-600-x',
      bitId: 'x',
      part: 'outcome' as const,
      directions: [{ atMs: 0, ms: 400, beat: 'wait' as const }],
    },
    ripple: {
      needs: [],
      bonds: [],
      grudges: [],
      fondness: [],
      cleanliness: 0,
      patience: 0,
      buys: [{ who, buyableId: 'fridge-lock' }],
      cooks: [],
      scars: [],
      clearScars: [],
      nicknames: [],
    },
  });

  it('fits the lock and shows the receipt when the purse says yes', () => {
    expect(buyable('fridge-lock')).toBeDefined();
    const bought: string[] = [];
    const shop: SoloShop = {
      buy: (id) => {
        bought.push(id);
        return true;
      },
      cook: () => false,
    };
    const landed = landSolo(openSoloComedy('x'), answered(SOLO_PLAYER), flatAt(600), shop);
    expect(bought).toEqual(['fridge-lock']);
    expect(landed.solo.fittings).toEqual(['fridge-lock']);
    expect(landed.stage.directions.at(-1)).toMatchObject({
      beat: 'chip',
      chip: { kind: 'receipt', buyableId: 'fridge-lock' },
    });
  });

  it('moves nothing when the purse says no, and never spends for a roommate', () => {
    const refused = landSolo(openSoloComedy('x'), answered(SOLO_PLAYER), flatAt(600), noShop);
    expect(refused.solo.fittings).toEqual([]);
    expect(refused.stage.directions).toHaveLength(1);
    const asked: string[] = [];
    const shop: SoloShop = {
      buy: (id) => {
        asked.push(id);
        return true;
      },
      cook: () => true,
    };
    landSolo(openSoloComedy('x'), answered('billpayer'), flatAt(600), shop);
    expect(asked).toEqual([]);
  });

  it('waits for a player who left before answering, and asks from the top', () => {
    const { solo, flat, runId } = untilAsked();
    const later = { ...flat, clock: { day: flat.clock.day + 1, minuteOfDay: 600 } };
    const away = tickSoloAway(solo, later);
    expect(away.desk).toBe(solo.desk);
    expect(away.binHours).not.toBe(solo.binHours);

    /* Without being asked again, the clock would answer for them on the spot. */
    expect(tickSolo(away, later).turn.answered).toHaveLength(1);
    const back = askAgain(away, later.clock);
    expect(back.setup).toMatchObject({ runId, part: 'setup' });
    const ran = tickSolo(back.solo, later);
    expect(ran.turn.answered).toEqual([]);
    expect(ran.solo.desk.director.running?.runId).toBe(runId);
  });

  it('has nothing to ask a player who left nothing open', () => {
    const solo = openSoloComedy('x');
    expect(askAgain(solo, { day: 2, minuteOfDay: 600 })).toEqual({ solo, setup: null });
  });
});
