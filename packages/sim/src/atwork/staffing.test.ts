/**
 * The Mend's people come from the rota: who is there depends on the hour.
 *
 * Before this, the Mend drew Wren at the desk, Odo at the pharmacy and Dr
 * Lark, Pip and Sol on their rounds at every hour of every day, so the
 * hospital had its day staff at three in the morning and nobody on nights.
 * Day 1 is a Friday, so day 6 is a Wednesday and day 8 a Friday.
 */

import { describe, expect, it } from 'vitest';
import { MEND_CROWD, MEND_ROUNDS, workplaceById, type WorkplaceDef } from '@roomate/content';
import { rotaMinute } from './rota.js';
import { nextOnAt, staffCrowd, whoIsOn } from './staffing.js';

const WEDNESDAY = 6;
const FRIDAY = 8;

function mend(): WorkplaceDef {
  const place = workplaceById('the-mend');
  if (place === undefined) throw new Error('the Mend has no workplace');
  return place;
}

function crowdAt(day: number, hour: number) {
  return staffCrowd(MEND_CROWD, mend(), rotaMinute({ day, minuteOfDay: hour * 60 }), MEND_ROUNDS);
}

describe('the Mend by day', () => {
  const crowd = crowdAt(WEDNESDAY, 11);

  it('has a nurse on the desk and the pharmacist at the counter, in their kit', () => {
    expect(crowd.posted.map((p) => p.id).sort()).toEqual([
      'the-mend/front-desk',
      'the-mend/pharmacy',
    ]);
    const desk = crowd.posted.find((p) => p.id === 'the-mend/front-desk');
    expect(desk?.model).toBe('nurse');
    expect(desk?.worn?.body).toBe('kit-mend-tunic');
  });

  it('has the doctor, the ward nurse and the floor nurse on their rounds', () => {
    expect(crowd.walkers.map((w) => w.name).sort()).toEqual(['Dr Lark', 'Pip', 'Sol']);
    expect(crowd.escort?.walkerId).toBe('pip');
  });
});

describe('the Mend at three on a Friday morning', () => {
  const crowd = crowdAt(FRIDAY, 3);

  it('has the Night Nurse on the desk, in her clogs', () => {
    const desk = crowd.posted.find((p) => p.id === 'the-mend/front-desk');
    expect(desk?.worn?.feet).toBe('kit-clogs');
    expect(crowd.posted).toHaveLength(1);
  });

  it('has only the night ward nurse walking, and she can still lead a patient', () => {
    expect(crowd.walkers.map((w) => w.name)).toEqual(['Fen']);
    expect(crowd.escort?.walkerId).toBe(MEND_ROUNDS.nurse.id);
  });
});

describe("who's on", () => {
  it('names each post, who is on it and until when', () => {
    const lines = whoIsOn('the-mend', { day: WEDNESDAY, minuteOfDay: 11 * 60 });
    const desk = lines.find((line) => line.postId === 'front-desk');
    expect(desk).toMatchObject({ name: 'Wren', untilMinute: 19 * 60, onBreak: false });
    expect(lines.find((line) => line.postId === 'pharmacy')?.name).toBe('Odo');
  });

  it('says when a shut counter opens again, and who opens it', () => {
    const next = nextOnAt('venue-corner-shop', 'counter', {
      day: WEDNESDAY,
      minuteOfDay: 23.5 * 60,
    });
    expect(next).toEqual({ name: 'Mirek', minuteOfDay: 7 * 60, day: WEDNESDAY + 1 });
  });
});
