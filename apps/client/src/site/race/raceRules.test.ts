import { describe, expect, it } from 'vitest';
import { clock, lies, RACE, READY, SHOPPING, start, step, wobble, type Race } from './raceRules.ts';

const DT = 1 / 60;

function race(hurry: (now: Race) => boolean): { end: Race; seen: Race[] } {
  let now = start(READY);
  const seen: Race[] = [now];
  while (now.phase !== 'home' && now.time < 300) {
    now = step(now, DT, hurry(now));
    seen.push(now);
  }
  return { end: now, seen };
}

describe('the race home', () => {
  const slow = race(() => false);
  const fast = race(() => true);

  it('walking drops nothing, and gets there', () => {
    expect(slow.end).toMatchObject({ phase: 'home', spills: 0, arms: SHOPPING.length });
    expect(slow.seen.every((now) => wobble(now) === 0)).toBe(true);
    expect(clock(slow.end.time)).toBe('0:14');
  });

  it('holding on takes far longer', () => {
    expect(fast.end.phase).toBe('home');
    expect(fast.end.time).toBeGreaterThan(slow.end.time * 1.7);
    expect(fast.end.spills).toBeGreaterThanOrEqual(3);
  });

  it('but it tempts: for the first two seconds he is well ahead', () => {
    const at = (all: Race[], time: number): number => all.find((now) => now.time >= time)?.x ?? 0;
    expect(at(fast.seen, 1.9)).toBeGreaterThan(at(slow.seen, 1.9) * 2);
  });

  it('it is seen to wobble before anything drops', () => {
    const drop = fast.seen.findIndex((now) => now.phase === 'fall');
    const shaken = fast.seen.slice(0, drop).filter((now) => wobble(now) > 0);
    expect(shaken.length * DT).toBeGreaterThan(1);
  });

  it('no way of using the thumb beats walking', () => {
    /* Every rhythm of holding and letting go, and every single hold at every moment. */
    for (let on = 0.1; on < 2.2; on += 0.15)
      for (let off = 0; off < 3; off += 0.3)
        expect(race((now) => now.time % (on + off) < on).end.time).toBeGreaterThanOrEqual(
          slow.end.time - DT * 2,
        );
    for (let from = 0; from < 14; from += 0.25)
      for (const on of [0.3, 0.8, 1.4, 1.95])
        expect(
          race((now) => now.time >= from && now.time < from + on).end.time,
        ).toBeGreaterThanOrEqual(slow.end.time - DT * 2);
  });

  it('she passes him once if he walks, and never runs', () => {
    const behind = slow.seen.findIndex((now) => now.lady > now.x);
    expect(slow.seen[behind]?.time).toBeGreaterThan(8);
    expect(slow.end.lady).toBeGreaterThanOrEqual(slow.end.x);
  });

  it('everything that fell is picked up but the eggs', () => {
    expect(lies(5, 0)).toBe(5);
    expect(lies(5, SHOPPING.length - 1)).toBeCloseTo(5 - RACE.rolls);
    expect(fast.end.arms).toBe(SHOPPING.length - 1);
    expect(fast.end.eggs).not.toBeNull();
  });
});
