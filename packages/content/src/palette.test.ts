import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_ZOOM } from './camera.js';
import { LIGHT_POOL, PALETTE, PROPS, TIME_OF_DAY } from './palette.js';
import { KIT_COLOURS } from './interior/kit.js';
import { MARKET_ROW } from './city/market-row.js';

describe('camera zoom', () => {
  /*
   * The close framing is the camera the game is played at, and it is settled
   * by shooting `tests/e2e/presence-shots.spec.ts` at 844x390 and looking.
   * Seven metres is where a raccoon is 22% of the height of a phone held
   * sideways; the ten it replaced put him at 15.5%, which is the founder's
   * note of 9 December — "a tiny figure lost inside an enormous
   * environment". Changing one of these means re-shooting and looking, not
   * editing this line.
   *
   * The comment this replaced quoted a tuning done at 390x844, which is the
   * one size this game is not played at: it predates the move to landscape
   * on 2026-12-08.
   */
  it('keeps the close framing the camera was tuned against by eye', () => {
    expect(CAMERA_ZOOM.close).toEqual({ distanceLandscape: 7, distancePortrait: 12 });
  });

  it('pulls further back when wide, at both shapes of window', () => {
    expect(CAMERA_ZOOM.wide.distanceLandscape).toBeGreaterThan(CAMERA_ZOOM.close.distanceLandscape);
    expect(CAMERA_ZOOM.wide.distancePortrait).toBeGreaterThan(CAMERA_ZOOM.close.distancePortrait);
  });

  it('stands further off a tall window than a wide one', () => {
    for (const zoom of Object.values(CAMERA_ZOOM)) {
      expect(zoom.distanceLandscape).toBeLessThan(zoom.distancePortrait);
    }
    expect(CAMERA.zoomEaseMs).toBeGreaterThan(0);
  });
});

describe('palette', () => {
  it('has nothing pure white or pure black in it', () => {
    for (const [name, hex] of Object.entries({ ...PALETTE, ...PROPS })) {
      expect(hex, name).not.toBe('#ffffff');
      expect(hex, name).not.toBe('#000000');
    }
  });

  it('gives every hour of the day a three-stop sky', () => {
    for (const key of TIME_OF_DAY) {
      expect(key.backdropHigh, `hour ${key.hour}`).not.toBe(key.backdropLow);
      expect(key.backdrop, `hour ${key.hour}`).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('shows the painted light pools more at night than at noon', () => {
    expect(LIGHT_POOL.byNight).toBeGreaterThan(LIGHT_POOL.byDay);
  });
});

describe('the street reads as a street', () => {
  /**
   * Relative luminance, the sRGB weighting the eye actually uses.
   *
   * Two greys can differ by a lot in hex and by almost nothing to look at.
   * That is how the Row's road came to be invisible: `#9a9a93` tarmac beside
   * a `#b9bcb4` pavement is a sixth of a step, and on a phone held sideways
   * the carriageway, the kerb and the pavement photographed as one slab.
   */
  function luminance(hex: string): number {
    const n = Number.parseInt(hex.slice(1), 16);
    const channel = (c: number): number => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return (
      0.2126 * channel((n >> 16) & 255) +
      0.7152 * channel((n >> 8) & 255) +
      0.0722 * channel(n & 255)
    );
  }

  it('keeps the road clearly darker than what people walk on', () => {
    const road = luminance(MARKET_ROW.palette.road);
    const pavement = luminance(MARKET_ROW.palette.pavement);
    /*
     * Not a ratio plucked out of the air: at 0.55 the two greys that failed
     * by eye score 0.82, and the pair that reads as tarmac beside a kerb
     * scores 0.44. Anything above this line is the old picture again.
     */
    expect(road / pavement).toBeLessThan(0.55);
  });

  it('keeps the road paint bright enough to be paint on that tarmac', () => {
    /*
     * The dashes, the gutter and the crossing are only worth drawing if they
     * carry. Checked against the road it is painted on, not against white.
     */
    expect(
      luminance(MARKET_ROW.palette.paint) / luminance(MARKET_ROW.palette.road),
    ).toBeGreaterThan(4);
  });
});

describe('colours a material swap can key on', () => {
  /*
   * An interior's material swap (`interior/styles.ts`) recolours every part
   * drawn in a given hex. Two unrelated things sharing one hex would move
   * together: a home that re-tiled its bathroom would repaint its fridge.
   */
  const duplicates = (table: Readonly<Record<string, string>>): string[] => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [name, hex] of Object.entries(table)) {
      const key = hex.toLowerCase();
      const other = seen.get(key);
      if (other === undefined) seen.set(key, name);
      else clashes.push(`${other} and ${name} are both ${key}`);
    }
    return clashes;
  };

  it('gives every prop colour its own hex', () => {
    expect(duplicates(PROPS)).toEqual([]);
  });

  it("gives every one of the interior kit's colours its own hex", () => {
    expect(duplicates(KIT_COLOURS)).toEqual([]);
  });
});
