import { describe, expect, it } from 'vitest';
import {
  COOKING,
  COOK_CUTS,
  COOK_CUTS_SPARE,
  COOK_TIPS,
  GAME_KIT,
  RECIPES,
  foodFor,
  recipe,
  type RecipeDef,
} from '@roomate/content';
import {
  boardFor,
  browned,
  canPlate,
  cookedPlate,
  cookingRules,
  createCooking,
  fedPast,
  stepCooking,
  tippedIn,
  type CookPiece,
  type CookState,
} from './cooking.js';
import { replayGame, startRun, tickRun, type GameInput } from './kit.js';

/** A pair of scripted hands: how steady the knife is, and what the thumb does with the spoon. */
interface Hands {
  /** Ticks a cut can be off the beat, each way. */
  readonly shaky: number;
  /** Where the thumb is, given the pan. */
  readonly stir: (state: CookState, turn: number) => readonly [number, number];
  /** How brown the pan is when he calls it. */
  readonly calls: number;
}

/** Round and round, in and out, this many ticks to a turn. */
function round(ticks: number, far: number) {
  return (_state: CookState, turn: number): readonly [number, number] => {
    const reach = far * (0.7 + 0.3 * Math.sin(turn / 53));
    const at = (turn / ticks) * Math.PI * 2;
    return [Math.round(Math.cos(at) * reach), Math.round(Math.sin(at) * reach)];
  };
}

const STILL: Hands['stir'] = () => [0, 0];

const HANDS = {
  /** Has done it a few times: near the beat, a steady round between jobs. */
  practised: { shaky: 4, stir: round(120, 72), calls: 1.02 },
  /** A careful first go: off the beat, stirs between jobs with rests, calls it a bit early. */
  first: {
    shaky: 12,
    stir: (state, turn) => (turn % 300 < 190 ? round(165, 58)(state, turn) : [0, 0]),
    calls: 0.92,
  },
  frantic: { shaky: 10, stir: round(38, 100), calls: 0.95 },
  /** Never touches the spoon. */
  idle: { shaky: 6, stir: STILL, calls: 1 },
} satisfies Record<string, Hands>;

function potOf(id: string): RecipeDef {
  const def = recipe(id);
  if (def === undefined) throw new Error(`no ${id}`);
  return def;
}

function play(recipeId: string, hands: Hands, seed: number): CookState {
  const def = potOf(recipeId);
  let state = createCooking({ board: boardFor(def), heated: def.appliance === 'cooker' }, seed);
  /* The hands' own dice, apart from the pan's. */
  let dice = seed * 7919 + 13;
  const shake = (): number => {
    dice = (dice * 1103515245 + 12345) % 2147483648;
    return ((dice / 2147483648) * 2 - 1) * hands.shaky;
  };
  let load = -1;
  let next = 1;
  let off = 0;
  let turn = 0;
  let at: readonly [number, number] = [0, 0];
  for (let tick = 0; tick < 9000 && state.phase === 'cook'; tick += 1) {
    if (state.load !== load) {
      load = state.load;
      next = 1;
      off = shake();
    }
    const on = state.board[load];
    const beats: readonly number[] = COOKING.chop.beatTicks;
    const past = fedPast(state) * (beats[load] ?? 33);
    /* One thumb: with the food at the knife, the pan is on its own. */
    const cutting = on !== undefined && past > -12;
    let tap = false;
    if (on !== undefined && past >= next * (beats[load] ?? 33) + off) {
      tap = cutting && next < on.length;
      next += 1;
      off = shake();
    }
    if (!cutting && state.pieces.length > 0) {
      turn += 1;
      if (tick % GAME_KIT.readEvery === 0) at = hands.stir(state, turn);
    }
    const input: GameInput = {
      tap,
      x: at[0],
      y: at[1],
      act: canPlate(state) && browned(state.pieces) >= hands.calls,
    };
    state = stepCooking(state, input);
  }
  return state;
}

const POT = potOf('pot-of-plenty');

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

/** Sixty whole games at a time: a busy machine gets longer. */
const LONG_MS = 60_000;

/** Sixty pots of plenty by the same hands. */
function sixty(hands: Hands) {
  const plates = SEEDS.map((seed) => cookedPlate(play('pot-of-plenty', hands, seed)));
  return {
    good: plates.filter((p) => p.grade === 'good').length,
    fine: plates.filter((p) => p.grade === 'fine').length,
    poor: plates.filter((p) => p.grade === 'poor').length,
    over: plates.reduce((sum, p) => sum + p.over, 0) / plates.length,
    faults: plates.map((p) => p.fault),
  };
}

describe('the juggle', () => {
  it(
    'puts the first load in the pan while the next is still on the board',
    () => {
      for (const def of RECIPES.filter((one) => one.appliance === 'cooker')) {
        expect(boardFor(def).length, def.id).toBeGreaterThanOrEqual(2);
      }
      let state = createCooking({ board: boardFor(POT), heated: true }, 1);
      while (state.load === 0) state = stepCooking(state, { tap: false, x: 0, y: 0, act: false });
      const raw = browned(state.pieces);
      while (state.load === 1) state = stepCooking(state, { tap: false, x: 0, y: 0, act: true });
      expect(browned(state.pieces)).toBeGreaterThan(raw);
      /* "Plate it" is not taken while there is food on the board. */
      expect(state.phase).toBe('cook');
    },
    LONG_MS,
  );

  it(
    'gives a careful first go a decent, slightly wrong plate',
    () => {
      const { good, poor } = sixty(HANDS.first);
      expect(poor).toBeLessThanOrEqual(9);
      expect(good).toBeLessThanOrEqual(15);
    },
    LONG_MS,
  );

  it(
    'gives practised hands a good plate more often than not, and never a poor one',
    () => {
      const { good, poor } = sixty(HANDS.practised);
      expect(good).toBeGreaterThan(30);
      expect(poor).toBe(0);
    },
    LONG_MS,
  );

  it(
    'hardly ever rewards leaving the spoon alone, and puts frantic food on the floor',
    () => {
      expect(sixty(HANDS.idle).good).toBeLessThanOrEqual(2);
      const frantic = sixty(HANDS.frantic);
      expect(frantic.over).toBeGreaterThan(2);
      expect(frantic.good).toBeLessThan(sixty(HANDS.practised).good);
      expect(sixty(HANDS.practised).over).toBeLessThan(0.5);
    },
    LONG_MS,
  );

  it(
    'plays the same from the same seed',
    () => {
      expect(play('long-stew', HANDS.first, 5)).toEqual(play('long-stew', HANDS.first, 5));
    },
    LONG_MS,
  );
});

describe('the board', () => {
  const NOTHING: GameInput = { tap: false, x: 0, y: 0, act: false };
  const board = [{ itemId: 'carrot-bunch', length: 6 }] as const;
  const { leadTicks, beatTicks } = COOKING.chop;
  /** Taps on the ticks a slice count has passed the knife. */
  function cutAt(...slices: readonly number[]): CookState {
    let state = createCooking({ board, heated: true }, 1);
    const ticks = slices.map((past) => Math.round(leadTicks[0] + past * beatTicks[0]));
    while (state.load === 0) {
      state = stepCooking(state, { ...NOTHING, tap: ticks.includes(state.tick + 1) });
      if (state.events.some((event) => event.kind === 'paw')) break;
    }
    return state;
  }

  it('cuts even slices on the beat, and sends in what was never cut whole', () => {
    expect(cutAt(1, 2, 3, 4, 5).pieces.map((one) => one.size.toFixed(1))).toEqual(
      Array.from({ length: 6 }, () => '1.0'),
    );
    expect(cutAt().pieces.map((one) => one.size)).toEqual([6]);
    expect(cutAt(1, 2, 3, 4, 5).bestRun).toBe(5);
  });

  it('is not his paw: a cut at the very end loses the end', () => {
    const state = cutAt(1, 2, 3, 4, 5, 5.8);
    expect(state.events.map((event) => event.kind)).toContain('paw');
    expect(state.pieces).toHaveLength(5);
  });
});

describe('the plate', () => {
  const piece: CookPiece = {
    load: 0,
    size: 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    done: 1,
    age: 200,
    sat: 0,
    over: false,
  };
  const plate = (...done: readonly number[]) =>
    cookedPlate({ heated: true, bestRun: 0, pieces: done.map((one) => ({ ...piece, done: one })) });

  it('says what most went wrong, and nothing when it went right', () => {
    expect(plate(1, 1, 1, 1)).toMatchObject({ grade: 'good', fault: null, golden: 4 });
    expect(plate(2, 2, 2, 1)).toMatchObject({ grade: 'poor', fault: 'burnt', burnt: 3 });
    expect(plate(0.1, 0.2, 0.1, 1)).toMatchObject({ grade: 'poor', fault: 'raw', pale: 3 });
    const floor = [1, 1, 1, 1].map((done, i) => ({ ...piece, done, over: i > 0 }));
    expect(cookedPlate({ heated: true, bestRun: 0, pieces: floor })).toMatchObject({
      grade: 'poor',
      fault: 'floor',
      over: 3,
    });
    expect(
      cookedPlate({ heated: true, bestRun: 0, pieces: [{ ...piece, size: 6, done: 0.3 }] }).fault,
    ).toBe('lumps');
  });

  it('ends in smoke if nobody calls it', () => {
    let state = createCooking({ board: [{ itemId: 'carrot-bunch', length: 6 }], heated: true }, 2);
    const events: string[] = [];
    while (state.phase === 'cook' && state.tick < 9000) {
      state = stepCooking(state, { tap: false, x: 0, y: 0, act: false });
      for (const event of state.events)
        if (event.kind === 'plated') events.push(String(event.smoke));
    }
    expect(events).toEqual(['true']);
    expect(state.tick / 60).toBeLessThan(75);
  });
});

describe('as the kit runs it', () => {
  const rules = cookingRules({ board: boardFor(POT), heated: true });

  it('is over once the plate has had its moment, inside its longest run', () => {
    for (const plated of [true, false]) {
      const run = startRun(rules, 4);
      while (!rules.done(run.state)) {
        tickRun(run, { x: 0, y: 0, taps: 0, acts: plated && canPlate(run.state) ? 1 : 0 });
      }
      expect(run.state.tick - run.state.platedAt).toBe(COOKING.plateTicks);
      expect(run.tick).toBeLessThanOrEqual(rules.mostTicks);
      expect(replayGame(rules, 4, run.readings)).toEqual(run.state);
    }
  });
});

describe('what he bought is what he cuts', () => {
  const bought = [
    { itemId: 'tinned-tomatoes', count: 1 },
    { itemId: 'mushroom-box', count: 2 },
    { itemId: 'carrot-bunch', count: 1 },
  ];

  it('puts one of each on the board before any twice, and never a tin', () => {
    expect(boardFor(POT, bought).map((one) => one.itemId)).toEqual([
      'mushroom-box',
      'carrot-bunch',
      'mushroom-box',
    ]);
    expect(tippedIn(bought)).toEqual(['tinned-tomatoes']);
    for (const itemId of Object.keys(COOK_TIPS)) expect(COOK_CUTS[itemId], itemId).toBeUndefined();
  });

  it('is the same game whatever is on the board', () => {
    const plain = createCooking({ board: boardFor(POT), heated: true }, 9);
    const strip = ({ board: _board, ...rest }: CookState): unknown => rest;
    const taps = (tick: number): GameInput => ({
      tap: tick % 37 === 0,
      x: Math.round(Math.sin(tick / 19) * 60),
      y: Math.round(Math.cos(tick / 19) * 60),
      act: false,
    });
    for (const itemId of Object.keys(COOK_CUTS)) {
      const board = boardFor(POT, [{ itemId, count: 1 }]);
      expect(board.map((one) => one.itemId)).toEqual([itemId, itemId, itemId]);
      expect(board.map((one) => one.length)).toEqual(boardFor(POT).map((one) => one.length));
    }
    let a = plain;
    let b = createCooking({ board: boardFor(POT, bought), heated: true }, 9);
    for (let tick = 1; tick < 900; tick += 1) {
      a = stepCooking(a, taps(tick));
      b = stepCooking(b, taps(tick));
    }
    expect(strip(b)).toEqual(strip(a));
  });

  it('cuts and tips only what the shop sells as food, and always has a spare to cut', () => {
    for (const itemId of [...Object.keys(COOK_CUTS), ...Object.keys(COOK_TIPS)]) {
      expect(foodFor(itemId), itemId).toBeDefined();
    }
    for (const itemId of Object.values(COOK_CUTS_SPARE)) expect(COOK_CUTS[itemId]).toBeDefined();
    expect(boardFor(POT, [{ itemId: 'honey-jar', count: 3 }])).toEqual(boardFor(POT));
  });
});
