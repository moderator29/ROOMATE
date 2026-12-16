import { describe, expect, it } from 'vitest';
import { BANNER_ART, STREET_BANNERS, bannerArt } from './streetBanners.js';

/** Every word that may appear on an event or district banner, spelled once. */
const WORDS = new Set(
  [
    'welcome to market row open every day winter fridays until late lampside lantern walk',
    'saturday at dusk the green parks and paths breathe in roommate saltmere harbour days',
    'ferries hour fairlight square ice rink skate wobble repeat city night run five k',
    'snacks finish long room jazz nights thursdays from eight notice rent is due smile anyway',
  ]
    .join(' ')
    .split(' '),
);

describe('the banner art', () => {
  it('spells every word on an event banner correctly', () => {
    for (const art of BANNER_ART) {
      if (art.kind !== 'event') continue;
      for (const word of `${art.kicker} ${art.headline} ${art.sub}`.toLowerCase().split(/[ ,]+/)) {
        if (word === '') continue;
        expect(WORDS.has(word), `${art.id}: "${word}"`).toBe(true);
      }
    }
  });

  it('keeps every line short: twelve words or fewer, a headline of three or fewer', () => {
    for (const art of BANNER_ART) {
      if (art.kind === 'event') {
        expect(art.headline.split(' ').length).toBeLessThanOrEqual(3);
        expect(art.sub.split(' ').length).toBeLessThanOrEqual(6);
      } else if (art.line !== undefined) {
        expect(art.line.split(' ').length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('has unique ids, and every placement names art that exists', () => {
    expect(new Set(BANNER_ART.map((art) => art.id)).size).toBe(BANNER_ART.length);
    const named = [
      ...STREET_BANNERS.lamp.streets.flatMap((street) => street.sequence),
      ...STREET_BANNERS.overhead.sequence,
      ...STREET_BANNERS.facade.sequence,
      ...STREET_BANNERS.rooftop.sequence,
      ...STREET_BANNERS.billboards.map((board) => board.art),
    ];
    for (const id of named) expect(bannerArt(id), id).toBeDefined();
  });
});
