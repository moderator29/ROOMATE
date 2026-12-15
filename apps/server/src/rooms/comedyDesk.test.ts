import { describe, expect, it } from 'vitest';
import { COMEDY_TUNING, CULPRIT_CHOICES, VICTIM_CHOICES, buyable } from '@roomate/content';
import {
  createNeeds,
  emptyInventory,
  openWallet,
  type Holdings,
  type SimClock,
} from '@roomate/sim';
import {
  COMEDY_CHOICES,
  comedyChoiceIntentSchema,
  comedyStageSchema,
  type ComedyChoiceIntent,
} from '@roomate/shared';
import {
  answerComedy,
  openComedyDesk,
  settleAnswered,
  tickComedyDesk,
  type Answered,
  type ComedyDesk,
  type DeskScene,
  type DeskTurn,
} from './comedyDesk.js';

const PLAYER = 'p1';

function scene(clock: SimClock, players: DeskScene['players']): DeskScene {
  return { clock, players, facts: [], cleanliness: 80, critical: false };
}

/** Ticks a flat with one player in it, minute by minute, until a bit starts. */
function untilABit(
  wantPlayerChooser: boolean,
  extra: Partial<DeskScene> = {},
): {
  desk: ComedyDesk;
  turn: DeskTurn;
  clock: SimClock;
} {
  for (let seed = 1; seed < 200; seed += 1) {
    let desk = openComedyDesk(seed);
    for (let m = 0; m < 1440 * 2; m += 10) {
      const clock = { day: 1 + Math.floor(m / 1440), minuteOfDay: m % 1440 };
      const turn = tickComedyDesk(desk, {
        ...scene(clock, [{ id: PLAYER, character: 'freeloader' }]),
        ...extra,
      });
      desk = turn.desk;
      const setup = turn.stages.find((s) => s.part === 'setup');
      if (setup === undefined) continue;
      const playerChooses = setup.choice?.chooserId === PLAYER;
      if (playerChooses === wantPlayerChooser) return { desk, turn, clock };
    }
  }
  throw new Error('no bit started in two days of a real flat');
}

describe('the comedy desk', () => {
  it('speaks the same ten answers as the content', () => {
    expect([...COMEDY_CHOICES].sort()).toEqual([...CULPRIT_CHOICES, ...VICTIM_CHOICES].sort());
  });

  it('plays nothing to an empty flat', () => {
    let desk = openComedyDesk(7);
    for (let m = 0; m < 1440; m += 10) {
      const turn = tickComedyDesk(desk, scene({ day: 1, minuteOfDay: m }, []));
      desk = turn.desk;
      expect(turn.stages.filter((s) => s.part === 'setup')).toEqual([]);
    }
  });

  it('puts the choice to the player, and every stage fits the wire', () => {
    const { desk, turn } = untilABit(true);
    for (const stage of turn.stages) expect(comedyStageSchema.safeParse(stage).success).toBe(true);
    expect(turn.answered).toEqual([]);
    expect(desk.director.running?.chooserId).toBe(PLAYER);
  });

  it('refuses every answer that is not the chooser answering the live bit', () => {
    const { desk, clock } = untilABit(true);
    const run = desk.director.running;
    if (run === null) throw new Error('a bit is waiting');
    const offered = run.setup.choice?.options.map((o) => o.kind) ?? [];
    const first = offered[0];
    if (first === undefined) throw new Error('the bit offers answers');
    const stranger = COMEDY_CHOICES.find((c) => !offered.includes(c));
    if (stranger === undefined) throw new Error('some answer is not offered');
    const intent = (choice: ComedyChoiceIntent['choice'], runId = run.runId): ComedyChoiceIntent =>
      comedyChoiceIntentSchema.parse({ runId, choice });

    expect(answerComedy(openComedyDesk(1), PLAYER, intent(first), clock)).toEqual({
      ok: false,
      reason: 'no-bit',
    });
    expect(answerComedy(desk, PLAYER, intent(first, 'd0-0-old'), clock)).toEqual({
      ok: false,
      reason: 'stale',
    });
    expect(answerComedy(desk, 'p2', intent(first), clock)).toEqual({
      ok: false,
      reason: 'not-yours',
    });
    expect(answerComedy(desk, PLAYER, intent(stranger), clock)).toEqual({
      ok: false,
      reason: 'not-offered',
    });

    const done = answerComedy(desk, PLAYER, intent(first), clock);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.desk.director.running).toBeNull();
    expect(done.desk.clips).toHaveLength(1);
    expect(comedyStageSchema.safeParse(done.answered.stage).success).toBe(true);
  });

  it('answers in character when the player lets the clock run out', () => {
    const { desk, clock } = untilABit(true);
    const later = { ...clock, minuteOfDay: clock.minuteOfDay + COMEDY_TUNING.choiceTimeoutMinutes };
    const turn = tickComedyDesk(desk, scene(later, [{ id: PLAYER, character: 'freeloader' }]));
    expect(turn.answered).toHaveLength(1);
    expect(turn.desk.director.running).toBeNull();
  });

  it('lets a roommate answer at once, in character', () => {
    // Hungry flatmates in the small hours, labelled food in the fridge: the
    // player is fed, so a roommate is the one caught at the fridge.
    const hungry = createNeeds({ hunger: 20 });
    const { turn } = untilABit(false, {
      players: [{ id: PLAYER, character: 'gymbro' }],
      facts: ['labelled-food'],
      mateNeeds: { boss: hungry, billpayer: hungry, freeloader: hungry, bosslady: hungry },
    });
    expect(turn.answered).toHaveLength(1);
    expect(turn.desk.director.running).toBeNull();
    expect(turn.stages.map((s) => s.part)).toEqual(expect.arrayContaining(['setup', 'outcome']));
  });
});

describe('a bit buys only through the real purse', () => {
  const AT: SimClock = { day: 2, minuteOfDay: 600 };
  const answered: Answered = {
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
  });
});
