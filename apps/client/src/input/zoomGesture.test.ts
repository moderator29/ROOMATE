import { describe, expect, it } from 'vitest';
import { CAMERA_FEEL } from '@roomate/content';
import { clampZoomScale, scaleFromPinch, scaleFromWheel, touchSpan } from './zoomGesture.ts';

const { zoomScaleMin, zoomScaleMax, minPinchSpan } = CAMERA_FEEL;

describe('clampZoomScale', () => {
  it('holds the multiplier inside the bounds', () => {
    expect(clampZoomScale(0.01)).toBe(zoomScaleMin);
    expect(clampZoomScale(99)).toBe(zoomScaleMax);
    expect(clampZoomScale(1)).toBe(1);
  });

  it('falls back to the framing as given when handed nonsense', () => {
    expect(clampZoomScale(Number.NaN)).toBe(1);
  });
});

describe('scaleFromWheel', () => {
  it('pulls back on a scroll down and comes in on a scroll up', () => {
    expect(scaleFromWheel(1, 120, false)).toBeGreaterThan(1);
    expect(scaleFromWheel(1, -120, false)).toBeLessThan(1);
  });

  it('changes the framing by the same proportion wherever it starts', () => {
    const fromClose = scaleFromWheel(0.8, 120, false) / 0.8;
    const fromWide = scaleFromWheel(1.2, 120, false) / 1.2;
    expect(fromClose).toBeCloseTo(fromWide, 6);
  });

  it('reads a trackpad pinch as a bigger move than the same wheel delta', () => {
    expect(scaleFromWheel(1, 20, true)).toBeGreaterThan(scaleFromWheel(1, 20, false));
  });

  it('never leaves the bounds, however hard the wheel is spun', () => {
    let scale = 1;
    for (let i = 0; i < 200; i += 1) scale = scaleFromWheel(scale, 400, false);
    expect(scale).toBe(zoomScaleMax);
    for (let i = 0; i < 400; i += 1) scale = scaleFromWheel(scale, -400, false);
    expect(scale).toBe(zoomScaleMin);
  });
});

describe('scaleFromPinch', () => {
  it('zooms in as the fingers spread and out as they close', () => {
    expect(scaleFromPinch(1, 200, 400)).toBeLessThan(1);
    expect(scaleFromPinch(1, 400, 200)).toBeGreaterThan(1);
  });

  it('is measured from the span the pinch started at, so it cannot drift', () => {
    expect(scaleFromPinch(1, 200, 200)).toBe(1);
    expect(scaleFromPinch(1, 200, 250)).toBe(scaleFromPinch(1, 400, 500));
  });

  it('ignores two fingers too close together to read a direction from', () => {
    expect(scaleFromPinch(1.2, minPinchSpan - 1, 400)).toBe(1.2);
    expect(scaleFromPinch(1.2, 400, minPinchSpan - 1)).toBe(1.2);
  });

  it('stays inside the bounds at any span', () => {
    expect(scaleFromPinch(1, 1000, 30)).toBeLessThanOrEqual(zoomScaleMax);
    expect(scaleFromPinch(1, 30, 1000)).toBeGreaterThanOrEqual(zoomScaleMin);
  });
});

describe('touchSpan', () => {
  it('measures the gap between the first two fingers', () => {
    expect(
      touchSpan([
        { clientX: 0, clientY: 0 },
        { clientX: 3, clientY: 4 },
      ]),
    ).toBe(5);
  });

  it('reads one finger as no pinch at all', () => {
    expect(touchSpan([{ clientX: 0, clientY: 0 }])).toBe(0);
    expect(touchSpan([])).toBe(0);
  });
});
