/**
 * The snow in the hero remembers a finger. Drag across the heap and it leaves
 * a groove, which slowly fills in again. Only the drawn heap takes a mark, and
 * the canvas draws only while there is a groove to draw.
 */

import { useEffect, useRef } from 'react';
import { lessMotion } from '../day/useScene.ts';
import styles from './hero.module.css';

/** A groove is gone after this long. */
const FILL_MS = 6500;
const MOST_POINTS = 260;

interface Mark {
  readonly x: number;
  readonly y: number;
  readonly at: number;
  /** False where the finger came down or crossed something that is not snow. */
  readonly joined: boolean;
}

/** Whether a point of the screen is on the heap that is showing. */
function onSnow(heaps: readonly SVGGeometryElement[], x: number, y: number): boolean {
  return heaps.some((heap) => {
    const away = heap.getScreenCTM()?.inverse();
    return (
      away !== undefined &&
      heap.checkVisibility() &&
      heap.isPointInFill(new DOMPoint(x, y).matrixTransform(away))
    );
  });
}

export function SnowTrail(): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d') ?? null;
    const stage = canvas?.parentElement;
    if (canvas === null || pen === null || !stage || lessMotion()) return;
    const heaps = [...stage.querySelectorAll<SVGPathElement>('path[data-snow]')];
    if (heaps.length === 0) return;
    const css = getComputedStyle(canvas);
    const groove = css.getPropertyValue('--site-noon-shade');
    const lip = css.getPropertyValue('--site-snow');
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
      const before = marks.at(-1);
      if (!onSnow(heaps, event.clientX, event.clientY)) {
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
