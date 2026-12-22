import { describe, expect, it } from 'vitest';
import { crossTo, crossed, firstPage, movedOn, type Pages } from './pages.ts';

const FLAT = 'boss flat 0';
const go = (pages: Pages, route: Parameters<typeof crossTo>[1], where: string | null = FLAT) =>
  crossed(crossTo(pages, route, where));

describe('the screens that are mounted', () => {
  const playing = go(firstPage('home'), 'play');

  it.each(['map', 'jar', 'settings', 'larder'] as const)(
    'comes back from %s to the very game that was left',
    (screen) => {
      const under = go(playing, screen);
      expect(under.resting?.visit).toBe(playing.here.visit);
      const back = go(under, 'play');
      expect(back.here).toEqual(playing.here);
      expect(back.resting).toBeNull();
    },
  );

  it('waits through one screen opened from another', () => {
    const back = go(go(go(playing, 'jar'), 'trail'), 'play');
    expect(back.here).toEqual(playing.here);
  });

  it('hands over to a screen with a scene of its own, and to the way out', () => {
    for (const screen of ['wardrobe', 'den', 'home', 'title', 'kerb'] as const) {
      expect(go(playing, screen).resting).toBeNull();
      expect(go(go(playing, 'map'), screen).resting).toBeNull();
    }
  });

  it('builds the world anew for somebody who is now elsewhere', () => {
    const under = go(playing, 'map');
    expect(movedOn(under, FLAT)).toBe(under);
    expect(movedOn(under, 'boss street 1').resting).toBeNull();
    const back = go(under, 'play', 'boss street 1');
    expect(back.here.visit).not.toBe(playing.here.visit);
  });

  it('does not leave a train or a plane waiting', () => {
    expect(go(playing, 'map', null).resting).toBeNull();
  });

  it('never gives two visits one number', () => {
    const back = go(go(playing, 'map'), 'play');
    const next = go(back, 'map');
    expect([playing.here.visit, go(playing, 'map').here.visit]).not.toContain(next.here.visit);
  });

  it('keeps the screen that is going until the crossing is over', () => {
    const crossing = crossTo(playing, 'map', FLAT);
    expect(crossing.going).toMatchObject({ visit: playing.here.visit, kind: 'veil' });
    expect(crossed(crossing).going).toBeNull();
  });
});
