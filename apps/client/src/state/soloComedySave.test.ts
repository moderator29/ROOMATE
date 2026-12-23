import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import {
  createAgents,
  createClock,
  createHousehold,
  createLandlord,
  createNeeds,
  createRng,
  emptyLarder,
} from '@roomate/sim';
import {
  SOLO_PLAYER,
  answerSolo,
  landSolo,
  openSoloComedy,
  tickSolo,
  type SoloComedy,
  type SoloFlat,
  type SoloShop,
} from '../game/soloComedy.ts';
import { parseFlatSave } from './flatSave.ts';
import { toComedySave } from './soloComedySave.ts';

const DAY = { clock: createClock(), household: createHousehold(), needs: createNeeds() };
const noShop: SoloShop = { buy: () => false, cook: () => false };

function flatAt(day: number, minute: number): SoloFlat {
  return {
    clock: { day, minuteOfDay: minute },
    seed: 'save-test',
    character: 'gymbro',
    needs: createNeeds(),
    agents: createAgents(FLAT_3B, createRng(7), 'gymbro').agents,
    cleanliness: 70,
    landlord: createLandlord(),
    larder: emptyLarder(),
    arriving: false,
    busy: false,
  };
}

/** Evenings in the solo flat, every bit put to the player answered with its first option. */
function evenings(from: SoloComedy, days: readonly number[]): SoloComedy {
  let solo = from;
  for (const day of days) {
    for (let minute = 17 * 60; minute < 24 * 60; minute += 10) {
      const flat = flatAt(day, minute);
      const ran = tickSolo(solo, flat);
      solo = ran.solo;
      for (const done of ran.turn.answered) solo = landSolo(solo, done, flat, noShop).solo;
      const setup = ran.turn.stages.find((s) => s.part === 'setup');
      const kind = setup?.choice?.options[0]?.kind;
      if (setup?.choice?.chooserId !== SOLO_PLAYER || kind === undefined) continue;
      const done = answerSolo(solo, setup.runId, kind, flat.clock);
      if (done !== null) solo = landSolo(done.solo, done.answered, flat, noShop).solo;
    }
  }
  return solo;
}

/** The solo comedy after its trip through local storage. */
function reloaded(solo: SoloComedy): SoloComedy | undefined {
  const stored = JSON.parse(JSON.stringify({ ...DAY, comedy: toComedySave(solo) })) as unknown;
  return parseFlatSave(stored)?.comedy;
}

function playedFlat(): SoloComedy {
  for (let seed = 1; seed < 40; seed += 1) {
    const solo = evenings(openSoloComedy(`save-${String(seed)}`), [2, 3, 4]);
    if (solo.desk.memory.bits.length > 0 && solo.desk.director.running === null) return solo;
  }
  throw new Error('the flat never played a bit');
}

describe('the solo flat remembers its comedy across a reload', () => {
  const played = playedFlat();
  const back = reloaded({ ...played, binHours: 41.5, fittings: ['fridge-lock'] });

  it('brings back the memory, the director, the bin and the fittings', () => {
    expect(back?.desk.memory).toEqual(played.desk.memory);
    expect(back?.desk.director).toEqual(played.desk.director);
    expect(back?.desk.calledBackDay).toBe(played.desk.calledBackDay);
    expect(back?.binHours).toBe(41.5);
    expect(back?.fittings).toEqual(['fridge-lock']);
    expect(back?.at).toEqual(played.at);
  });

  it('plays on from a reload exactly as it would have without one', () => {
    if (back === undefined) throw new Error('nothing came back');
    const kept = evenings({ ...played, desk: { ...played.desk, clips: [] } }, [5, 6]);
    const restored = evenings(back, [5, 6]);
    expect(restored.desk.memory).toEqual(kept.desk.memory);
    expect(restored.desk.director).toEqual(kept.desk.director);
  });

  it('drops a bit still waiting on an answer, and moves nothing for it', () => {
    let solo = openSoloComedy('waiting');
    for (let seed = 1; solo.desk.director.running === null && seed < 60; seed += 1) {
      solo = openSoloComedy(`waiting-${String(seed)}`);
      for (
        let minute = 17 * 60;
        minute < 24 * 60 && solo.desk.director.running === null;
        minute += 10
      ) {
        solo = tickSolo(solo, flatAt(2, minute)).solo;
      }
    }
    expect(solo.desk.director.running).not.toBeNull();
    expect(reloaded(solo)?.desk.director.running).toBeNull();
  });

  it('keeps the day when the comedy part does not read, and starts the comedy fresh', () => {
    const stored = { ...DAY, comedy: { director: 'three raids' } };
    const save = parseFlatSave(stored);
    expect(save).toEqual(DAY);
  });

  it('refuses a scar or a fitting it has never heard of', () => {
    const good = toComedySave(played);
    const scarred = {
      ...good,
      memory: { ...good.memory, scars: [{ scar: 'moat', day: 2, untilDay: 9 }] },
    };
    expect(parseFlatSave({ ...DAY, comedy: scarred })?.comedy).toBeUndefined();
    expect(
      parseFlatSave({ ...DAY, comedy: { ...good, fittings: ['moat'] } })?.comedy,
    ).toBeUndefined();
  });
});
