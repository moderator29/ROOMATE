import { describe, expect, it } from 'vitest';
import {
  fitBounds,
  frameAt,
  levelOf,
  panBy,
  spanOf,
  toCity,
  toScreen,
  zoomAbout,
} from './camera.ts';

const PHONE = { width: 844, height: 390, inset: 312 };

describe('the map camera', () => {
  it('frames bounds inside the visible map, beside the side sheet', () => {
    const camera = fitBounds({ minX: -100, maxX: 100, minZ: -50, maxZ: 50 }, PHONE, 24);
    const left = toScreen(camera, PHONE, { x: -100, z: 0 });
    const right = toScreen(camera, PHONE, { x: 100, z: 0 });
    expect(left.x).toBeGreaterThanOrEqual(PHONE.inset + 23);
    expect(right.x).toBeLessThanOrEqual(PHONE.width - 23);
  });

  it('leaves room along the top when asked', () => {
    const camera = fitBounds({ minX: -50, maxX: 50, minZ: -200, maxZ: 200 }, PHONE, 24, 48);
    expect(toScreen(camera, PHONE, { x: 0, z: -200 }).z).toBeGreaterThanOrEqual(24 + 48 - 0.01);
    expect(toScreen(camera, PHONE, { x: 0, z: 200 }).z).toBeLessThanOrEqual(
      PHONE.height - 24 + 0.01,
    );
  });

  it('reads the level off the metres in view', () => {
    expect(levelOf(frameAt({ x: 0, z: 0 }, 900, PHONE), PHONE)).toBe('city');
    expect(levelOf(frameAt({ x: 0, z: 0 }, 300, PHONE), PHONE)).toBe('district');
    expect(levelOf(frameAt({ x: 0, z: 0 }, 110, PHONE), PHONE)).toBe('local');
    expect(levelOf(frameAt({ x: 0, z: 0 }, 46, PHONE), PHONE)).toBe('destination');
  });

  it('keeps the point under the fingers still while zooming', () => {
    const camera = frameAt({ x: 10, z: 20 }, 300, PHONE);
    const finger = { x: 600, z: 120 };
    const before = toCity(camera, PHONE, finger);
    const after = toCity(zoomAbout(camera, PHONE, 2, finger), PHONE, finger);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.z).toBeCloseTo(before.z, 6);
  });

  it('never zooms past its nearest and furthest spans', () => {
    const camera = frameAt({ x: 0, z: 0 }, 300, PHONE);
    expect(spanOf(zoomAbout(camera, PHONE, 1000, { x: 500, z: 200 }), PHONE)).toBeCloseTo(24, 6);
    expect(spanOf(zoomAbout(camera, PHONE, 0.0001, { x: 500, z: 200 }), PHONE)).toBeCloseTo(
      3200,
      6,
    );
  });

  it('stops a drag at the edge of the city', () => {
    const moved = panBy(frameAt({ x: 0, z: 0 }, 300, PHONE), -100_000, 0, {
      minX: -50,
      maxX: 50,
      minZ: -50,
      maxZ: 50,
    });
    expect(moved.cx).toBe(50);
  });
});
