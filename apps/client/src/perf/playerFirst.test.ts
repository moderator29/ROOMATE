import { describe, expect, it } from 'vitest';
import {
  crowdMayLoad,
  markPlayerModelReady,
  playerLoading,
  playerModelReady,
  registerPlayerRig,
} from './playerFirst.ts';

describe('the player loads first', () => {
  it('lets the crowd load at once when no player is loading', () => {
    expect(crowdMayLoad()).toBe(true);
    expect(playerLoading()).toBe(false);
  });

  it('holds the crowd while a player rig loads, and frees it when the model is in', () => {
    const unmount = registerPlayerRig();
    expect(crowdMayLoad()).toBe(false);
    expect(playerModelReady()).toBe(false);
    expect(playerLoading()).toBe(true);
    markPlayerModelReady();
    expect(playerLoading()).toBe(false);
    expect(crowdMayLoad()).toBe(true);
    unmount();
    expect(crowdMayLoad()).toBe(true);
  });
});
