import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { NO_RESERVATIONS } from '../ai/reservations.js';
import { findInteraction } from './catalogue.js';
import { seatingFor } from './seating.js';

/*
 * The action button asks after every job in reach many times a second. When
 * the room's chairs were measured again for each, one flat's tick cost six
 * times what it had. What is counted is the measuring, which no slow machine
 * can change.
 */
describe('what a seat costs to find', () => {
  const television = FLAT_3B.objects.find(({ kind }) => kind === 'tv');
  const watch = television === undefined ? undefined : findInteraction('tv', 'watch');

  it('measures the room once, however often it is asked and whoever sits', () => {
    if (television === undefined || watch === undefined) throw new Error('no television in 3B');
    let read = 0;
    const objects = FLAT_3B.objects.map((object) =>
      object.id === television.id
        ? object
        : new Proxy(object, {
            get(of, key) {
              if (key === 'rotation') read += 1;
              return Reflect.get(of, key) as unknown;
            },
          }),
    );
    const first = seatingFor({ objects }, television, watch, NO_RESERVATIONS, 'a');
    const measured = read;
    expect(measured).toBeGreaterThan(0);
    const { on } = first ?? { on: null };
    if (on === null) throw new Error('nowhere to watch from');

    const taken = { [`${on.objectId}#${String(on.seat)}`]: 'a' };
    for (let i = 0; i < 100; i += 1) {
      expect(seatingFor({ objects }, television, watch, taken, 'a')?.on).toEqual(on);
      expect(seatingFor({ objects }, television, watch, taken, 'b')?.on).not.toEqual(on);
    }
    expect(read).toBe(measured);
  });
});
