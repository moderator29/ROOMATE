/**
 * The one place every control is put back to rest from.
 *
 * A hold ends in more ways than a lift, and a control that listens only for
 * the lift keeps its last value for ever when the end comes another way:
 * the window loses focus, the page is hidden, the phone is turned, a sheet
 * opens over the game, the last finger leaves the glass without the element
 * under it being told. Each control registers how to come to rest, and this
 * file is the only thing that decides when.
 *
 * It also answers "may anything be steered right now": not while a sheet or
 * a modal is open, and not while the page is hidden.
 */

import { dismissHeld, onDismissChange } from '../ui/dismissStack.ts';

export type RestReason =
  /** The window lost focus, or the page was hidden or put away. */
  | 'away'
  /** A sheet or a modal opened or closed over the game. */
  | 'overlay'
  /** The screen changed between upright and sideways. */
  | 'turn'
  /** The browser's own menu came up over the game. */
  | 'menu'
  /** The last finger left the glass. Only touch holds answer this. */
  | 'fingers-up';

type Rester = (reason: RestReason) => void;

const resters = new Set<Rester>();

/** Register how a control comes to rest. Returns its own unregister. */
export function onRest(rester: Rester): () => void {
  resters.add(rester);
  return () => {
    resters.delete(rester);
  };
}

const freed = new Set<() => void>();

/**
 * Hear the last card, sheet or modal going, once every control has come to
 * rest from it: a thumb that never left the glass may push again.
 */
export function onFreed(listener: () => void): () => void {
  freed.add(listener);
  return () => {
    freed.delete(listener);
  };
}

/** Put every control to rest. */
export function restInput(reason: RestReason): void {
  for (const rester of [...resters]) rester(reason);
  if (reason !== 'overlay' || inputSuspended()) return;
  for (const listener of [...freed]) listener();
}

/** The parts of `window` and `document` this listens to, so a test can stand in for them. */
export interface LifecycleWindow {
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
  readonly innerWidth: number;
  readonly innerHeight: number;
}
export interface LifecycleDocument {
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
  readonly visibilityState: string;
}

let hiddenNow: () => boolean = () => false;
let holds = 0;

/**
 * Hold the controls at rest for as long as something covers the game that
 * is not a sheet or a modal: a recap card, a full-screen scene. Rests them
 * now, suspends steering, and rests them again on release, so only what is
 * still held then carries on (`onFreed`). Call the returned function to let go.
 */
export function holdInput(): () => void {
  holds += 1;
  restInput('overlay');
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds = Math.max(0, holds - 1);
    restInput('overlay');
  };
}

/** True while nothing may be steered: something covers the game, or the page is hidden. */
export function inputSuspended(): boolean {
  return holds > 0 || dismissHeld() || hiddenNow();
}

let installed = 0;
let uninstall: (() => void) | null = null;

/**
 * Start listening. Counted, so two screens mounting at once share one set of
 * listeners and the last one out takes them down.
 */
export function installInputLifecycle(win: LifecycleWindow, doc: LifecycleDocument): () => void {
  installed += 1;
  if (installed === 1) uninstall = listen(win, doc);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    installed -= 1;
    if (installed === 0) {
      uninstall?.();
      uninstall = null;
    }
  };
}

function listen(win: LifecycleWindow, doc: LifecycleDocument): () => void {
  let upright = win.innerHeight >= win.innerWidth;
  hiddenNow = () => doc.visibilityState === 'hidden';

  const away = (): void => {
    restInput('away');
  };
  const menu = (): void => {
    restInput('menu');
  };
  const turned = (): void => {
    /* A browser bar sliding away is a resize too; only a real turn counts. */
    const now = win.innerHeight >= win.innerWidth;
    if (now === upright) return;
    upright = now;
    restInput('turn');
  };
  const fingers = (event: Event): void => {
    const touches = (event as { touches?: { length: number } }).touches;
    if (touches !== undefined && touches.length === 0) restInput('fingers-up');
  };
  const stopOverlay = onDismissChange(() => {
    restInput('overlay');
  });

  win.addEventListener('blur', away);
  win.addEventListener('pagehide', away);
  win.addEventListener('resize', turned);
  win.addEventListener('orientationchange', turned);
  win.addEventListener('contextmenu', menu);
  win.addEventListener('touchend', fingers);
  win.addEventListener('touchcancel', fingers);
  doc.addEventListener('visibilitychange', away);
  return () => {
    win.removeEventListener('blur', away);
    win.removeEventListener('pagehide', away);
    win.removeEventListener('resize', turned);
    win.removeEventListener('orientationchange', turned);
    win.removeEventListener('contextmenu', menu);
    win.removeEventListener('touchend', fingers);
    win.removeEventListener('touchcancel', fingers);
    doc.removeEventListener('visibilitychange', away);
    stopOverlay();
    hiddenNow = () => false;
  };
}
