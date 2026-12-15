import { describe, expect, it } from 'vitest';
import {
  crowdMayLoad,
  markPlayerModelReady,
  playerModelReady,
  registerPlayerRig,
} from './playerFirst.ts';

describe('the player loads first', () => {
  it('lets the crowd load at once when no player is loading', () => {
    expect(crowdMayLoad()).toBe(true);
  });

  it('holds the crowd while a player rig loads, and frees it when the model is in', () => {
    const unmount = registerPlayerRig();
    expect(crowdMayLoad()).toBe(false);
    expect(playerModelReady()).toBe(false);
    markPlayerModelReady();
    expect(crowdMayLoad()).toBe(true);
    unmount();
    expect(crowdMayLoad()).toBe(true);
  });
});
