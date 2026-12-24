/**
 * As much of a page as React needs to draw a component of the HUD in these
 * node tests: a tree of elements, their attributes, classes and styles, and
 * a press. No layout, no selectors, no events of its own; a test that needs
 * those belongs in Playwright.
 */

import { StrictMode, act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { vi } from 'vitest';

const nothing = (): void => undefined;

class MiniNode {
  parentNode: MiniNode | null = null;
  childNodes: MiniNode[] = [];
  ownerDocument: MiniDocument | null;
  nodeValue = '';
  addEventListener = nothing;
  removeEventListener = nothing;

  constructor(
    readonly nodeType: number,
    readonly nodeName: string,
    owner: MiniDocument | null,
  ) {
    this.ownerDocument = owner;
  }
  get firstChild(): MiniNode | null {
    return this.childNodes[0] ?? null;
  }
  get lastChild(): MiniNode | null {
    return this.childNodes.at(-1) ?? null;
  }
  get nextSibling(): MiniNode | null {
    const around = this.parentNode?.childNodes ?? [];
    return around[around.indexOf(this) + 1] ?? null;
  }
  get isConnected(): boolean {
    return this.nodeType === 9 || (this.parentNode?.isConnected ?? false);
  }
  insertBefore(child: MiniNode, before: MiniNode | null): MiniNode {
    child.parentNode?.removeChild(child);
    const at = before === null ? this.childNodes.length : this.childNodes.indexOf(before);
    this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    return child;
  }
  appendChild(child: MiniNode): MiniNode {
    return this.insertBefore(child, null);
  }
  removeChild(child: MiniNode): MiniNode {
    this.childNodes = this.childNodes.filter((one) => one !== child);
    child.parentNode = null;
    return child;
  }
  contains(other: MiniNode | null): boolean {
    for (let up = other; up !== null; up = up.parentNode) if (up === this) return true;
    return false;
  }
  get textContent(): string {
    return this.nodeType === 3
      ? this.nodeValue
      : this.childNodes.map((one) => one.textContent).join('');
  }
  set textContent(text: string) {
    this.childNodes = [];
    if (text !== '')
      this.appendChild(new MiniNode(3, '#text', this.ownerDocument)).nodeValue = text;
  }
}

export class MiniElement extends MiniNode {
  readonly attributes = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, unknown> = {
    setProperty: (name: string, value: string) => {
      this.style[name] = value;
    },
  };
  offsetWidth = 0;
  offsetHeight = 0;
  focus = nothing;

  constructor(
    readonly tagName: string,
    readonly namespaceURI: string,
    owner: MiniDocument,
  ) {
    super(1, tagName, owner);
  }
  get parentElement(): MiniNode | null {
    return this.parentNode;
  }
  setAttribute(name: string, value: unknown): void {
    this.attributes.set(name, String(value));
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  getAttributeNames(): string[] {
    return [...this.attributes.keys()];
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }
  getBoundingClientRect(): Record<string, number> {
    return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
  }
  querySelector(): null {
    return null;
  }
  querySelectorAll(): readonly never[] {
    return [];
  }
  closest(): null {
    return null;
  }
  get className(): string {
    return this.attributes.get('class') ?? '';
  }
}

const HTML = 'http://www.w3.org/1999/xhtml';

class MiniDocument extends MiniNode {
  readonly documentElement: MiniElement;
  readonly body: MiniElement;
  activeElement: MiniElement | null = null;

  constructor() {
    super(9, '#document', null);
    this.documentElement = this.createElement('html');
    this.body = this.createElement('body');
    this.appendChild(this.documentElement).appendChild(this.body);
  }
  createElement(name: string): MiniElement {
    return new MiniElement(name, HTML, this);
  }
  createElementNS(space: string, name: string): MiniElement {
    return new MiniElement(name, space, this);
  }
  createTextNode(text: string): MiniNode {
    const node = new MiniNode(3, '#text', this);
    node.nodeValue = text;
    return node;
  }
  querySelector(): null {
    return null;
  }
}

let page = new MiniDocument();
let frames: ((now: number) => void)[] = [];

/** A fresh page and stopped clocks, 390 by 844. Undo with `vi.unstubAllGlobals()` and `vi.useRealTimers()`. */
export function openPage(): void {
  page = new MiniDocument();
  frames = [];
  vi.useFakeTimers({
    toFake: ['performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  });
  const frame = (draw: (now: number) => void): number => frames.push(draw);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('document', page);
  vi.stubGlobal('requestAnimationFrame', frame);
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames[id - 1] = nothing;
  });
  vi.stubGlobal('HTMLElement', MiniElement);
  vi.stubGlobal('Element', MiniElement);
  /* A picture asked for ahead of time: nothing here draws it. */
  vi.stubGlobal(
    'Image',
    class {
      src = '';
    },
  );
  vi.stubGlobal('getComputedStyle', () => ({ display: 'block', getPropertyValue: () => '' }));
  vi.stubGlobal('window', {
    innerWidth: 390,
    innerHeight: 844,
    HTMLIFrameElement: class {},
    location: { search: '', hash: '' },
    addEventListener: nothing,
    removeEventListener: nothing,
    matchMedia: () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }),
    requestAnimationFrame: frame,
    cancelAnimationFrame: nothing,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    setTimeout: (run: () => void, ms: number) => setTimeout(run, ms),
    clearTimeout: (id: number) => {
      clearTimeout(id);
    },
    setInterval: (run: () => void, ms: number) => setInterval(run, ms),
    clearInterval: (id: number) => {
      clearInterval(id);
    },
  });
}

/** Draws it as the game does, under the strict double mount. Returns how to take it away. */
export async function mount(what: ReactNode): Promise<() => Promise<void>> {
  const box = page.createElement('div');
  page.body.appendChild(box);
  const root = createRoot(box as unknown as HTMLElement);
  await settled(() => {
    root.render(createElement(StrictMode, null, what));
  });
  return () =>
    settled(() => {
      root.unmount();
    });
}

/** Does it, and waits for React to have drawn the answer. */
export function settled(run: () => void): Promise<void> {
  return act(async () => {
    run();
    await Promise.resolve();
  });
}

export function pass(ms: number): Promise<void> {
  return settled(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** One frame of whatever asked for one. */
export function drawFrame(): Promise<void> {
  return settled(() => {
    const due = frames;
    frames = [];
    for (const draw of due) draw(performance.now());
  });
}

function find(from: MiniNode, testId: string): MiniElement | null {
  for (const child of from.childNodes) {
    if (child instanceof MiniElement && child.attributes.get('data-testid') === testId)
      return child;
    const inside = find(child, testId);
    if (inside !== null) return inside;
  }
  return null;
}

export function byTestId(testId: string): MiniElement | null {
  return find(page.body, testId);
}

type Handler = 'onClick' | 'onPointerDown' | 'onPointerUp' | 'onContextMenu';

/** Presses it: the handler React holds for the element, as a real touch would reach. */
export function press(testId: string, how: Handler = 'onClick'): Promise<void> {
  const element = byTestId(testId);
  if (element === null) throw new Error(`Nothing on screen is "${testId}".`);
  const key = Object.keys(element).find((name) => name.startsWith('__reactProps$'));
  const props = (
    element as unknown as Record<string, Partial<Record<Handler, (event: object) => void>>>
  )[key ?? ''];
  return settled(() => {
    props?.[how]?.({ preventDefault: nothing });
  });
}

/** Everything on the page wearing one class. */
export function drawnAll(className: string): MiniElement[] {
  const found: MiniElement[] = [];
  const walk = (from: MiniNode): void => {
    for (const child of from.childNodes) {
      if (child instanceof MiniElement && child.className.split(' ').includes(className))
        found.push(child);
      walk(child);
    }
  };
  walk(page.body);
  return found;
}
