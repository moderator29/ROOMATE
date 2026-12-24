import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { playerBody } from '../scene/cameraView.ts';
import { beginWorld, worldReady } from '../perf/worldLoad.ts';
import { whenStill } from './whenStill.ts';

beforeEach(() => {
  vi.useFakeTimers();
  worldReady();
  vi.stubGlobal('window', { setTimeout, clearTimeout });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('waits while he walks, and does its work once he has stopped', () => {
  const work = vi.fn();
  whenStill(work);
  for (let step = 0; step < 20; step += 1) {
    playerBody.x += 0.5;
    vi.advanceTimersByTime(250);
  }
  expect(work).not.toHaveBeenCalled();
  vi.advanceTimersByTime(3_000);
  expect(work).toHaveBeenCalledOnce();
});

it('leaves the line to the place behind a door that has not opened', () => {
  const work = vi.fn();
  beginWorld('files');
  whenStill(work);
  vi.advanceTimersByTime(10_000);
  expect(work).not.toHaveBeenCalled();
  worldReady();
  vi.advanceTimersByTime(3_000);
  expect(work).toHaveBeenCalledOnce();
});

it('does nothing once it is called off', () => {
  const work = vi.fn();
  whenStill(work)();
  vi.advanceTimersByTime(5_000);
  expect(work).not.toHaveBeenCalled();
});
