import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { usePageScroll, type PageScroll } from './usePageScroll.ts';

/* There is no DOM in these tests: a component that draws nothing needs only this much of one. */
const doc = { nodeType: 9, addEventListener: () => undefined, activeElement: null };
const box = {
  nodeType: 1,
  nodeName: 'DIV',
  tagName: 'DIV',
  namespaceURI: 'http://www.w3.org/1999/xhtml',
  ownerDocument: doc,
  addEventListener: () => undefined,
} as unknown as HTMLElement;

beforeAll(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
  vi.stubGlobal('document', doc);
});
afterAll(() => {
  vi.unstubAllGlobals();
});

it('opens a place at its top and goes back to the list where he left it', async () => {
  const body = { scrollTop: 0 } as HTMLDivElement;
  let scroll: PageScroll | null = null;
  const Probe = ({ page }: { readonly page: string }): null => {
    scroll = usePageScroll(page, 'list');
    scroll.body.current = body;
    return null;
  };
  const root: Root = createRoot(box);
  const show = (page: string): Promise<void> =>
    act(() => {
      root.render(h(Probe, { page }));
      return Promise.resolve();
    });
  const rollTo = (top: number): void => {
    body.scrollTop = top;
    scroll?.onScroll();
  };

  await show('list');
  rollTo(260);
  await show('place:flat-3b');
  expect(body.scrollTop).toBe(0);
  rollTo(40);
  await show('place:late-shelf');
  expect(body.scrollTop).toBe(0);
  await show('list');
  expect(body.scrollTop).toBe(260);
  await show('list');
  expect(body.scrollTop).toBe(260);
  await act(() => {
    root.unmount();
    return Promise.resolve();
  });
});
