import { describe, expect, it } from 'vitest';
import { BEATS_PER_SHIFT } from '../work/beats.js';
import { PORTER, PORTER_COPY, PORTER_SAID } from './porter.js';

describe('the porter game', () => {
  it('has a van for every beat a shift is paid on', () => {
    expect(PORTER.vans).toHaveLength(BEATS_PER_SHIFT);
  });

  it('gets busier van by van', () => {
    const loads = PORTER.vans.map((van) => van.load.length);
    const gaps = PORTER.vans.map((van) => van.every);
    expect(loads).toEqual([...loads].sort((a, b) => a - b));
    expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
  });

  it('says everything in twelve words or fewer, and has a line for every van', () => {
    const lines = [
      ...Object.values({ ...PORTER_COPY, screen: '' }),
      ...Object.values(PORTER_COPY.screen),
      ...Object.values(PORTER_SAID)
        .flat()
        .map((one) => one.line),
    ];
    for (const line of lines) expect(line.split(' ').length).toBeLessThanOrEqual(12);
    for (const said of Object.values(PORTER_SAID)) expect(said).toHaveLength(PORTER.vans.length);
  });
});
