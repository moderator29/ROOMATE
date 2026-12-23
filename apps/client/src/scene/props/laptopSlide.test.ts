import { afterEach, describe, expect, it } from 'vitest';
import { LAPTOP } from '@roomate/content';
import type { LaptopStand } from '@roomate/sim';
import { holdLaptop, laptopNow, LaptopSlide } from './laptopSlide.ts';

const HOME = { x: 0, z: 0, facing: 0 };
const STAND: LaptopStand = {
  id: 'laptop',
  x: 0.5,
  y: 0.75,
  z: 0.3,
  facing: 0,
  depth: 0.26,
  typed: true,
  by: { x: 0, z: 0.3 },
};

const made: LaptopSlide[] = [];
const laptop = (): LaptopSlide => {
  const slide = new LaptopSlide(STAND.id, HOME);
  made.push(slide);
  return slide;
};
afterEach(() => {
  /* Left alone it goes home, so the next one starts from rest. */
  for (const slide of made.splice(0)) {
    for (let i = 0; i < 90; i += 1) slide.step(1 / 30);
    slide.remove();
  }
});

/** So many seconds of frames, with or without somebody before it. */
function pass(slide: LaptopSlide, seconds: number, held: boolean): { x: number; z: number }[] {
  return Array.from({ length: Math.round(seconds * 30) }, () => {
    if (held) holdLaptop(STAND);
    slide.step(1 / 30);
    return { x: slide.pose.x, z: slide.pose.z };
  });
}

describe('a laptop somebody sits down to', () => {
  it('comes to him by way of the edge, a little at a time, and stays', () => {
    const slide = laptop();
    const way = pass(slide, LAPTOP.slideSeconds + 0.1, true);
    expect(slide.pose).toMatchObject({ x: STAND.x, z: STAND.z });
    /* First towards him, then along: never across the middle of the table. */
    for (const { x, z } of way) expect(Math.min(x, STAND.z - z)).toBeCloseTo(0, 6);
    way.forEach(({ x, z }, i) => {
      const from = way[i - 1] ?? HOME;
      expect(Math.hypot(x - from.x, z - from.z)).toBeLessThan(0.06);
    });
    pass(slide, 1, true);
    expect(slide.pose).toMatchObject({ x: STAND.x, z: STAND.z });
  });

  it('goes back to its place when he has got up', () => {
    const slide = laptop();
    pass(slide, 2, true);
    pass(slide, 2, false);
    expect(slide.pose).toEqual(HOME);
  });

  it('is where his paws are told it is', () => {
    expect(laptopNow(STAND)).toMatchObject({ x: STAND.x, z: STAND.z });
    const slide = laptop();
    expect(laptopNow(STAND)).toEqual(HOME);
    pass(slide, LAPTOP.slideSeconds / 2, true);
    expect(laptopNow(STAND)).toBe(slide.pose);
  });

  it('does not move while nobody uses it', () => {
    expect(laptop().step(1 / 30)).toBe(false);
  });
});
