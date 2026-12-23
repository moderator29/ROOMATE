import { describe, expect, it } from 'vitest';
import type { CrowdPerson } from '@roomate/sim';
import { ARRIVAL_ROOM, createArrivalRoom } from './arrivalRoom.ts';

const at = (id: string, x: number): CrowdPerson => ({
  id,
  index: 0,
  tier: 'middle',
  x,
  z: 0,
  facing: 0,
  speed: 0,
  activity: 'standing',
  look: { fur: '#000000', outfit: '#000000' } as unknown as CrowdPerson['look'],
  workwear: null,
  seatY: null,
  reason: null,
});
const seen = (
  room: ReturnType<typeof createArrivalRoom>,
  people: readonly CrowdPerson[],
  x: number,
  dt = 0.1,
): readonly string[] => {
  const now = [...people];
  room.step(now, { x, z: 0 }, { x: 1, z: 0 }, dt);
  return now.map((p) => p.id);
};

describe('room to arrive in', () => {
  const crowd = [at('on the spot', 0.4), at('behind him', -4), at('a few steps on', 3)];

  it('keeps back whoever stood where he lands, and nobody else', () => {
    expect(seen(createArrivalRoom(), crowd, 0)).toEqual(['a few steps on']);
  });

  it('never empties the shop he lands at: its keeper and its queue stay', () => {
    const shop = [at('keeper-mirek', 1.2), at('queue:door-late-shelf:0', 0.8), ...crowd];
    expect(seen(createArrivalRoom(), shop, 0)).toEqual([
      'keeper-mirek',
      'queue:door-late-shelf:0',
      'a few steps on',
    ]);
  });

  it('lets them back once he is well away, not in front of him', () => {
    const room = createArrivalRoom();
    seen(room, crowd, 0);
    for (let x = 0; x < ARRIVAL_ROOM.returnM; x += 0.5)
      expect(seen(room, crowd, x)).not.toContain('on the spot');
    expect(seen(room, crowd, ARRIVAL_ROOM.returnM + 1)).toContain('on the spot');
  });

  it('never hides somebody who walks up to him later', () => {
    const room = createArrivalRoom();
    seen(room, crowd, 0);
    expect(seen(room, [at('passing', 0.9)], 0)).toEqual(['passing']);
  });

  it('starts again when he is put down somewhere else', () => {
    const room = createArrivalRoom();
    seen(room, crowd, 60);
    expect(seen(room, crowd, 0)).toEqual(['a few steps on']);
  });

  it('lets nobody walk up through the lens while he is first seen, and anybody later', () => {
    const room = createArrivalRoom();
    seen(room, [], 0);
    const following = { ...at('from behind', -4), facing: Math.PI / 2 };
    const leaving = { ...at('gone past him', -2), facing: -Math.PI / 2 };
    expect(seen(room, [following, leaving], 0)).toEqual(['gone past him']);
    expect(seen(room, [{ ...following, id: 'later' }], 0, ARRIVAL_ROOM.holdS)).toEqual(['later']);
  });

  it('leaves a keeper behind the counter he lands at', () => {
    const room = createArrivalRoom();
    expect(seen(room, [at('keeper-mirek', 1.4), at('citizen-1', 1.4)], 0)).toEqual([
      'keeper-mirek',
    ]);
  });

  it('counts the hold from when the card lifts, and clears the way again then', () => {
    const room = createArrivalRoom();
    const step = (
      people: readonly CrowdPerson[],
      dt: number,
      shown: boolean,
    ): readonly string[] => {
      const now = [...people];
      room.step(now, { x: 0, z: 0 }, { x: 1, z: 0 }, dt, shown);
      return now.map((p) => p.id);
    };
    step([], 60, false);
    const following = { ...at('from behind', -4), facing: Math.PI / 2 };
    expect(step([at('beside the lens', -6), following], 0.1, true)).toEqual([]);
    expect(step([{ ...following, id: 'another' }], 0.1, true)).toEqual([]);
  });
});
