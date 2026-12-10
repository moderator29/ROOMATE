import { describe, expect, it } from 'vitest';
import {
  CAMERA,
  CAMERA_FEEL,
  CAMERA_LADDER,
  CAMERA_READABILITY,
  CAMERA_ZOOM,
} from '@roomate/content';
import {
  characterPixels,
  clampDistance,
  clearDistance,
  distanceForAspect,
  followFraction,
  pitchForAspect,
  readableDistance,
} from './cameraFraming.ts';

/** A phone in portrait, and a desktop window. */
const PHONE = 390 / 844;
const DESKTOP = 1440 / 900;

describe('distanceForAspect', () => {
  it('defaults to the close framing, so an un-zoomed caller plays as before', () => {
    expect(distanceForAspect(PHONE)).toBe(distanceForAspect(PHONE, CAMERA_ZOOM.close));
  });

  it('stands further back when wide than when close, at every viewport', () => {
    for (const aspect of [PHONE, DESKTOP, 820 / 1180, 1180 / 820]) {
      expect(distanceForAspect(aspect, CAMERA_ZOOM.wide)).toBeGreaterThan(
        distanceForAspect(aspect, CAMERA_ZOOM.close),
      );
    }
  });

  it('stays inside the zoom’s own bounds however extreme the viewport', () => {
    for (const [name, tuning] of Object.entries(CAMERA_ZOOM)) {
      for (const aspect of [0.2, PHONE, DESKTOP, 5]) {
        const d = distanceForAspect(aspect, tuning);
        expect(d, name).toBeGreaterThanOrEqual(tuning.distanceLandscape);
        expect(d, name).toBeLessThanOrEqual(tuning.distancePortrait);
      }
    }
  });

  it('pulls back on a narrow screen and comes in on a wide one', () => {
    expect(distanceForAspect(PHONE)).toBeGreaterThan(distanceForAspect(DESKTOP));
  });
});

describe('clearDistance', () => {
  it('keeps the lens above everything in the flat, at every pitch', () => {
    for (const pitch of [CAMERA.pitchLandscape, CAMERA.pitchPortrait, 89]) {
      const d = clearDistance(pitch, 0.6);
      const height = 0.6 + Math.sin((pitch * Math.PI) / 180) * d;
      expect(height, `${pitch} degrees`).toBeGreaterThanOrEqual(CAMERA_FEEL.clearHeight - 1e-6);
    }
  });

  it('needs more room the shallower the angle', () => {
    expect(clearDistance(CAMERA.pitchLandscape, 0.6)).toBeGreaterThan(
      clearDistance(CAMERA.pitchPortrait, 0.6),
    );
  });
});

describe('clampDistance', () => {
  it('never lets the player pinch the camera into a wall', () => {
    for (const aspect of [PHONE, DESKTOP]) {
      const pitch = pitchForAspect(aspect);
      const closest = distanceForAspect(aspect, CAMERA_LADDER[0]);
      const held = clampDistance(closest, pitch, 0.6);
      const height = 0.6 + Math.sin((pitch * Math.PI) / 180) * held;
      expect(height).toBeGreaterThan(CAMERA_FEEL.clearHeight - 1e-6);
    }
  });

  it('leaves a sensible distance alone', () => {
    const pitch = pitchForAspect(PHONE);
    const d = distanceForAspect(PHONE);
    expect(clampDistance(d, pitch, 0.6)).toBe(d);
  });

  it('stops the widest pinch from leaving the ladder', () => {
    const top = Math.max(...CAMERA_LADDER.map((stop) => stop.distancePortrait));
    expect(clampDistance(1e6, pitchForAspect(DESKTOP), 0.6)).toBeLessThanOrEqual(top);
  });
});

describe('followFraction', () => {
  const { deadzone, deadzoneFalloff } = CAMERA_FEEL;

  it('ignores a step inside the slack, so small moves do not shove the room', () => {
    expect(followFraction(0, deadzone, deadzoneFalloff)).toBe(0);
    expect(followFraction(deadzone * 0.5, deadzone, deadzoneFalloff)).toBe(0);
    expect(followFraction(deadzone, deadzone, deadzoneFalloff)).toBe(0);
  });

  it('eases in rather than switching on at the edge of the slack', () => {
    const justOut = followFraction(deadzone + 0.01, deadzone, deadzoneFalloff);
    expect(justOut).toBeGreaterThan(0);
    expect(justOut).toBeLessThan(0.1);
  });

  it('rises with the gap and ends up centring the raccoon', () => {
    let previous = 0;
    for (let gap = deadzone; gap < deadzone + deadzoneFalloff * 2; gap += 0.05) {
      const f = followFraction(gap, deadzone, deadzoneFalloff);
      expect(f).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(f).toBeLessThanOrEqual(1);
      previous = f;
    }
    expect(followFraction(6, deadzone, deadzoneFalloff)).toBe(1);
  });
});

/**
 * The founder's own complaint, as a test. `docs/refs/founder/04-camera-too-far.png`
 * is a city of roofs with no raccoon in it; on that frame he measures under
 * three pixels tall. Nothing the player can do may produce it again.
 */
describe('readability', () => {
  /**
   * The four playing sizes from CLAUDE.md §3, a phone held sideways first,
   * and then the upright one — which is not a layout, only the window the
   * rotate card is shown on.
   */
  const SIZES = [
    { name: 'phone', width: 844, height: 390 },
    { name: 'phone-small', width: 780, height: 360 },
    { name: 'tablet', width: 1180, height: 820 },
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'upright (rotate prompt)', width: 390, height: 844 },
  ] as const;

  it('turns a distance into how much raccoon is on screen', () => {
    // The shot that started this: 240 metres back at 48 degrees on a phone.
    // Six pixels of raccoon — four before he grew to 1.6 m on 9 December —
    // which is why there is no raccoon in it.
    expect(characterPixels(844, 240, 48)).toBeLessThan(8);
    // And the camera the game is played at, where he is a character.
    expect(characterPixels(844, distanceForAspect(PHONE), pitchForAspect(PHONE))).toBeGreaterThan(
      40,
    );
  });

  it('is the exact distance at which he is as small as he may ever be', () => {
    for (const { name, height } of SIZES) {
      for (const pitch of [27, 36, 38, 44]) {
        const furthest = readableDistance(height, pitch);
        expect(characterPixels(height, furthest, pitch), `${name} at ${pitch}`).toBeCloseTo(
          CAMERA_READABILITY.minCharacterPx,
          6,
        );
      }
    }
  });

  it('asks a short screen to stay closer than a tall one', () => {
    expect(readableDistance(780, 38)).toBeLessThan(readableDistance(1180, 38));
  });

  it('asks a steeper angle to stay closer, because he foreshortens', () => {
    expect(readableDistance(844, 58)).toBeLessThan(readableDistance(844, 27));
  });

  it('caps the camera at every size, however far the player pulls', () => {
    for (const { name, height } of SIZES) {
      const pitch = 38;
      const held = clampDistance(1e6, pitch, 0.6, height);
      expect(characterPixels(height, held, pitch), name).toBeGreaterThanOrEqual(
        CAMERA_READABILITY.minCharacterPx - 1e-6,
      );
    }
  });

  it('still keeps the lens out of the walls when the two disagree', () => {
    // A window too short to play in: the readable cap would pull the camera
    // below the flat's walls, and the wall clearance has to win.
    const pitch = CAMERA.pitchLandscape;
    const held = clampDistance(1e6, pitch, 0.6, 80);
    expect(held).toBeGreaterThanOrEqual(clearDistance(pitch, 0.6) - 1e-9);
  });

  it('leaves an ordinary framing alone', () => {
    const pitch = pitchForAspect(PHONE);
    const d = distanceForAspect(PHONE);
    expect(clampDistance(d, pitch, 0.6, 844)).toBe(d);
  });
});
