/**
 * Pitch film 2's opening and closing cards (`PITCH2_SHOTS`, stage `card`):
 * the shot's lines on the night, one after another, the last in gold, the
 * wordmark under them. `?shot=<id>` picks the card; `&filmat=<s>` holds one
 * moment for a still, otherwise it plays on the page's own clock.
 */

import { useEffect, useState } from 'react';
import { pitch2Shot } from '@roomate/content';
import { smooth } from '../film3/clock.ts';
import styles from './card.module.css';

/** Seconds: the first line's start, the step between lines, each line's fade. */
const FIRST = 0.5;
const STEP = 1.1;
const FADE = 0.7;

function heldAt(): number | null {
  const raw = new URLSearchParams(window.location.search).get('filmat');
  const at = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(at) ? at : null;
}

function useCardTime(): number {
  const [held] = useState(heldAt);
  const [t, setT] = useState(held ?? 0);
  useEffect(() => {
    if (held !== null) return undefined;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      setT((now - start) / 1000);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [held]);
  return t;
}

export function FilmCard(): React.JSX.Element {
  const t = useCardTime();
  const id = new URLSearchParams(window.location.search).get('shot') ?? 'card-open';
  const shot = pitch2Shot(id);
  const lines = shot?.card ?? [];
  const seconds = shot?.seconds ?? 6;
  const closing = id === 'card-close';
  const out = 1 - smooth(t, seconds - FADE, seconds);
  return (
    <div className={styles['card']} style={{ opacity: out }}>
      {lines.map((line, i) => {
        const k = smooth(t, FIRST + i * STEP, FIRST + i * STEP + FADE);
        const last = i === lines.length - 1;
        const name = closing && i === 0;
        const kind = name ? 'name' : last ? 'turn' : 'line';
        return (
          <p
            key={line}
            className={styles[kind]}
            style={{ opacity: k, transform: `translateY(${String((1 - k) * 14)}px)` }}
          >
            {line}
          </p>
        );
      })}
      <img
        className={styles['mark']}
        src="/brand/wordmark.svg"
        alt="ROOMATE"
        style={{
          opacity: closing
            ? 0
            : smooth(t, FIRST + lines.length * STEP, FIRST + lines.length * STEP + FADE),
        }}
      />
    </div>
  );
}
