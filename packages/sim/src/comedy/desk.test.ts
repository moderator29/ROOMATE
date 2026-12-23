import { describe, expect, it } from 'vitest';
import { COMEDY_TUNING, CULPRIT_CHOICES, VICTIM_CHOICES, buyable } from '@roomate/content';
import { openWallet } from '../economy/wallet.js';
import { emptyInventory } from '../items/owned.js';
import type { Holdings } from '../items/purchase.js';
import { createNeeds } from '../needs/needs.js';
import { flatScene, type FlatSceneInput } from './flatScene.js';
import type { ComedyScene } from './scene.js';
import {
  answerComedy,
  openComedyDesk,
  settleAnswered,
  tickComedyDesk,
  type Answered,
  type ComedyDesk,
  type DeskTurn,
} from './desk.js';

const PLAYER = 'p1';
const ALL_CHOICES = [...CULPRIT_CHOICES, ...VICTIM_CHOICES];

function scene(day: number, minute: number, extra: Partial<FlatSceneInput> = {}): ComedyScene {
  return flatScene({
    day,
    minute,
    players: [{ id: PLAYER, character: 'freeloader' }],
    facts: [],
    cleanliness: 80,
    critical: false,
    ...extra,
  });
}

/** Ticks a flat with one player in it, ten minutes at a time, until the wanted bit starts. */
function untilABit(
  wantPlayerChooser: boolean,
  extra: Partial<FlatSceneInput> = {},
): { desk: ComedyDesk; turn: DeskTurn; at: { day: number; minute: number } } {
  for (let seed = 1; seed < 200; seed += 1) {
    let desk = openComedyDesk(seed);
    for (let m = 0; m < 1440 * 2; m += 10) {
      const at = { day: 1 + Math.floor(m / 1440), minute: m % 1440 };
      const turn = tickComedyDesk(desk, scene(at.day, at.minute, extra));
      desk = turn.desk;
      const setup = turn.stages.find((s) => s.part === 'setup');
      if (setup === undefined) continue;
      if ((setup.choice?.chooserId === PLAYER) === wantPlayerChooser) return { desk, turn, at };
    }
  }
  throw new Error('no bit started in two days of a real flat');
}

describe('the comedy desk', () => {
  it('plays nothing to a flat with no player in it', () => {
    let desk = openComedyDesk(7);
    for (let m = 0; m < 1440; m += 10) {
      const turn = tickComedyDesk(desk, scene(1, m, { players: [] }));
      desk = turn.desk;
      expect(turn.stages.filter((s) => s.part === 'setup')).toEqual([]);
    }
  });

  it('puts the choice to the player and waits', () => {
    const { desk, turn } = untilABit(true);
    expect(turn.answered).toEqual([]);
    expect(desk.director.running?.chooserId).toBe(PLAYER);
  });

  it('refuses every answer that is not the chooser answering the live bit', () => {
    const { desk, at } = untilABit(true);
    const run = desk.director.running;
    if (run === null) throw new Error('a bit is waiting');
    const offered = run.setup.choice?.options.map((o) => o.kind) ?? [];
    const first = offered[0];
    const stranger = ALL_CHOICES.find((c) => !offered.includes(c));
    if (first === undefined || stranger === undefined) throw new Error('a bit offers five');

    expect(
      answerComedy(openComedyDesk(1), PLAYER, { runId: run.runId, choice: first }, at),
    ).toEqual({ ok: false, reason: 'no-bit' });
    expect(answerComedy(desk, PLAYER, { runId: 'd0-0-old', choice: first }, at)).toEqual({
      ok: false,
      reason: 'stale',
    });
    expect(answerComedy(desk, 'p2', { runId: run.runId, choice: first }, at)).toEqual({
      ok: false,
      reason: 'not-yours',
    });
    expect(answerComedy(desk, PLAYER, { runId: run.runId, choice: stranger }, at)).toEqual({
      ok: false,
      reason: 'not-offered',
    });

    const done = answerComedy(desk, PLAYER, { runId: run.runId, choice: first }, at);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.desk.director.running).toBeNull();
    expect(done.desk.clips).toHaveLength(1);
  });

  it('answers in character when the player lets the clock run out', () => {
    const { desk, at } = untilABit(true);
    const turn = tickComedyDesk(
      desk,
      scene(at.day, at.minute + COMEDY_TUNING.choiceTimeoutMinutes),
    );
    expect(turn.answered).toHaveLength(1);
    expect(turn.desk.director.running).toBeNull();
  });

  it('lets a roommate answer at once, in character', () => {
    // Hungry flatmates in the small hours and labelled food in the fridge;
    // the player is fed, so a roommate is the one caught at the fridge.
    const hungry = createNeeds({ hunger: 20 });
    const { turn } = untilABit(false, {
      players: [{ id: PLAYER, character: 'gymbro' }],
      facts: ['labelled-food'],
      mateNeeds: { boss: hungry, billpayer: hungry, freeloader: hungry },
    });
    expect(turn.answered).toHaveLength(1);
    expect(turn.desk.director.running).toBeNull();
    expect(turn.stages.map((s) => s.part)).toEqual(expect.arrayContaining(['setup', 'outcome']));
  });
});

describe('a bit buys only through the real purse', () => {
  const AT = { day: 2, minuteOfDay: 600 };
  const answered: Answered = {
    landed: true,
    stage: {
      runId: 'd2-600-x',
      bitId: 'x',
      part: 'outcome',
      directions: [{ atMs: 0, ms: 500, beat: 'wait' }],
    },
    ripple: {
      needs: [],
      bonds: [],
      grudges: [],
      fondness: [],
      cleanliness: 0,
      patience: 0,
      buys: [{ who: PLAYER, buyableId: 'fridge-lock' }],
      cooks: [],
      scars: [],
      clearScars: [],
      nicknames: [],
    },
  };
  const purse = (balance: number): Holdings => ({
    wallet: openWallet(PLAYER, balance, AT),
    inventory: emptyInventory(),
  });

  it('charges the catalogue price and puts a receipt on the outcome', () => {
    const price = buyable('fridge-lock')?.priceMinor ?? 0;
    const done = settleAnswered(answered, { [PLAYER]: purse(100_000) }, AT);
    expect(done.holdings[PLAYER]?.wallet.balanceMinor).toBe(100_000 - price);
    expect(done.bought).toEqual(['fridge-lock']);
    expect(done.stage.directions.at(-1)).toEqual({
      atMs: 500,
      ms: 0,
      beat: 'chip',
      who: PLAYER,
      chip: { kind: 'receipt', buyableId: 'fridge-lock' },
    });
  });

  it('moves nothing and shows no receipt when the purse says no', () => {
    const broke = { [PLAYER]: purse(0) };
    const done = settleAnswered(answered, broke, AT);
    expect(done.holdings).toBe(broke);
    expect(done.stage).toBe(answered.stage);
    expect(done.bought).toEqual([]);
  });
});

describe('a player who is still arriving', () => {
  it('is never rolled for, and the dice are untouched by the wait', () => {
    const opened = openComedyDesk(11);
    let desk = opened;
    for (let m = 0; m < 300; m += 1) {
      const turn = tickComedyDesk(desk, { ...scene(1, 600 + m), arriving: true });
      desk = turn.desk;
      expect(turn.stages).toEqual([]);
    }
    expect(desk.director.rng).toEqual(opened.director.rng);
    expect(desk.director.nextCheckAt).toBeGreaterThan(1440 + 600 + 299);
  });
});

describe('a player in the middle of a job', () => {
  const at = (minute: number, busy: boolean): ComedyScene => {
    const flat = scene(1, minute);
    return { ...flat, actors: flat.actors.map((a) => (a.isPlayer ? { ...a, busy } : a)) };
  };

  it('is left to finish, with the dice untouched, and gets his scene after', () => {
    const opened = openComedyDesk(11);
    let desk = opened;
    for (let m = 0; m < 300; m += 1) {
      const turn = tickComedyDesk(desk, at(600 + m, true));
      desk = turn.desk;
      expect(turn.stages).toEqual([]);
    }
    expect(desk.director.rng).toEqual(opened.director.rng);
    let started = false;
    for (let m = 300; m < 600 && !started; m += 1) {
      const turn = tickComedyDesk(desk, at(600 + m, false));
      desk = turn.desk;
      started = turn.stages.length > 0;
    }
    expect(started).toBe(true);
  });

  it('is cast in nothing while his friend plays on', () => {
    const friends = [
      { id: PLAYER, character: 'freeloader' as const, busy: true },
      { id: 'p2', character: 'boss' as const },
    ];
    let bits = 0;
    for (let seed = 1; seed < 60; seed += 1) {
      let desk = openComedyDesk(seed);
      for (let m = 0; m < 1440; m += 10) {
        const turn = tickComedyDesk(desk, scene(1, m, { players: friends }));
        const run = turn.desk.director.running;
        if (run !== null && desk.director.running === null) {
          bits += 1;
          expect(Object.values(run.cast)).not.toContain(PLAYER);
          expect(run.bystanders).not.toContain(PLAYER);
        }
        desk = turn.desk;
      }
    }
    expect(bits).toBeGreaterThan(0);
  });
});
