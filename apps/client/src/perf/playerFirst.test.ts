import { describe, expect, it, vi } from 'vitest';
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

describe('the game waits for its player', () => {
  it('does not take a rig that has not mounted yet for no player', async () => {
    vi.resetModules();
    const fresh = await import('./playerFirst.ts');
    expect(fresh.crowdMayLoad()).toBe(true);
    expect(fresh.gamePlayerIn()).toBe(false);
    const unmount = fresh.registerPlayerRig();
    expect(fresh.gamePlayerIn()).toBe(false);
    fresh.markPlayerModelReady();
    expect(fresh.gamePlayerIn()).toBe(true);
    unmount();
  });

  it('lets the game go on when the rig mounted and then failed', async () => {
    vi.resetModules();
    const fresh = await import('./playerFirst.ts');
    const unmount = fresh.registerPlayerRig();
    unmount();
    expect(fresh.gamePlayerIn()).toBe(true);
  });

  it('is not playable while the world is still behind its card', async () => {
    vi.resetModules();
    const fresh = await import('./playerFirst.ts');
    const release = fresh.holdPlayable();
    const unmount = fresh.registerPlayerRig();
    fresh.markPlayerModelReady();
    expect(fresh.gamePlayerIn()).toBe(false);
    release();
    release();
    expect(fresh.gamePlayerIn()).toBe(true);
    unmount();
  });

  it('waits for a world that goes behind its card just after his model is in', async () => {
    vi.resetModules();
    const due: (() => void)[] = [];
    vi.stubGlobal('requestAnimationFrame', (frame: () => void) => due.push(frame));
    const frames = (): void => {
      while (due.length > 0) due.shift()?.();
    };
    const fresh = await import('./playerFirst.ts');
    const unmount = fresh.registerPlayerRig();
    fresh.markPlayerModelReady();
    const release = fresh.holdPlayable();
    frames();
    expect(fresh.gamePlayerIn()).toBe(false);
    release();
    frames();
    expect(fresh.gamePlayerIn()).toBe(true);
    unmount();
    vi.unstubAllGlobals();
  });
});
