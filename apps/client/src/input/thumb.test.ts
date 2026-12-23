import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardOwed } from '../comedy/cardOwed.ts';
import { useComedyView } from '../comedy/useComedyView.ts';
import { THUMB_REST_MS, thumbOnStick, useThumb } from './thumb.ts';

const walking = (): boolean => useThumb.getState().walking;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  thumbOnStick(false);
  vi.runAllTimers();
  vi.useRealTimers();
  useComedyView.setState({ choice: null });
});

describe('a thumb on the stick', () => {
  it('is walking from the press until a beat after the lift', () => {
    expect(walking()).toBe(false);
    thumbOnStick(true);
    expect(walking()).toBe(true);
    thumbOnStick(false);
    vi.advanceTimersByTime(THUMB_REST_MS - 1);
    expect(walking()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(walking()).toBe(false);
  });

  it('is still walking when it comes down again within the beat', () => {
    thumbOnStick(true);
    thumbOnStick(false);
    vi.advanceTimersByTime(THUMB_REST_MS / 2);
    thumbOnStick(true);
    vi.advanceTimersByTime(THUMB_REST_MS * 5);
    expect(walking()).toBe(true);
  });

  it('is told of its lift over and over, and rests from the first', () => {
    thumbOnStick(true);
    thumbOnStick(false);
    vi.advanceTimersByTime(THUMB_REST_MS / 2);
    thumbOnStick(false);
    vi.advanceTimersByTime(THUMB_REST_MS / 2);
    expect(walking()).toBe(false);
  });
});

describe('a question that lands meanwhile', () => {
  it('is not asked until the thumb is off the stick', () => {
    thumbOnStick(true);
    useComedyView.setState({
      choice: { runId: 'run', title: 'The bins', options: [] },
    });
    expect(cardOwed()).toBe(false);
    thumbOnStick(false);
    expect(cardOwed()).toBe(false);
    vi.advanceTimersByTime(THUMB_REST_MS);
    expect(cardOwed()).toBe(true);
  });
});
