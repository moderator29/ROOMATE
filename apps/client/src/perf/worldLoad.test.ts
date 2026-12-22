import { beforeEach, describe, expect, it } from 'vitest';
import {
  beginWorld,
  doorHeld,
  holdDoor,
  useWorldLoad,
  worldPending,
  worldProgress,
  worldReady,
} from './worldLoad.ts';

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

describe('the door', () => {
  it('stays shut until everything it waits for is in, however often one lets go', () => {
    const [shelves, stage] = [holdDoor(), holdDoor()];
    shelves();
    shelves();
    expect(doorHeld()).toBe(true);
    stage();
    expect(doorHeld()).toBe(false);
  });
});
