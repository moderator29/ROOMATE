import { beforeEach, describe, expect, it } from 'vitest';
import { beginWorld, useWorldLoad, worldPending, worldProgress, worldReady } from './worldLoad.ts';

const fraction = (): number => useWorldLoad.getState().fraction;

describe('the loading bar', () => {
  beforeEach(() => {
    beginWorld('code');
  });

  it('starts empty and ends full, and is only ready when it is', () => {
    expect(fraction()).toBe(0);
    worldProgress('files', 10, 10);
    worldProgress('shaders', 30, 30);
    expect(fraction()).toBe(1);
    expect(worldPending()).toBe(true);
    worldReady();
    expect(worldPending()).toBe(false);
  });

  it('never goes back when a scene asks for more files', () => {
    worldProgress('files', 5, 10);
    const reached = fraction();
    worldProgress('files', 6, 40);
    expect(fraction()).toBe(reached);
  });

  it('counts nothing asked for as nothing done', () => {
    worldProgress('files', 0, 0);
    expect(fraction()).toBeLessThan(0.3);
  });
});
