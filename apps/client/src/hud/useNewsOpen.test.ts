import { StrictMode, act, createElement as h, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NEWS_MS, useNewsOpen } from './useNewsOpen.ts';

/*
 * The first strip showed the objective open for 33 seconds: its timer was
 * cleared by the second mount and never started again. There is no DOM in
 * these tests; a component that draws nothing needs only this much of one.
 */
const doc = { nodeType: 9, addEventListener: () => undefined, activeElement: null };
const box = (): HTMLElement =>
  ({
    nodeType: 1,
    nodeName: 'DIV',
    tagName: 'DIV',
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: doc,
    addEventListener: () => undefined,
  }) as unknown as HTMLElement;

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
  vi.stubGlobal('document', doc);
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

interface Card {
  readonly open: () => boolean;
  readonly mounts: () => number;
  readonly say: (news: string | null) => Promise<void>;
}

async function card(first: string): Promise<Card> {
  let open = false;
  let mounts = 0;
  const Probe = ({ news }: { readonly news: string | null }): null => {
    [open] = useNewsOpen(news);
    useEffect(() => {
      mounts += 1;
    }, []);
    return null;
  };
  const root = createRoot(box());
  const say = (news: string | null): Promise<void> =>
    act(async () => {
      root.render(h(StrictMode, null, h(Probe, { news })));
      await Promise.resolve();
    });
  await say(first);
  return {
    open: () => open,
    mounts: () => mounts,
    say,
  };
}

const pass = (ms: number): Promise<void> =>
  act(async () => {
    vi.advanceTimersByTime(ms);
    await Promise.resolve();
  });

describe('the objective opens on news and folds', () => {
  it('folds after its time under a strict double mount', async () => {
    const one = await card('meet:0');
    expect(one.mounts()).toBe(2);
    expect(one.open()).toBe(true);
    await pass(NEWS_MS - 100);
    expect(one.open()).toBe(true);
    await pass(200);
    expect(one.open()).toBe(false);
  });

  it('keeps its time across a remount, and stays folded on a later one', async () => {
    await card('meet:1');
    await pass(NEWS_MS / 2);
    const again = await card('meet:1');
    expect(again.open()).toBe(true);
    await pass(NEWS_MS / 2 + 100);
    expect(again.open()).toBe(false);
    expect((await card('meet:1')).open()).toBe(false);
  });

  it('is folded while there is no news to show', async () => {
    const one = await card('meet:4');
    await one.say(null);
    expect(one.open()).toBe(false);
  });

  it('opens again when a step is done', async () => {
    const one = await card('meet:2');
    await pass(NEWS_MS + 100);
    await one.say('meet:3');
    expect(one.open()).toBe(true);
    await pass(NEWS_MS + 100);
    expect(one.open()).toBe(false);
  });
});
