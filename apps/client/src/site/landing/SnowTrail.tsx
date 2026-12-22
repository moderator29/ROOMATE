/**
 * The snow in the hero remembers a finger. Drag across the heap and it leaves
 * a groove, which slowly fills in again.
 *
 * Only snow takes a mark: the first touch reads the picture once, very small,
 * and a point counts where the picture is white and nobody is standing. The
 * canvas draws only while there is a groove to draw.
 */

import { useEffect, useRef } from 'react';
import { lessMotion } from '../day/useScene.ts';
import styles from './hero.module.css';

/** A groove is gone after this long. */
const FILL_MS = 6500;
const MOST_POINTS = 260;
/** The picture is read at this width. */
const LOOK_PX = 160;
/** Snow is at least this bright, and this far from any strong colour. */
const WHITE = 188;
const GREY_SPREAD = 46;
/** Snow lies on the ground: nothing above this part of the picture counts. */
const GROUND = 0.5;

interface Mark {
  readonly x: number;
  readonly y: number;
  readonly at: number;
  /** False where the finger came down or crossed something that is not snow. */
  readonly joined: boolean;
}

interface Look {
  readonly src: string;
  readonly wide: number;
  readonly tall: number;
  readonly street: Uint8ClampedArray;
  readonly cast: Uint8ClampedArray;
}

/** Shrunk away from the main thread, so the first touch never waits for it. */
async function pixels(
  picture: HTMLImageElement,
  wide: number,
  tall: number,
): Promise<Uint8ClampedArray | null> {
  const file = await fetch(picture.currentSrc);
  const small = await createImageBitmap(await file.blob(), {
    resizeWidth: wide,
    resizeHeight: tall,
  });
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = tall;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (pen === null) return null;
  pen.drawImage(small, 0, 0);
  small.close();
  return pen.getImageData(0, 0, wide, tall).data;
}

async function look(street: HTMLImageElement, cast: HTMLImageElement): Promise<Look | null> {
  if (street.naturalWidth === 0 || cast.naturalWidth === 0) return null;
  const src = street.currentSrc;
  const tall = Math.round((LOOK_PX * street.naturalHeight) / street.naturalWidth);
  /* One after the other: two small pauses nobody feels, not one somebody might. */
  const one = await pixels(street, LOOK_PX, tall);
  const two = await pixels(cast, LOOK_PX, tall);
  if (one === null || two === null) return null;
  return { src, wide: LOOK_PX, tall, street: one, cast: two };
}

function isSnow(seen: Look, x: number, y: number): boolean {
  if (y < GROUND || y > 1 || x < 0 || x > 1) return false;
  const col = Math.min(seen.wide - 1, Math.floor(x * seen.wide));
  const row = Math.min(seen.tall - 1, Math.floor(y * seen.tall));
  const at = (row * seen.wide + col) * 4;
  if ((seen.cast[at + 3] ?? 0) > 40) return false;
  const r = seen.street[at] ?? 0;
  const g = seen.street[at + 1] ?? 0;
  const b = seen.street[at + 2] ?? 0;
  return Math.min(r, g, b) > WHITE && Math.max(r, g, b) - Math.min(r, g, b) < GREY_SPREAD;
}

export function SnowTrail(): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d') ?? null;
    const stage = canvas?.parentElement;
    if (canvas === null || pen === null || !stage || lessMotion()) return;
    const street = stage.querySelector<HTMLImageElement>('[data-street] img');
    const cast = stage.querySelector<HTMLImageElement>('[data-cast] img');
    if (street === null || cast === null) return;
    const css = getComputedStyle(canvas);
    const groove = css.getPropertyValue('--site-noon-shade');
    const lip = css.getPropertyValue('--site-snow');
    let seen: Look | null = null;
    let looking = false;
    let marks: Mark[] = [];
    let frame = 0;

    const stroke = (now: number, colour: string, width: number, drop: number): void => {
      pen.strokeStyle = colour;
      for (let i = 1; i < marks.length; i += 1) {
        const from = marks[i - 1];
        const to = marks[i];
        if (from === undefined || to === undefined || !to.joined) continue;
        const left = 1 - (now - to.at) / FILL_MS;
        if (left <= 0) continue;
        pen.globalAlpha = Math.min(1, left * 1.6);
        pen.lineWidth = width * (0.45 + 0.55 * left);
        pen.beginPath();
        pen.moveTo(from.x, from.y + drop);
        pen.lineTo(to.x, to.y + drop);
        pen.stroke();
      }
    };
    const draw = (): void => {
      const now = performance.now();
      marks = marks.filter((mark) => now - mark.at < FILL_MS);
      pen.clearRect(0, 0, canvas.width, canvas.height);
      /* Pushed-up snow on the low side, then the groove in its own shade. */
      stroke(now, lip, 20, 5);
      stroke(now, groove, 13, 0);
      frame = marks.length > 0 ? window.requestAnimationFrame(draw) : 0;
    };
    const mark = (event: PointerEvent): void => {
      if (seen === null || seen.src !== street.currentSrc) {
        if (looking) return;
        looking = true;
        /* A picture that cannot be read leaves the snow as it is. */
        void look(street, cast)
          .then((found) => {
            seen = found;
          })
          .catch(() => undefined)
          .finally(() => {
            looking = false;
          });
        return;
      }
      const box = street.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      const before = marks.at(-1);
      if (!isSnow(seen, x, y)) {
        if (before?.joined === true) marks.push({ ...before, joined: false });
        return;
      }
      if (frame === 0) {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
        pen.lineCap = 'round';
      }
      const at = canvas.getBoundingClientRect();
      const next = { x: event.clientX - at.left, y: event.clientY - at.top };
      const close =
        before !== undefined &&
        event.type === 'pointermove' &&
        performance.now() - before.at < 240 &&
        Math.hypot(next.x - before.x, next.y - before.y) < 160;
      marks.push({ ...next, at: performance.now(), joined: close });
      if (marks.length > MOST_POINTS) marks.shift();
      if (frame === 0) frame = window.requestAnimationFrame(draw);
    };
    /* A mouse would otherwise pick the picture up and carry it off. */
    const stay = (event: Event): void => {
      event.preventDefault();
    };
    stage.addEventListener('dragstart', stay);
    stage.addEventListener('pointerdown', mark, { passive: true });
    stage.addEventListener('pointermove', mark, { passive: true });
    return () => {
      stage.removeEventListener('dragstart', stay);
      stage.removeEventListener('pointerdown', mark);
      stage.removeEventListener('pointermove', mark);
      window.cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas ref={ref} className={styles.trail} aria-hidden="true" />;
}
