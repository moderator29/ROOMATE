/** A server that takes the call and never answers: the search ends, and says so. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MULTIPLAYER } from '@roomate/content';
import { HouseConnection, type ConnectionHandlers } from './connection.ts';

const asked = vi.hoisted(() => ({
  answer: (_room: unknown): void => undefined,
  leave: vi.fn(() => Promise.resolve(0)),
}));

vi.mock('@colyseus/sdk', () => ({
  Client: class {
    joinOrCreate(): Promise<unknown> {
      return new Promise((resolve) => {
        asked.answer = resolve;
      });
    }
  },
}));

beforeEach(() => {
  vi.useFakeTimers();
  asked.leave.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('looking for people on a server that never answers', () => {
  it('ends in a failure he can retry, and leaves a room that opens after that', async () => {
    const told: { status: string; canRetry?: boolean | undefined }[] = [];
    const handlers = {
      onStatus: (status, failure) => {
        told.push({ status, canRetry: failure?.canRetry });
      },
    } satisfies Partial<ConnectionHandlers> as unknown as ConnectionHandlers;
    const connection = new HouseConnection(handlers, 'http://nobody.test');
    void connection.join({ create: false, area: 'somewhere', name: 'Ziggy', characterId: 'boss' });

    await vi.advanceTimersByTimeAsync((MULTIPLAYER.answerSeconds - 1) * 1000);
    expect(told.map(({ status }) => status)).toEqual(['connecting']);
    await vi.advanceTimersByTimeAsync(1500);
    expect(told.at(-1)).toEqual({ status: 'failed', canRetry: true });

    asked.answer({ leave: asked.leave });
    await vi.advanceTimersByTimeAsync(10);
    expect(asked.leave).toHaveBeenCalledOnce();
    expect(connection.status).toBe('failed');
  });
});
