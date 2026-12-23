import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardOwed } from '../comedy/cardOwed.ts';
import { useComedyView } from '../comedy/useComedyView.ts';
import { WALK_REST_MS, heldToWalk, useWalking } from './walking.ts';

const walking = (): boolean => useWalking.getState().walking;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  heldToWalk('stick', false);
  heldToWalk('keys', false);
  vi.runAllTimers();
  vi.useRealTimers();
  useComedyView.setState({ choice: null });
});

describe('a thumb on the stick', () => {
  it('is walking from the press until a beat after the lift', () => {
    expect(walking()).toBe(false);
    heldToWalk('stick', true);
    expect(walking()).toBe(true);
    heldToWalk('stick', false);
    vi.advanceTimersByTime(WALK_REST_MS - 1);
    expect(walking()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(walking()).toBe(false);
  });

  it('is still walking when it comes down again within the beat', () => {
    heldToWalk('stick', true);
    heldToWalk('stick', false);
    vi.advanceTimersByTime(WALK_REST_MS / 2);
    heldToWalk('stick', true);
    vi.advanceTimersByTime(WALK_REST_MS * 5);
    expect(walking()).toBe(true);
  });

  it('walks as well under a held key, and until the last of the two is let go', () => {
    heldToWalk('keys', true);
    expect(walking()).toBe(true);
    heldToWalk('stick', true);
    heldToWalk('keys', false);
    vi.advanceTimersByTime(WALK_REST_MS * 5);
    expect(walking()).toBe(true);
    heldToWalk('stick', false);
    vi.advanceTimersByTime(WALK_REST_MS);
    expect(walking()).toBe(false);
  });

  it('is told of its lift over and over, and rests from the first', () => {
    heldToWalk('stick', true);
    heldToWalk('stick', false);
    vi.advanceTimersByTime(WALK_REST_MS / 2);
    heldToWalk('stick', false);
    vi.advanceTimersByTime(WALK_REST_MS / 2);
    expect(walking()).toBe(false);
  });
});

describe('a question that lands meanwhile', () => {
  it.each(['stick', 'keys'] as const)('is not asked until he lets go of the %s', (by) => {
    heldToWalk(by, true);
    useComedyView.setState({
      choice: { runId: 'run', title: 'The bins', options: [] },
    });
    expect(cardOwed()).toBe(false);
    heldToWalk(by, false);
    expect(cardOwed()).toBe(false);
    vi.advanceTimersByTime(WALK_REST_MS);
    expect(cardOwed()).toBe(true);
  });
});
