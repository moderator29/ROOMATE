import { describe, expect, it } from 'vitest';
import { SnapshotBuffer, lerpAngle } from './snapshots.ts';

const PI = Math.PI;

describe('lerpAngle', () => {
  it('takes the short way round the circle', () => {
    // Halfway from just past -PI to just short of PI is the wrap point
    // itself, which is the same bearing written either way round.
    const halfway = lerpAngle(-PI + 0.1, PI - 0.1, 0.5);
    expect(Math.abs(halfway)).toBeCloseTo(PI, 5);
  });

  it('moves a short hop directly', () => {
    expect(lerpAngle(0.2, 0.6, 0.5)).toBeCloseTo(0.4, 6);
  });
});

describe('SnapshotBuffer', () => {
  it('returns nothing before the first snapshot', () => {
    expect(new SnapshotBuffer().sampleAt(0)).toBeUndefined();
  });

  it('holds the only snapshot it has', () => {
    const buffer = new SnapshotBuffer();
    buffer.push({ t: 100, x: 1, z: 2, facing: 0, speed: 0 });
    expect(buffer.sampleAt(400)).toEqual({ x: 1, z: 2, facing: 0, speed: 0 });
  });

  it('interpolates between the two snapshots either side of the render time', () => {
    const buffer = new SnapshotBuffer();
    buffer.push({ t: 100, x: 0, z: 0, facing: 0, speed: 0 });
    buffer.push({ t: 200, x: 2, z: 4, facing: 0, speed: 2 });
    const sample = buffer.sampleAt(150);
    expect(sample?.x).toBeCloseTo(1, 6);
    expect(sample?.z).toBeCloseTo(2, 6);
    expect(sample?.speed).toBeCloseTo(1, 6);
  });

  it('never moves backwards when an out-of-order patch arrives', () => {
    const buffer = new SnapshotBuffer();
    buffer.push({ t: 200, x: 5, z: 5, facing: 0, speed: 0 });
    buffer.push({ t: 100, x: 0, z: 0, facing: 0, speed: 0 });
    expect(buffer.length).toBe(1);
    expect(buffer.latest()?.x).toBe(5);
  });

  it('keeps a bounded history', () => {
    const buffer = new SnapshotBuffer();
    for (let i = 0; i < 100; i += 1) {
      buffer.push({ t: i * 100, x: i, z: 0, facing: 0, speed: 0 });
    }
    expect(buffer.length).toBeLessThanOrEqual(16);
    expect(buffer.latest()?.x).toBe(99);
  });
});
