import { describe, expect, it } from 'vitest';
import { COOKING_LINES, recipe } from '@roomate/content';
import {
  boardFor,
  browned,
  cookedPlate,
  createCooking,
  createNeeds,
  fedPast,
  stepCooking,
  type CookedPlate,
} from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useLarder } from '../../screens/larder/larderStore.ts';
import { useJar } from '../../state/jar.ts';
import { useThings } from '../../state/things.ts';
import { opinionOf, serveUp } from './serveUp.ts';

const BEST: CookedPlate = {
  golden: 15,
  pale: 0,
  burnt: 0,
  over: 0,
  bestRun: 15,
  grade: 'good',
  fault: null,
};
const WORST: CookedPlate = {
  golden: 0,
  pale: 0,
  burnt: 4,
  over: 11,
  bestRun: 0,
  grade: 'poor',
  fault: 'floor',
};

const DAY = 2;
const SHOPPING = ['long-rice', 'white-onion', 'spring-onion', 'garlic-bulb'];

/** A whole game, played to the best plate or the worst, on the way to dinner. */
function playedTo(result: 'best' | 'worst'): void {
  const def = recipe('pot-of-plenty');
  if (def === undefined) throw new Error('no recipe');
  let state = createCooking({ board: boardFor(def), heated: true }, 3);
  while (state.phase === 'cook') {
    const past = fedPast(state);
    const cut = result === 'best' && past > 0 && past - state.lastCut >= 1;
    const on = state.board[state.load];
    const turn = state.tick / 19;
    state = stepCooking(state, {
      tap: cut && on !== undefined && past < on.length - 0.5,
      x: result === 'best' ? Math.round(Math.cos(turn) * 70) : 0,
      y: result === 'best' ? Math.round(Math.sin(turn) * 70) : 0,
      plate: result === 'best' && browned(state.pieces) > 1,
    });
  }
  expect(cookedPlate(state).grade).toBe(result === 'best' ? 'good' : 'poor');
}

/** The same shopping, one pot, one portion eaten: everything the player has afterwards. */
function evening(result: 'best' | 'worst' | 'walked out') {
  useThings.getState().reset();
  useLarder.getState().reset();
  useJar.getState().reset();
  useGameStore.setState({ needs: { ...createNeeds(), hunger: 30, sanity: 50 } });
  const items = SHOPPING.map((itemId, i) => ({
    id: i + 1,
    itemId,
    count: 2,
    place: 'carried' as const,
    acquiredDay: DAY,
    paidMinor: 400,
    stacks: true,
  }));
  useThings.setState({ items, nextId: 9, inventory: { items, nextId: 9 } });
  expect(useLarder.getState().putAwayAll(DAY).ok).toBe(true);
  const purse = useJar.getState().ledger;
  const { household } = useGameStore.getState();

  if (result !== 'walked out') playedTo(result);
  const dinner = serveUp('pot-of-plenty', 'cooker', DAY);
  const pot = useLarder.getState().meals[0];
  if (pot === undefined) throw new Error('no dinner');
  const ate = useLarder.getState().eatLine(pot.id, DAY);
  return {
    left: {
      dinner,
      ate,
      needs: useGameStore.getState().needs,
      household: useGameStore.getState().household === household,
      shopping: useThings.getState().items,
      meals: useLarder.getState().meals,
      places: useLarder.getState().places,
      purse: useJar.getState().ledger === purse,
    },
  };
}

describe('dinner, however it came out', () => {
  it('uses the same shopping, feeds the same and moves nothing else', () => {
    const best = evening('best');
    const worst = evening('worst');
    const walkedOut = evening('walked out');
    expect(best.left.dinner.ok).toBe(true);
    expect(best.left.needs.hunger).toBeGreaterThan(55);
    expect(best.left.shopping.reduce((sum, line) => sum + line.count, 0)).toBe(4);
    expect(best.left.purse).toBe(true);
    expect(best.left.household).toBe(true);
    expect(worst.left).toEqual(best.left);
    expect(walkedOut.left).toEqual(best.left);
  });

  it('changes what is said about it', () => {
    expect(COOKING_LINES.good).toContain(opinionOf(BEST));
    expect(COOKING_LINES.floor).toContain(opinionOf(WORST));
  });
});
