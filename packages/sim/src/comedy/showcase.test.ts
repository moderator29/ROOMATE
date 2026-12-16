import { describe, expect, it } from 'vitest';
import { CLOCK, FLAT_SHOWCASE } from '@roomate/content';
import { answerComedy, openComedyDesk } from './desk.js';
import { flatScene } from './flatScene.js';
import type { ComedyScene } from './scene.js';
import {
  NO_SHOWCASE,
  showcaseOwed,
  showcaseNightMinute,
  showcaseDone,
  showcaseDue,
  startShowcase,
} from './showcase.js';

const PLAYER = 'local';
const ARRIVED = CLOCK.startDay * 1440 + CLOCK.startHour * 60;

function scene(day: number, minute: number, critical = false): ComedyScene {
  return flatScene({
    day,
    minute,
    players: [{ id: PLAYER, character: 'freeloader' }],
    facts: [],
    cleanliness: 95,
    critical,
  });
}

describe('the flat showcase', () => {
  it('fires the opening bit inside a new player’s first three real minutes', () => {
    const realSeconds = (FLAT_SHOWCASE.opening.afterMinutes * CLOCK.secondsPerSimHour) / 60;
    expect(realSeconds).toBeLessThan(180);
    const before = scene(1, CLOCK.startHour * 60 + FLAT_SHOWCASE.opening.afterMinutes - 1);
    expect(showcaseDue(NO_SHOWCASE, before, 1, ARRIVED)).toBeNull();
    const at = scene(1, CLOCK.startHour * 60 + FLAT_SHOWCASE.opening.afterMinutes);
    expect(showcaseDue(NO_SHOWCASE, at, 1, ARRIVED)?.kind).toBe('opening');
    expect(showcaseDue({ ...NO_SHOWCASE, opened: true }, at, 1, ARRIVED)).toBeNull();
  });

  it('stages the opening with the player choosing, even in a tidy flat', () => {
    const at = scene(1, CLOCK.startHour * 60 + FLAT_SHOWCASE.opening.afterMinutes);
    const done = startShowcase(openComedyDesk(3), at, FLAT_SHOWCASE.opening.bitIds);
    expect(done.started).not.toBeNull();
    expect(done.started?.chooserId).toBe(PLAYER);
    expect(FLAT_SHOWCASE.opening.bitIds).toContain(done.started?.bitId);
  });

  it('draws the night minute from the seed, the same every time, inside its spread', () => {
    const night = FLAT_SHOWCASE.night;
    const minutes = new Set<number>();
    for (let seed = 1; seed < 40; seed += 1) {
      const m = showcaseNightMinute(seed, 2);
      expect(m).toBe(showcaseNightMinute(seed, 2));
      expect(m).toBeGreaterThanOrEqual(night.hour * 60);
      expect(m).toBeLessThan(night.hour * 60 + night.spreadMinutes);
      minutes.add(m);
    }
    expect(minutes.size).toBeGreaterThan(3);
  });

  it('is owed from the first night, then again every few nights, until dawn', () => {
    const { firstDay, everyDays, untilHour } = FLAT_SHOWCASE.night;
    expect(showcaseOwed(NO_SHOWCASE, firstDay - 1)).toBe(false);
    expect(showcaseOwed(NO_SHOWCASE, firstDay)).toBe(true);
    const day = firstDay;
    const due = scene(day, showcaseNightMinute(9, day));
    expect(showcaseDue(NO_SHOWCASE, due, 9, ARRIVED)).toEqual({
      kind: 'night',
      bitIds: [FLAT_SHOWCASE.night.bitId],
    });
    /* Still owed an hour later: a busy flat or a trip home does not lose it. */
    expect(showcaseDue(NO_SHOWCASE, scene(day, due.minute + 60), 9, ARRIVED)).not.toBeNull();
    expect(showcaseDue(NO_SHOWCASE, scene(day, untilHour * 60), 9, ARRIVED)).toBeNull();
    const after = showcaseDone(NO_SHOWCASE, 'night', day);
    expect(showcaseDue(after, due, 9, ARRIVED)).toBeNull();
    expect(showcaseOwed(after, day + 1)).toBe(false);
    expect(showcaseOwed(after, day + everyDays)).toBe(true);
  });

  it('stays owed past a night the player missed', () => {
    const day = FLAT_SHOWCASE.night.firstDay + 1;
    const due = scene(day, showcaseNightMinute(9, day));
    expect(showcaseDue(NO_SHOWCASE, due, 9, ARRIVED)?.kind).toBe('night');
  });

  it('casts the player as the 3am thief, with all five endings offered', () => {
    const day = FLAT_SHOWCASE.night.firstDay;
    const at = scene(day, showcaseNightMinute(9, day));
    const done = startShowcase(openComedyDesk(9), at, [FLAT_SHOWCASE.night.bitId]);
    const run = done.started;
    expect(run?.bitId).toBe('midnight-thief');
    expect(run?.cast.culprit).toBe(PLAYER);
    expect(run?.cast.owner).toBeDefined();
    expect(run?.setup.choice?.options.map((o) => o.kind)).toEqual([
      'own-it',
      'excuse',
      'blame',
      'run',
      'amends',
    ]);
  });

  it('feeds the answer back through the desk: a run leaves a grudge', () => {
    const day = FLAT_SHOWCASE.night.firstDay;
    const at = scene(day, showcaseNightMinute(9, day));
    const done = startShowcase(openComedyDesk(9), at, [FLAT_SHOWCASE.night.bitId]);
    const run = done.started;
    if (run === null) throw new Error('no run');
    const answered = answerComedy(
      done.desk,
      PLAYER,
      { runId: run.runId, choice: 'run' },
      { day, minute: at.minute + 1 },
    );
    expect(answered.ok).toBe(true);
    if (!answered.ok) return;
    expect(answered.answered.ripple.grudges.length).toBeGreaterThan(0);
    expect(answered.desk.director.running).toBeNull();
  });

  it('waits on a critical day and while another bit is waiting', () => {
    const day = FLAT_SHOWCASE.night.firstDay;
    const at = scene(day, showcaseNightMinute(9, day), true);
    expect(startShowcase(openComedyDesk(9), at, [FLAT_SHOWCASE.night.bitId]).started).toBeNull();
    const calm = scene(day, showcaseNightMinute(9, day));
    const first = startShowcase(openComedyDesk(9), calm, [FLAT_SHOWCASE.night.bitId]);
    expect(startShowcase(first.desk, calm, [FLAT_SHOWCASE.night.bitId]).started).toBeNull();
  });
});
