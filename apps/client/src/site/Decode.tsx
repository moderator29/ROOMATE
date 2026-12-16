/**
 * A short tracked caption that resolves letter by letter, once, when it is
 * first seen: the site's one "futuristic" text effect, kept to captions of a
 * few words. The real text is in the page from the start for readers and
 * search; only the drawn copy scrambles. Reduced motion shows it settled.
 */

import { useEffect, useState } from 'react';
import { useInView } from './useInView.ts';

const GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
const STEP_MS = 28;

export interface DecodeProps {
  readonly text: string;
  readonly className?: string | undefined;
  /** Milliseconds after it is seen before it starts. */
  readonly delay?: number | undefined;
}

export function Decode({ text, className, delay = 0 }: DecodeProps): React.JSX.Element {
  const [ref, seen] = useInView<HTMLSpanElement>();
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (!seen) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(text);
      return;
    }
    let frame = 0;
    let timer = 0;
    const started = performance.now() + delay;
    const tick = (now: number): void => {
      const settled = Math.max(0, Math.floor((now - started) / STEP_MS));
      if (settled >= text.length) {
        setShown(text);
        return;
      }
      let out = '';
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i] ?? '';
        if (i < settled || ch === ' ' || ch === '·') out += ch;
        else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? ch;
      }
      setShown(out);
      frame = window.requestAnimationFrame(tick);
    };
    timer = window.setTimeout(() => {
      frame = window.requestAnimationFrame(tick);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [seen, text, delay]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">{shown}</span>
      <span className="site-visually-hidden">{text}</span>
    </span>
  );
}
