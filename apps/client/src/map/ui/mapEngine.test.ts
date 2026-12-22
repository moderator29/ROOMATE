import { describe, expect, it } from 'vitest';
import { cityView } from '../cityView.ts';
import type { MapFrame } from '../draw/projection.ts';
import { viewAt } from '../motion.ts';
import { boundFor } from './mapEngine.ts';

const FRAME: MapFrame = { width: 390, height: 844, left: 0, right: 0, top: 64, bottom: 150 };

describe('what a moving map is labelled as', () => {
  const far = cityView(FRAME);
  const near = viewAt({ x: 0, z: 0 }, 150, FRAME);

  it('lays names out for where a flight lands, so they never jump when it does', () => {
    const risen = { ...FRAME, bottom: 455 };
    const flying = boundFor(near, far, FRAME, risen);
    expect(flying).toEqual(boundFor(far, null, risen, risen));
    expect(flying.level).toBe('city');
  });

  it('answers a hand with where it is now', () => {
    expect(boundFor(near, null, FRAME, FRAME).view).toBe(near);
  });
});
