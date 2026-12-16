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

/** The motto card: the lines in turn, the last in gold with its underline drawn in. */
function Motto({ t, lines }: { readonly t: number; readonly lines: readonly string[] }) {
  return (
    <>
      {lines.map((line, i) => {
        const k = smooth(t, FIRST + i * STEP, FIRST + i * STEP + FADE);
        const last = i === lines.length - 1;
        return (
          <p
            key={line}
            className={styles[last ? 'turn' : 'line']}
            style={{ opacity: k, transform: `translateY(${String((1 - k) * 14)}px)` }}
          >
            {line}
            {last ? (
              <span
                className={styles['underline']}
                style={{
                  transform: `scaleX(${String(smooth(t, FIRST + i * STEP + 0.5, FIRST + i * STEP + 1.3))})`,
                }}
              />
            ) : null}
          </p>
        );
      })}
      <img
        className={styles['mark']}
        src="/brand/wordmark.svg"
        alt="ROOMATE"
        style={{
          opacity: smooth(t, FIRST + lines.length * STEP, FIRST + lines.length * STEP + FADE),
        }}
      />
    </>
  );
}

/**
 * The end card: the wordmark settles, the motto under it, and one raccoon
 * peeks in from the edge as a last gag.
 */
function EndCard({ t, lines }: { readonly t: number; readonly lines: readonly string[] }) {
  const settle = smooth(t, 0.2, 1.4);
  const motto = smooth(t, 1.3, 2.1);
  const peek = smooth(t, 2.8, 3.5) - smooth(t, 4.6, 5.1);
  return (
    <>
      <img
        className={styles['logo']}
        src="/brand/wordmark.svg"
        alt="ROOMATE"
        style={{ opacity: settle, transform: `scale(${String(1.12 - 0.12 * settle)})` }}
      />
      {lines.slice(1).map((line, i) => (
        <p
          key={line}
          className={styles[i === lines.length - 2 ? 'turn' : 'line']}
          style={{ opacity: motto, transform: `translateY(${String((1 - motto) * 10)}px)` }}
        >
          {line}
        </p>
      ))}
      <img
        className={styles['peek']}
        src="/assets/portraits/freeloader-head.png"
        alt=""
        style={{ transform: `translate(${String((1 - peek) * 110)}%, 0) rotate(-14deg)` }}
      />
    </>
  );
}

export function FilmCard(): React.JSX.Element {
  const t = useCardTime();
  const id = new URLSearchParams(window.location.search).get('shot') ?? 'card-open';
  const shot = pitch2Shot(id);
  const lines = shot?.card ?? [];
  const seconds = shot?.seconds ?? 6;
  const closing = id === 'card-close';
  const out = closing ? 1 : 1 - smooth(t, seconds - FADE, seconds);
  return (
    <div className={styles['card']} style={{ opacity: out }}>
      {closing ? <EndCard t={t} lines={lines} /> : <Motto t={t} lines={lines} />}
    </div>
  );
}
