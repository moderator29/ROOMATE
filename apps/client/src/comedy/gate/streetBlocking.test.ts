import { describe, expect, it } from 'vitest';
import { STREET_SCENE } from '@roomate/content';
import { layBeats } from '@roomate/sim';
import { blockScene, poseAt } from './blocking.ts';

const laid = layBeats(STREET_SCENE.beats, { cast: STREET_SCENE.roles, level: 0 });
const blocking = blockScene(
  laid.directions,
  STREET_SCENE,
  { objects: [], rooms: [] },
  laid.endMs,
  STREET_SCENE.ice.slideM,
);
const startOf = (beat: string): number => {
  const found = laid.directions.find((d) => d.beat === beat);
  if (found === undefined) throw new Error(`no ${beat} in the street scene`);
  return found.atMs;
};
const gymbro = (t: number) => poseAt(blocking, t).actors.find((a) => a.id === 'gymbro');

describe('the street scene, blocked', () => {
  it('runs inside the length a showcase film can carry', () => {
    expect(laid.endMs).toBeGreaterThan(35_000);
    expect(laid.endMs).toBeLessThan(56_000);
  });

  it('walks the two late arrivals up together, side by side', () => {
    const t = startOf('move') + 2500;
    const boss = poseAt(blocking, t).actors.find((a) => a.id === 'boss');
    const freeloader = poseAt(blocking, t).actors.find((a) => a.id === 'freeloader');
    expect(boss?.speed ?? 0).toBeGreaterThan(0);
    expect(freeloader?.speed ?? 0).toBeGreaterThan(0);
    expect(Math.abs((boss?.x ?? 0) - (freeloader?.x ?? 99))).toBeLessThan(1.5);
  });

  it('tips him over on the ice and lands him in the pile', () => {
    const fall = laid.directions.find((d) => d.beat === 'fall');
    if (fall === undefined) throw new Error('no fall');
    const down = gymbro(fall.atMs + fall.ms);
    expect(down?.pitch ?? 0).toBeGreaterThan(1);
    expect(
      Math.hypot((down?.x ?? 0) - STREET_SCENE.pile.x, (down?.z ?? 0) - STREET_SCENE.pile.z),
    ).toBeLessThan(STREET_SCENE.pile.radiusM + 0.6);
  });

  it('stands him back up for the pretend recovery', () => {
    const shoutAt = blocking.bubbles.find((b) => b.line.startsWith('Meant to do that'));
    expect(shoutAt).toBeDefined();
    const up = gymbro(shoutAt?.from ?? 0);
    expect(Math.abs(up?.pitch ?? 1)).toBeLessThan(0.05);
    expect(startOf('getUp')).toBeLessThan(shoutAt?.from ?? 0);
  });
});
