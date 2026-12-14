/**
 * The Tailway's data holds together: every stop is somewhere, every line
 * calls at real stops, every price is a whole amount, every line of copy is
 * short. The timetable's own rules are tested in `packages/sim`.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '../city/market-row.js';
import { HOME_KERB, LOOP_ROUTE } from '../transit/routes.js';
import { RAIL_COPY } from './copy.js';
import { TAILWAY_STOP_WAITS } from './waits.js';
import { TAILWAY_DAY_CAP_MINOR, TAILWAY_FARES } from './fares.js';
import { TAILWAY_DISTRICTS, TAILWAY_LINES, TAILWAY_STOPS, tailwayStop } from './network.js';
import { JOURNEY_TUNING, PLATFORM_SHOW } from './show.js';

describe('the Tailway network data', () => {
  it('gives every stop and line a unique id', () => {
    expect(new Set(TAILWAY_STOPS.map((stop) => stop.id)).size).toBe(TAILWAY_STOPS.length);
    expect(new Set(TAILWAY_LINES.map((line) => line.id)).size).toBe(TAILWAY_LINES.length);
  });

  it('puts every stop inside its district', () => {
    for (const stop of TAILWAY_STOPS) {
      const district = TAILWAY_DISTRICTS.find((d) => d.id === stop.district);
      expect(district, stop.id).toBeDefined();
      if (district === undefined) continue;
      const reach = Math.hypot(stop.at.x - district.centre.x, stop.at.z - district.centre.z);
      expect(reach, stop.id).toBeLessThanOrEqual(district.radius);
    }
  });

  it('calls only at stops that exist, and names platforms only at its own stops', () => {
    for (const line of TAILWAY_LINES) {
      expect(line.stops.length, line.id).toBeGreaterThanOrEqual(2);
      for (const id of line.stops) expect(tailwayStop(id), `${line.id}: ${id}`).toBeDefined();
      for (const id of Object.keys(line.platforms)) expect(line.stops, line.id).toContain(id);
      for (const point of line.path) {
        expect(Number.isFinite(point.x) && Number.isFinite(point.z), line.id).toBe(true);
      }
    }
  });

  it('serves every open stop with at least one line', () => {
    for (const stop of TAILWAY_STOPS) {
      const served = TAILWAY_LINES.some((line) => line.stops.includes(stop.id));
      expect(served, stop.id).toBe(true);
    }
  });

  it('keeps headways between fifteen and thirty minutes on city lines (DECISIONS, 14 Dec)', () => {
    for (const line of TAILWAY_LINES) {
      if (line.mode === 'intercity' || line.fixedDepartures !== undefined) continue;
      expect(line.headwayMinutes, line.id).toBeGreaterThanOrEqual(15);
      expect(line.headwayMinutes, line.id).toBeLessThanOrEqual(30);
    }
  });

  it('prices everything in whole minor units, with the day cap above every capped fare', () => {
    for (const fare of Object.values(TAILWAY_FARES)) {
      for (const amount of [fare.priceMinor, fare.twoZoneMinor, fare.firstClassMinor]) {
        if (amount === undefined) continue;
        expect(Number.isInteger(amount) && amount > 0, fare.id).toBe(true);
      }
      if (fare.capped) expect(fare.priceMinor).toBeLessThan(TAILWAY_DAY_CAP_MINOR);
    }
  });

  it('tunes a show and a planner with sensible numbers', () => {
    for (const show of Object.values(PLATFORM_SHOW)) {
      for (const value of Object.values(show)) expect(value).toBeGreaterThan(0);
    }
    expect(JOURNEY_TUNING.walkKph).toBeGreaterThan(0);
    expect(JOURNEY_TUNING.maxRides).toBeGreaterThanOrEqual(1);
  });

  it('keeps every line of copy to twelve words', () => {
    for (const [key, text] of Object.entries(RAIL_COPY)) {
      expect(text.split(/\s+/).length, key).toBeLessThanOrEqual(12);
    }
    for (const stop of TAILWAY_STOPS) {
      expect(stop.line.split(/\s+/).length, stop.id).toBeLessThanOrEqual(12);
    }
  });

  it('stands Block Gate on the pavement of street-e2, not in the road', () => {
    const { blocksZ, blockDepth, streetWidth, pavement } = MARKET_ROW.grid;
    const minZ = -(blocksZ * blockDepth + (blocksZ + 1) * streetWidth) / 2;
    const centre = minZ + streetWidth / 2 + 2 * (blockDepth + streetWidth);
    const out = Math.abs(HOME_KERB.z - centre);
    expect(out).toBeGreaterThanOrEqual(streetWidth / 2 - pavement);
    expect(out).toBeLessThanOrEqual(streetWidth / 2);
  });

  it('stands every Loop kerb on a pavement, clear of the junctions', () => {
    const { blocksX, blocksZ, blockWidth, blockDepth, streetWidth, pavement } = MARKET_ROW.grid;
    const minX = -(blocksX * blockWidth + (blocksX + 1) * streetWidth) / 2;
    const minZ = -(blocksZ * blockDepth + (blocksZ + 1) * streetWidth) / 2;
    const xs = Array.from(
      { length: blocksX + 1 },
      (_, i) => minX + streetWidth / 2 + i * (blockWidth + streetWidth),
    );
    const zs = Array.from(
      { length: blocksZ + 1 },
      (_, j) => minZ + streetWidth / 2 + j * (blockDepth + streetWidth),
    );
    for (const kerb of LOOP_ROUTE.stops) {
      const toX = Math.min(...xs.map((x) => Math.abs(kerb.x - x)));
      const toZ = Math.min(...zs.map((z) => Math.abs(kerb.z - z)));
      const near = Math.min(toX, toZ);
      expect(near, kerb.id).toBeGreaterThanOrEqual(streetWidth / 2 - pavement);
      expect(near, kerb.id).toBeLessThanOrEqual(streetWidth / 2);
      /* Not in a junction: off the other street's carriageway as well. */
      expect(Math.max(toX, toZ), kerb.id).toBeGreaterThan(streetWidth / 2);
    }
  });

  it('gives every Loop kerb a waiting post on its pavement, facing the road', () => {
    expect(TAILWAY_STOP_WAITS).toHaveLength(LOOP_ROUTE.stops.length);
    const { streetWidth, pavement } = MARKET_ROW.grid;
    for (const wait of TAILWAY_STOP_WAITS) {
      const kerb = LOOP_ROUTE.stops.find((stop) => stop.id === wait.stopId);
      expect(kerb, wait.stopId).toBeDefined();
      if (kerb === undefined) continue;
      /* Back from the kerb, still on the pavement, facing the kerb. */
      const back = Math.abs(wait.z - kerb.z);
      expect(back).toBeGreaterThan(0);
      expect(back).toBeLessThan(pavement);
      const facesRoad = Math.cos(wait.facing) * (kerb.z - wait.z) > 0;
      expect(facesRoad, wait.stopId).toBe(true);
      expect(wait.capacity).toBeGreaterThan(0);
      expect(streetWidth).toBeGreaterThan(0);
    }
  });
});
