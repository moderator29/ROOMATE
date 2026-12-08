/**
 * The head-count has one job: be true.
 */

import { describe, expect, it } from 'vitest';
import { countsByPlace } from './whereabouts.ts';

describe('counting raccoons by place', () => {
  it('counts nobody as nobody', () => {
    expect(countsByPlace([]).size).toBe(0);
  });

  it('credits a raccoon to every step of its own address', () => {
    const counts = countsByPlace(['home/city/dock/block/number-14/floor-3/flat-3b/kitchen']);
    expect(counts.get('home/city/dock/block/number-14/floor-3/flat-3b/kitchen')).toBe(1);
    expect(counts.get('home/city/dock/block/number-14/floor-3/flat-3b')).toBe(1);
    expect(counts.get('home/city')).toBe(1);
    expect(counts.get('home')).toBe(1);
  });

  it('adds two raccoons in different rooms into one flat', () => {
    const counts = countsByPlace([
      'home/city/dock/number-14/flat-3b/kitchen',
      'home/city/dock/number-14/flat-3b/hall',
    ]);
    expect(counts.get('home/city/dock/number-14/flat-3b/kitchen')).toBe(1);
    expect(counts.get('home/city/dock/number-14/flat-3b')).toBe(2);
  });

  it('drops an address the world cannot read rather than inventing a place', () => {
    const counts = countsByPlace(['', ' ', 'home/city']);
    expect(counts.get('home/city')).toBe(1);
    expect(counts.size).toBe(2);
  });
});
