import { describe, expect, it } from 'vitest';
import {
  COOLDOWN_MS,
  FLOOD_STRIKES,
  RATE_LIMIT,
  STRIKE_TTL_MS,
  offCooldown,
  spend,
  type Budget,
} from './budget.js';

/** Send `n` messages at `now`, threading the budget through. */
function burst(
  n: number,
  now: number,
  from?: Budget,
): { budget: Budget; allowed: number; kicks: number } {
  let budget = spend(from, now);
  let allowed = budget.allowed ? 1 : 0;
  let kicks = budget.kick ? 1 : 0;
  for (let i = 1; i < n; i += 1) {
    budget = spend(budget.budget, now);
    if (budget.allowed) allowed += 1;
    if (budget.kick) kicks += 1;
  }
  return { budget: budget.budget, allowed, kicks };
}

describe('the per-player message allowance', () => {
  it('answers everything up to the allowance and nothing past it', () => {
    const { allowed } = burst(RATE_LIMIT.maxMessages + 10, 1000);
    expect(allowed).toBe(RATE_LIMIT.maxMessages);
  });

  it('starts fresh in the next window, so normal play is never throttled', () => {
    const first = burst(RATE_LIMIT.maxMessages, 1000);
    const second = burst(RATE_LIMIT.maxMessages, 1000 + RATE_LIMIT.windowMs + 1, first.budget);
    expect(second.allowed).toBe(RATE_LIMIT.maxMessages);
  });

  it('counts one strike per flood, not one per message', () => {
    const { budget } = burst(RATE_LIMIT.maxMessages + 30, 1000);
    expect(budget.strikes).toBe(1);
  });

  it('shows a persistent flooder the door, and not before', () => {
    let budget: Budget | undefined;
    let kicks = 0;
    // One flood per window, back to back, so no strike has time to age out.
    for (let w = 0; w < FLOOD_STRIKES; w += 1) {
      const out = burst(RATE_LIMIT.maxMessages + 5, 1000 + w * (RATE_LIMIT.windowMs + 1), budget);
      budget = out.budget;
      kicks += out.kicks;
      if (w < FLOOD_STRIKES - 1) expect(kicks).toBe(0);
    }
    expect(kicks).toBe(1);
  });

  it('forgives a flood that was an hour ago', () => {
    // Four strikes, then a long quiet spell, then a fifth. A permanent
    // tally would close the connection here; a player on a bad train line
    // has done nothing wrong.
    let budget: Budget | undefined;
    for (let w = 0; w < FLOOD_STRIKES - 1; w += 1) {
      budget = burst(
        RATE_LIMIT.maxMessages + 5,
        1000 + w * (RATE_LIMIT.windowMs + 1),
        budget,
      ).budget;
    }
    expect(budget?.strikes).toBe(FLOOD_STRIKES - 1);
    const later = burst(RATE_LIMIT.maxMessages + 5, 1000 + STRIKE_TTL_MS * 2, budget);
    expect(later.kicks).toBe(0);
    expect(later.budget.strikes).toBe(1);
  });

  it('treats a client it has never seen as being in credit', () => {
    const verdict = spend(undefined, 500);
    expect(verdict.allowed).toBe(true);
    expect(verdict.kick).toBe(false);
  });
});

describe('action cooldowns', () => {
  it('lets a first action through', () => {
    expect(offCooldown(undefined, 'emote', 0)).toBe(true);
  });

  it('refuses a second action inside the cooldown', () => {
    const last = { emote: 1000 };
    expect(offCooldown(last, 'emote', 1000 + COOLDOWN_MS.emote - 1)).toBe(false);
  });

  it('allows it again exactly on the boundary', () => {
    const last = { emote: 1000 };
    expect(offCooldown(last, 'emote', 1000 + COOLDOWN_MS.emote)).toBe(true);
  });

  it('keeps each action on its own clock', () => {
    const last = { emote: 1000 };
    expect(offCooldown(last, 'interact', 1000)).toBe(true);
  });

  it('allows a first action however the clock is numbered', () => {
    // A zero is not "long ago": it only behaves that way against Date.now().
    expect(offCooldown({}, 'emote', 0)).toBe(true);
    expect(offCooldown(undefined, 'interact', 0)).toBe(true);
  });

  it('cools a broadcast emote harder than an interact, since everyone pays', () => {
    expect(COOLDOWN_MS.emote).toBeGreaterThan(COOLDOWN_MS.interact);
  });
});
