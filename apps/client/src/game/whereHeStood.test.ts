/**
 * He comes back to the game where he left it: the same spot, facing the same
 * way, wherever he was, and never a spot that belongs to another arrival.
 */

import { createElement as h } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAT_3B, FLAT_START, HOME_UNIT, INTERIORS, MOVEMENT, PORTALS } from '@roomate/content';
import { buildObstacles, interactSpot, isWalkable, roomAt, type Obstacles } from '@roomate/sim';
import { mount, openPage, settled } from '../hud/miniDom.testkit.ts';
import { useShowcase } from '../comedy/showcase/useShowcase.ts';
import { wipeSave } from '../state/wipe.ts';
import { Leaving } from '../ui/leaving.ts';
import { coastObstacles } from '../world/coast/play/coastGround.ts';
import { MARKET_ROW_OBSTACLES } from '../world/marketRow.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { onFreeFloor, standsAt } from '../world/place/standing.ts';
import { greenObstacles } from '../world/theGreen/greenPlan.ts';
import { useWhereHeOpens, type WhereHeOpens } from './useWhereHeOpens.ts';

const FLAT = buildObstacles(FLAT_3B);
const SPOT = { x: 4.05, z: 3.01, facing: 1.2 };
const place = usePlace.getState;

/** The mover's own word, for the arrival he is on. */
const stands = (at: typeof SPOT, floor: Obstacles = FLAT): void => {
  standsAt(at, place().arrivals, floor);
};

beforeEach(() => {
  place().startOver();
});

describe('left for another screen, he is kept where he stands', () => {
  it('to the millimetre, facing the same way, and nobody is moved by it', () => {
    const { arrivals } = place();
    stands(SPOT);
    place().holdSpot();
    expect(place().landing).toEqual(SPOT);
    expect(place().arrivals).toBe(arrivals);
  });

  const floors: readonly (readonly [string, Obstacles])[] = [
    ...Object.entries(INTERIORS).map(([id, home]) => [id, buildObstacles(home)] as const),
    ['the street', MARKET_ROW_OBSTACLES],
    ['the green', greenObstacles()],
    ['the coast', coastObstacles()],
  ];
  it.each(floors)('in %s', (id, floor) => {
    const { minX, maxX, minZ, maxZ } = floor.arena;
    const spots = [];
    for (let i = 1; i < 24; i += 1)
      for (let k = 1; k < 24; k += 1) {
        const at = { x: minX + ((maxX - minX) * i) / 24, z: minZ + ((maxZ - minZ) * k) / 24 };
        if (isWalkable(at.x, at.z, MOVEMENT.radius, floor)) spots.push({ ...at, facing: -2 });
      }
    const near = spots[Math.floor(spots.length / 2)];
    if (near === undefined) throw new Error(`nowhere to stand in ${id}`);
    place().placeAt(id, { x: 0, z: 0, facing: 0 });
    place().settle();
    stands(near, floor);
    place().holdSpot();
    expect(place()).toMatchObject({ place: id, landing: near });
  });

  it('beside a seat or a bed, on free floor and still indoors', () => {
    let seats = 0;
    for (const home of Object.values(INTERIORS)) {
      const floor = buildObstacles(home);
      for (const thing of home.objects.filter((o) =>
        /(sofa|bed|chair|stool|bench)$/.test(o.kind),
      )) {
        const inside = roomAt(home, thing.x, thing.z) !== null;
        for (const at of [interactSpot(thing), { x: thing.x, z: thing.z }]) {
          const free = onFreeFloor({ ...at, facing: 0.5 }, floor);
          const said = `${home.id} ${thing.id}`;
          expect(free, said).not.toBeNull();
          if (free === null) continue;
          expect(isWalkable(free.x, free.z, MOVEMENT.radius, floor), said).toBe(true);
          expect(free.facing).toBe(0.5);
          if (inside) expect(roomAt(home, free.x, free.z), said).not.toBeNull();
          expect(Math.hypot(free.x - at.x, free.z - at.z), said).toBeLessThan(2);
          seats += 1;
        }
      }
    }
    expect(seats).toBeGreaterThan(20);
  });
});

describe('a spot from before he was put somewhere else counts for nothing', () => {
  const door = PORTALS.find(({ from, to }) => from === HOME_UNIT && to !== null);

  it('after a door or a lift, on the way through it and on the far side', () => {
    if (door === undefined) throw new Error('home has no way out');
    stands(SPOT);
    place().take(door, 0);
    const { landing } = place();
    place().holdSpot();
    expect(place().landing).toEqual(landing);
    place().settle();
    place().holdSpot();
    expect(place().landing).toEqual(landing);
  });

  it('after a cab, a flight or a journey on the map', () => {
    stands(SPOT);
    const far = { x: -7, z: 12, facing: 2 };
    place().placeAt('somewhere-else', far);
    place().settle();
    place().holdSpot();
    expect(place().landing).toEqual(far);
  });

  it('for a new raccoon', () => {
    stands(SPOT);
    place().holdSpot();
    wipeSave();
    expect(place()).toMatchObject({ place: HOME_UNIT, landing: FLAT_START });
  });
});

describe('the game, opened again', () => {
  let shown: WhereHeOpens | null = null;
  let leave: () => Promise<void> = () => Promise.resolve();
  const Game = (): null => {
    shown = useWhereHeOpens();
    return null;
  };
  const open = async (leaving = false): Promise<void> => {
    leave = await mount(h(Leaving, { value: leaving }, h(Game)));
  };
  beforeEach(() => {
    openPage();
    useShowcase.setState({ run: null, resume: null });
  });
  afterEach(async () => {
    await leave();
    vi.unstubAllGlobals();
  });

  it('keeps the spot the moment it is being left, and opens on it', async () => {
    stands(SPOT);
    await open(true);
    await leave();
    await open();
    expect(shown).toEqual({ start: { ...SPOT, speed: 0 }, handback: null });
  });

  it('opens where he walked to after the night showcase, not where it handed him back', async () => {
    await open();
    await settled(() => {
      useShowcase.getState().close([9.3, 2.4]);
    });
    expect(shown).toMatchObject({ start: { x: 9.3, z: 2.4 }, handback: 1 });
    await leave();
    stands(SPOT);
    place().holdSpot();
    await open();
    expect(shown).toEqual({ start: { ...SPOT, speed: 0 }, handback: null });
  });
});
