import { beforeEach, describe, expect, it } from 'vitest';
import type { ComedyStageMessage } from '@roomate/shared';
import { useComedy, waitingOn } from './comedy.ts';

const setup = (runId: string, chooserId: string): ComedyStageMessage => ({
  runId,
  bitId: 'midnight-thief',
  part: 'setup',
  directions: [{ atMs: 0, ms: 0, beat: 'choice', chooserId }],
  choice: { chooserId, options: [{ kind: 'own-it', label: 'Say sorry' }], timeoutMinutes: 8 },
});
const outcome = (runId: string): ComedyStageMessage => ({
  runId,
  bitId: 'midnight-thief',
  part: 'outcome',
  directions: [],
});

describe('the comedy the screen plays', () => {
  beforeEach(() => {
    useComedy.setState({ stages: [], online: null, solo: null, soloFlat: null });
  });

  it('knows which bit is waiting on this player, until it is answered', () => {
    expect(waitingOn([setup('a', 'me')], 'me')?.runId).toBe('a');
    expect(waitingOn([setup('a', 'you')], 'me')).toBeNull();
    expect(waitingOn([setup('a', 'me'), outcome('a')], 'me')).toBeNull();
  });

  it('sends the answer to the room while connected, and to the local flat otherwise', () => {
    const heard: string[] = [];
    const store = useComedy.getState();
    expect(store.answer('a', 'own-it')).toBe(false);
    store.setAnswerer('solo', (runId) => heard.push(`solo:${runId}`));
    useComedy.getState().answer('a', 'own-it');
    useComedy.getState().setAnswerer('online', (runId) => heard.push(`online:${runId}`));
    useComedy.getState().answer('b', 'own-it');
    expect(heard).toEqual(['solo:a', 'online:b']);
  });

  it('keeps only the latest parts', () => {
    for (let i = 0; i < 40; i += 1) useComedy.getState().receive(outcome(`r${String(i)}`));
    const stages = useComedy.getState().stages;
    expect(stages.length).toBeLessThan(40);
    expect(stages.at(-1)?.runId).toBe('r39');
  });
});
