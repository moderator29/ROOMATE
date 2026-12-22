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

/**
 * An element's own box, as `offsetWidth` and `offsetHeight` have it: read once
 * the first time it is asked for, and kept up by the browser from then on.
 * Call it as often as you like, after any write.
 */
export function sizeOf(element: HTMLElement): Size {
  const known = sizes.get(element);
  if (known !== undefined) return known;
  const size = { width: element.offsetWidth, height: element.offsetHeight };
  if (typeof ResizeObserver === 'undefined') return size;
  sizes.set(element, size);
  watch(element);
  return size;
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
