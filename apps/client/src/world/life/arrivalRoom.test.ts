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
): readonly string[] => {
  const now = [...people];
  room.step(now, { x, z: 0 });
  return now.map((p) => p.id);
};

describe('room to arrive in', () => {
  const crowd = [at('on the spot', 0.4), at('behind him', -4), at('along the row', 9)];

  it('keeps back whoever stood where he lands, and nobody else', () => {
    expect(seen(createArrivalRoom(), crowd, 0)).toEqual(['along the row']);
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
    expect(seen(room, crowd, 0)).toEqual(['along the row']);
  });
});
