/**
 * How big things on the glass are, known without asking the page.
 *
 * `offsetWidth`, `getBoundingClientRect` and, on a phone, even
 * `window.innerWidth` make the browser lay the page out again if anything has
 * been written since it last did. The labels over the world are written every
 * frame, so one read after each write was a layout per label per frame: 22 of
 * every frame's milliseconds on a slow phone's processor. A label's size only
 * changes when its words do, and the browser says so by itself.
 */

export interface Size {
  readonly width: number;
  readonly height: number;
}

const sizes = new WeakMap<Element, Size>();
let watcher: ResizeObserver | null = null;

function watch(element: Element): void {
  watcher ??= new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) {
      const box = borderBoxSize[0];
      if (box === undefined || !target.isConnected) {
        watcher?.unobserve(target);
        sizes.delete(target);
      } else sizes.set(target, { width: box.inlineSize, height: box.blockSize });
    }
  });
  watcher.observe(element, { box: 'border-box' });
}

/** A label nobody has measured yet is taken for a finger's width, for the one frame until it is. */
const UNTOLD: Size = { width: 44, height: 44 };

/**
 * An element's own box, as `offsetWidth` and `offsetHeight` have it. It is
 * never read: tags come and go as he walks, and reading each new one was a
 * layout of its own. The browser says how big it is before it is first
 * painted, and again whenever its words change.
 */
export function sizeOf(element: HTMLElement): Size {
  const known = sizes.get(element);
  if (known !== undefined) return known;
  if (typeof ResizeObserver === 'undefined')
    return { width: element.offsetWidth, height: element.offsetHeight };
  sizes.set(element, UNTOLD);
  watch(element);
  return UNTOLD;
}

let glass: Size | null = null;

const forget = (): void => {
  glass = null;
};

/** The window's own size, read again only when it has changed. */
export function screenSize(): Size {
  if (glass === null) {
    glass = { width: window.innerWidth, height: window.innerHeight };
    window.addEventListener('resize', forget, { once: true });
  }
  return glass;
}
