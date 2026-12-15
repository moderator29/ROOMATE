import { describe, expect, it, vi } from 'vitest';
import { AIRPORT_RADIO, AIRPORT_RADIO_EXCHANGES, AIRPORT_RADIO_FILL } from '@roomate/content';

vi.mock('./engine/engine.ts', () => ({ bufferAt: () => null, playBuffer: () => false }));
vi.mock('../world/airport/airfieldClock.ts', () => ({ airfieldPoses: () => [] }));

const { RadioDesk, radioGainAt } = await import('./airportRadio.ts');

const always = (): number => 3;

describe('the airport radio desk', () => {
  it('plays the take-off exchange when an aircraft starts its roll, pilot and tower in turn', () => {
    const desk = new RadioDesk(0);
    desk.hear([{ id: 'a', phase: 'line-up' }]);
    desk.hear([{ id: 'a', phase: 'takeoff' }]);
    const first = desk.next(0.1, always);
    expect(first.map((cue) => cue.id)).toEqual(['ATC-06']);
    expect(desk.next(1, always)).toEqual([]);
    expect(desk.next(4, always).map((cue) => cue.id)).toEqual(['ATC-07']);
  });

  it('does not report what an aircraft was already doing when first seen', () => {
    const desk = new RadioDesk(100);
    desk.hear([{ id: 'a', phase: 'takeoff' }]);
    expect(desk.next(1, always)).toEqual([]);
  });

  it('rings the chime before an announcement, and fills the quiet in order', () => {
    const desk = new RadioDesk(0);
    const cues = desk.next(10, always);
    expect(cues.map((cue) => cue.id)).toEqual(['pa-chime', AIRPORT_RADIO_FILL[0]?.[0]]);
    expect(cues[1]?.delaySeconds).toBeGreaterThan(0);
  });

  it('waits for a line whose file is not in yet, then plays it', () => {
    const desk = new RadioDesk(0);
    desk.hear([{ id: 'a', phase: 'climb' }]);
    desk.hear([{ id: 'a', phase: 'takeoff' }]);
    expect(desk.next(0, () => null)).toEqual([]);
    expect(desk.next(0.2, always).map((cue) => cue.id)).toEqual(['ATC-06']);
  });

  it('names only lines that exist', () => {
    const ids = new Set(AIRPORT_RADIO.map((line) => line.id));
    for (const group of [...Object.values(AIRPORT_RADIO_EXCHANGES), ...AIRPORT_RADIO_FILL]) {
      for (const id of group) expect(ids.has(id), id).toBe(true);
    }
  });

  it('is loud at a gate window and silent across the hall', () => {
    expect(radioGainAt(25, 15)).toBeGreaterThan(0.3);
    expect(radioGainAt(2, 33)).toBe(0);
  });
});
