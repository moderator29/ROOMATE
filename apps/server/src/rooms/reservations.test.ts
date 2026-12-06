/**
 * The reservation registry: what stops a client opening houses on its own.
 *
 * These tests exist because the hole they close was found by running the
 * server, not by reading it. Eight varied codes sent straight at Colyseus's
 * matchmaker produced eight live houses while the per-address create limit
 * on `POST /rooms` was never consulted.
 */

import { describe, expect, it } from 'vitest';
import {
  RESERVATION_TTL_MS,
  claim,
  release,
  reservationCount,
  reserve,
  sweepReservations,
} from './reservations.js';

/**
 * One module-level map backs the registry, so each test works on codes of
 * its own rather than resetting shared state. Four letters from the room
 * code alphabet, so they look like the real thing.
 */
let next = 0;
function freshCode(): string {
  const letters = 'BCDFGHJKLMNPRSTVWXZ';
  next += 1;
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += letters[(next * 7 + i * 3) % letters.length];
  }
  return code;
}

describe('room code reservations', () => {
  it('lets a minted code through', () => {
    const code = freshCode();
    reserve(code, 1000);
    expect(claim(code, 1000)).toBe(true);
  });

  it('refuses a code the server never minted', () => {
    // This is the whole point: a client inventing its own code gets nowhere.
    expect(claim(freshCode(), 1000)).toBe(false);
  });

  it('lets one code open one house and no more', () => {
    const code = freshCode();
    reserve(code, 1000);
    expect(claim(code, 1000)).toBe(true);
    expect(claim(code, 1000)).toBe(false);
  });

  it('refuses a reservation that has gone stale', () => {
    const code = freshCode();
    reserve(code, 1000);
    expect(claim(code, 1000 + RESERVATION_TTL_MS + 1)).toBe(false);
  });

  it('accepts one claimed exactly on the deadline', () => {
    const code = freshCode();
    reserve(code, 1000);
    expect(claim(code, 1000 + RESERVATION_TTL_MS)).toBe(true);
  });

  it('spends a stale reservation rather than leaving it to be claimed later', () => {
    const code = freshCode();
    reserve(code, 1000);
    // Refused, and gone: a code read off an old response is worth nothing,
    // even to a caller whose clock says it is still in time.
    expect(claim(code, 1000 + RESERVATION_TTL_MS + 1)).toBe(false);
    expect(claim(code, 1000)).toBe(false);
  });

  it('gives a code back when the house fails to open', () => {
    const code = freshCode();
    reserve(code, 1000);
    release(code);
    expect(claim(code, 1000)).toBe(false);
  });

  it('does not throw releasing a code it does not hold', () => {
    expect(() => release(freshCode())).not.toThrow();
  });

  it('sweeps what nobody claimed and keeps what is still good', () => {
    const stale = freshCode();
    const fresh = freshCode();
    const before = reservationCount();
    reserve(stale, 1000);
    reserve(fresh, 1000 + RESERVATION_TTL_MS);
    sweepReservations(1000 + RESERVATION_TTL_MS + 1);
    expect(reservationCount()).toBe(before + 1);
    expect(claim(fresh, 1000 + RESERVATION_TTL_MS)).toBe(true);
  });

  it('holds many reservations at once, as a busy server would', () => {
    const codes = [freshCode(), freshCode(), freshCode(), freshCode()];
    for (const code of codes) reserve(code, 2000);
    // Claimed out of order: a reservation is not a queue.
    expect(claim(codes[3] ?? '', 2000)).toBe(true);
    expect(claim(codes[0] ?? '', 2000)).toBe(true);
    expect(claim(codes[2] ?? '', 2000)).toBe(true);
    expect(claim(codes[1] ?? '', 2000)).toBe(true);
  });
});
