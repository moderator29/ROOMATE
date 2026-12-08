import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_ZOOM, LIGHT_POOL, PALETTE, PROPS, TIME_OF_DAY } from './palette.js';
import { MARKET_ROW } from './city/market-row.js';

describe('camera zoom', () => {
  /*
   * The close framing was settled by shooting it at 390x844 and looking,
   * three times over: 11 metres at 48 degrees made the raccoon a speck, 8 at
   * 58 still looked down onto the top of his head, 5.5 at 42 shows him side
   * on with his ears, tail and chain legible. These numbers are the founder's
   * character test, so changing one means re-shooting the phone and looking
   * at it, not editing this line.
   */
  it('keeps the close framing the camera was tuned against by eye', () => {
    expect(CAMERA_ZOOM.close).toEqual({ framedWidth: 5.5, distanceNear: 10, distanceMid: 12 });
  });

  it('frames more of the flat when wide, and pulls further back to do it', () => {
    expect(CAMERA_ZOOM.wide.framedWidth).toBeGreaterThan(CAMERA_ZOOM.close.framedWidth);
    expect(CAMERA_ZOOM.wide.distanceNear).toBeGreaterThan(CAMERA_ZOOM.close.distanceNear);
    expect(CAMERA_ZOOM.wide.distanceMid).toBeGreaterThan(CAMERA_ZOOM.close.distanceMid);
  });

  it('never lets a zoom’s near bound pass its far bound', () => {
    for (const zoom of Object.values(CAMERA_ZOOM)) {
      expect(zoom.distanceNear).toBeLessThan(zoom.distanceMid);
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
    expect(luminance(MARKET_ROW.palette.paint) / luminance(MARKET_ROW.palette.road)).toBeGreaterThan(4);
  });
});
