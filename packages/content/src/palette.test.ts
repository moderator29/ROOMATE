import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_ZOOM, LIGHT_POOL, PALETTE, PROPS, TIME_OF_DAY } from './palette.js';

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
