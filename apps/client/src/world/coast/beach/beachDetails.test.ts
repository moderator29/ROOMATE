import { describe, expect, it } from 'vitest';
import { COAST_BEACH, COAST_LAYOUT } from '@roomate/content';
import { beachDetails } from './beachDetails.ts';
import { beachLayout } from './beachLayout.ts';
import { beachPeople } from './beachPeople.ts';

const B = COAST_BEACH;

describe('Gull Point beach details', () => {
  const layout = beachLayout();
  const d = beachDetails(layout);

  it('dresses the film-tagged rows: castles, pails, sunscreen, a book, flags, buoys, bunting', () => {
    expect(d.sandcastles.length).toBeGreaterThanOrEqual(3);
    expect(d.sandcastles.filter((s) => s.colour === 1)).toHaveLength(1);
    expect(d.buckets).toHaveLength(d.sandcastles.length);
    expect(d.sunscreen.length).toBeGreaterThan(5);
    expect(d.book).not.toBeNull();
    expect(d.swimFlags).toHaveLength(2);
    expect(d.lifebuoys.length).toBeGreaterThan(2);
    expect(d.bunting.length).toBeGreaterThan(8);
    expect(d.deckChairs.length).toBeGreaterThan(3);
  });

  it('keeps the lifebuoys off the steps and the castles above the water', () => {
    for (const b of d.lifebuoys) {
      for (const x of B.stepsX) expect(Math.abs(b.x - x)).toBeGreaterThan(2);
    }
    for (const c of d.sandcastles) expect(c.z).toBeGreaterThan(B.waterlineZ + 3);
  });

  it('keeps the ball game out of the clearing kept for the towel scene', () => {
    for (const p of [d.ball.from, d.ball.to]) {
      expect(Math.hypot(p.x - B.clearing.x, p.z - B.clearing.z)).toBeGreaterThan(B.clearing.radius);
    }
  });

  it('puts every beachgoer on the sand or the bar deck, below the promenade', () => {
    const people = beachPeople(layout);
    expect(people.length).toBeGreaterThan(80);
    for (const p of people) {
      expect(p.z).toBeLessThan(COAST_LAYOUT.seawall.edgeZ);
      expect(p.floorY).toBeLessThan(0.15);
    }
    expect(new Set(people.map((p) => p.id)).size).toBe(people.length);
  });
});
