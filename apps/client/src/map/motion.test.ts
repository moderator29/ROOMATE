import { describe, expect, it } from 'vitest';
import { projectorOf, toGround, toScreen, type MapView } from './draw/projection.ts';
import {
  LEVEL_SPAN_M,
  MAP_LIMITS,
  blendView,
  fitView,
  giveScale,
  holdCentre,
  leanAt,
  levelOf,
  panView,
  throwLeft,
  viewAt,
  zoomView,
} from './motion.ts';

const FRAME = { width: 390, height: 844, left: 0, right: 0, top: 64, bottom: 170 };
const VIEW: MapView = { cx: 20, cz: -60, scale: 0.5, bearing: 0.35, tilt: 0.7 };

describe('moving the map', () => {
  it('keeps the ground under the finger while it drags', () => {
    const at = { x: 120, y: 300 };
    const held = toGround(projectorOf(VIEW, FRAME), at);
    const moved = panView(VIEW, FRAME, 45, -70);
    const now = toScreen(projectorOf(moved, FRAME), held);
    expect(now.x).toBeCloseTo(165, 6);
    expect(now.y).toBeCloseTo(230, 6);
  });

  it('keeps the ground under the pinch while it zooms and leans', () => {
    const at = { x: 300, y: 500 };
    const held = toGround(projectorOf(VIEW, FRAME), at);
    const zoomed = zoomView(VIEW, FRAME, 1.4, 0.9, at);
    const now = toScreen(projectorOf(zoomed, FRAME), held);
    expect(now.x).toBeCloseTo(at.x, 6);
    expect(now.y).toBeCloseTo(at.y, 6);
  });

  it('gives a little past its limits and never more', () => {
    const { far, near, give } = MAP_LIMITS;
    expect(giveScale(1)).toBe(1);
    expect(giveScale(far / 50)).toBeGreaterThan(far * (1 - give) - 1e-9);
    expect(giveScale(far / 50)).toBeLessThan(far);
    expect(giveScale(near * 50)).toBeLessThan(near * (1 + give) + 1e-9);
  });

  it('leans further down the closer it gets, inside its limits', () => {
    expect(leanAt(0.2)).toBeLessThan(leanAt(1));
    expect(leanAt(1)).toBeLessThan(leanAt(5));
    expect(leanAt(5, 9)).toBe(MAP_LIMITS.leanMost);
    expect(leanAt(5, -9)).toBe(MAP_LIMITS.leanLeast);
  });

  it('frames every point it is given inside the free screen', () => {
    const points = [
      { x: -560, z: 400 },
      { x: 600, z: 540 },
      { x: 70, z: -850 },
      { x: -500, z: -300 },
    ];
    for (const frame of [
      FRAME,
      { ...FRAME, width: 844, height: 390, left: 352, top: 0, bottom: 0 },
    ]) {
      const p = projectorOf(fitView(points, frame, { margin: 20 }), frame);
      for (const point of points) {
        const at = toScreen(p, point);
        expect(at.x).toBeGreaterThan(frame.left + 19);
        expect(at.x).toBeLessThan(frame.width - frame.right - 19);
        expect(at.y).toBeGreaterThan(frame.top + 19);
        expect(at.y).toBeLessThan(frame.height - frame.bottom - 19);
      }
    }
  });

  it('names the level by the metres it shows', () => {
    const level = (span: number) => levelOf(viewAt({ x: 0, z: 0 }, span, FRAME), FRAME);
    expect(level(LEVEL_SPAN_M.city + 10)).toBe('city');
    expect(level(LEVEL_SPAN_M.district + 10)).toBe('district');
    expect(level(LEVEL_SPAN_M.local + 10)).toBe('local');
    expect(level(60)).toBe('destination');
  });

  it('flies from one view to another and lands exactly', () => {
    const to = viewAt({ x: 450, z: 60 }, 300, FRAME);
    const near = blendView(VIEW, to, 1);
    expect(near.cx).toBeCloseTo(to.cx, 6);
    expect(near.cz).toBeCloseTo(to.cz, 6);
    expect(near.scale).toBeCloseTo(to.scale, 6);
    expect(blendView(VIEW, to, 0).cx).toBeCloseTo(VIEW.cx, 6);
  });

  it('runs out of speed, and never wanders off the city', () => {
    expect(throwLeft(1, 1000)).toBeLessThan(0.01);
    const box = { minX: -500, maxX: 600, minZ: -800, maxZ: 500 };
    const held = holdCentre({ ...VIEW, cx: 9000, cz: -9000 }, box);
    expect(held.cx).toBe(600 + MAP_LIMITS.wander);
    expect(held.cz).toBe(-800 - MAP_LIMITS.wander);
  });
});
