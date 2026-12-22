import { describe, expect, it } from 'vitest';
import { createClock, createHousehold, createNeeds } from '@roomate/sim';
import { openSoloComedy } from '../game/soloComedy.ts';
import { useGameStore } from '../game/store.ts';
import { useComedy } from './comedy.ts';
import { parseFlatSave, useFlatSave } from './flatSave.ts';

const DAY = { clock: createClock(), household: createHousehold(), needs: createNeeds() };

describe('the saved day', () => {
  it('reads back what was written', () => {
    expect(parseFlatSave(JSON.parse(JSON.stringify(DAY)))).toEqual(DAY);
  });

  it('keeps who has been met and the days fed, and drops a name nobody has', () => {
    const day = { ...DAY, met: ['freeloader', 'boss'], daysFed: 2 };
    const back = parseFlatSave(JSON.parse(JSON.stringify(day)));
    expect(new Set(back?.met)).toEqual(new Set(['freeloader', 'boss']));
    expect(back?.daysFed).toBe(2);
    expect(parseFlatSave({ ...DAY, met: ['nobody'] })?.met).toEqual([]);
  });

  it('refuses anything that is not a day, rather than starting from nonsense', () => {
    expect(parseFlatSave(null)).toBeNull();
    expect(parseFlatSave('day 6')).toBeNull();
    expect(parseFlatSave({ ...DAY, clock: { day: 0, minuteOfDay: 10 } })).toBeNull();
    expect(parseFlatSave({ ...DAY, clock: { day: 2, minuteOfDay: 1440 } })).toBeNull();
    expect(parseFlatSave({ ...DAY, needs: { ...DAY.needs, energy: 140 } })).toBeNull();
    expect(
      parseFlatSave({ ...DAY, household: { ...DAY.household, rentPaidThroughDay: -1 } }),
    ).toBeNull();
  });
});

describe('starting again', () => {
  it('forgets the running day, so the next flat starts fresh', () => {
    useGameStore.getState().patch({ clock: { day: 9, minuteOfDay: 600 } });
    useFlatSave.getState().reset();
    expect(useGameStore.getState().clock).toEqual({ day: 1, minuteOfDay: 0 });
  });

  it("forgets the flat's comedy memory too", () => {
    useComedy.getState().keepSolo(openSoloComedy('old raccoon'));
    useFlatSave.getState().reset();
    expect(useComedy.getState().soloFlat).toBeNull();
  });
});
