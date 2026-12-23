import { beforeEach, describe, expect, it } from 'vitest';
import {
  beginWorld,
  useWorldLoad,
  worldFailed,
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

describe('what counts as something arriving', () => {
  const news = (): number => useWorldLoad.getState().news;

  it('is a file or a shader more, even when the bar cannot move for it', () => {
    beginWorld('files');
    worldProgress('files', 5, 10);
    const { fraction } = useWorldLoad.getState();
    const before = news();
    worldProgress('files', 6, 20);
    expect(useWorldLoad.getState().fraction).toBe(fraction);
    expect(news()).toBe(before + 1);
  });

  it('is not the same count said again', () => {
    beginWorld('files');
    worldProgress('files', 5, 10);
    const before = news();
    worldProgress('files', 5, 10);
    worldProgress('files', 5, 12);
    expect(news()).toBe(before);
  });

  it('remembers a failed file until the next try', () => {
    beginWorld('files');
    worldFailed();
    expect(useWorldLoad.getState().failed).toBe(true);
    beginWorld('code');
    expect(useWorldLoad.getState().failed).toBe(false);
  });
});
