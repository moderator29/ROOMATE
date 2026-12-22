/**
 * The change from one hour to the next, for browsers without scroll
 * timelines. `sections.module.css` fades two sheets of colour as a section
 * arrives and leaves; where CSS cannot read the scroll, this writes the two
 * numbers (`--hour-in`, `--hour-out`) onto the sections that share the screen.
 */

import { lessMotion } from './useScene.ts';

/** The part of the crossing the colour changes in, as in the stylesheet. */
const FROM = 0.15;
const TO = 0.8;

const part = (value: number): number => Math.min(1, Math.max(0, (value - FROM) / (TO - FROM)));

/** Starts the fallback where it is needed; returns how to stop it. */
export function runHours(main: HTMLElement): () => void {
  if (lessMotion() || CSS.supports('animation-timeline: view()')) return () => undefined;
  let frame = 0;
  const paint = (): void => {
    frame = 0;
    const tall = window.innerHeight;
    for (const section of main.children) {
      if (!(section instanceof HTMLElement)) continue;
      const box = section.getBoundingClientRect();
      if (box.bottom < 0 || box.top > tall) continue;
      section.style.setProperty('--hour-in', (1 - part(1 - box.top / tall)).toFixed(3));
      section.style.setProperty('--hour-out', part(1 - box.bottom / tall).toFixed(3));
    }
  };
  const ask = (): void => {
    if (frame === 0) frame = window.requestAnimationFrame(paint);
  };
  window.addEventListener('scroll', ask, { passive: true });
  ask();
  return () => {
    window.removeEventListener('scroll', ask);
    window.cancelAnimationFrame(frame);
  };
}
