import { describe, expect, it } from 'vitest';
import { NIGHT_TICKETS } from '@roomate/content';
import { programmeFor, seedFromString } from '@roomate/sim';
import { pickNight } from './Tonight.tsx';

const SEED = seedFromString('AB12');

describe('the night the phone shows', () => {
  it('picks a night from the same programme the server sells from', () => {
    for (let day = 1; day <= 14; day += 1) {
      const night = pickNight(day, SEED);
      expect(night).not.toBeNull();
      if (night === null) continue;
      const onDay = programmeFor(night.event.day, SEED).map((event) => event.id);
      expect(onDay).toContain(night.event.id);
      expect(night.event.day - day).toBeLessThan(NIGHT_TICKETS.onSaleDays);
    }
  });

  it('prefers a ticketed night tonight over a door night', () => {
    for (let day = 1; day <= 7; day += 1) {
      const tonight = programmeFor(day, SEED);
      const night = pickNight(day, SEED);
      if (tonight.some((event) => event.entry.kind === 'ticket')) {
        expect(night?.event.entry.kind).toBe('ticket');
      }
    }
  });
});
