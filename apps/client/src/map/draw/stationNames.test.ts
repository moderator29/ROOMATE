import { describe, expect, it } from 'vitest';
import { cityView } from '../cityView.ts';
import { viewAt } from '../motion.ts';
import { cityDrawing } from './city.ts';
import { namedStations } from './paintGround.ts';
import type { MapFrame } from './projection.ts';

const PHONE: MapFrame = { width: 390, height: 844, left: 0, right: 0, top: 64, bottom: 150 };
const DESK: MapFrame = { width: 1440, height: 900, left: 440, right: 0, top: 16, bottom: 16 };
const CAR: MapFrame = { width: 144, height: 144, left: 0, right: 0, top: 0, bottom: 0 };

describe('station names', () => {
  const drawing = cityDrawing();

  it('leave the whole city to its districts, on a phone and on a desk', () => {
    for (const frame of [PHONE, DESK])
      expect(namedStations(drawing, cityView(frame), frame)).toHaveLength(0);
  });

  it('come out closer in, and never in a picture as small as the car map', () => {
    const near = { x: 0, z: 0 };
    expect(namedStations(drawing, viewAt(near, 300, PHONE), PHONE)).toEqual(drawing.stations);
    expect(namedStations(drawing, viewAt(near, 300, CAR), CAR)).toHaveLength(0);
  });
});
