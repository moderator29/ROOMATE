/**
 * The film's cards: the motto at the head, the ROOMATE title at the end.
 * The lines rise in on the reel's own clock, so every frame is the same.
 */

import { useEffect, useRef } from 'react';
import type { FilmCard } from '@roomate/content';
import { Wordmark } from '../../ui/Wordmark.tsx';
import { ownClock } from './filmClock.ts';
import styles from './film.module.css';

/** 0 before `from`, 1 after `from + over`, eased between. */
function rise(time: number, from: number, over = 0.7): number {
  const k = Math.min(1, Math.max(0, (time - from) / over));
  return k * k * (3 - 2 * k);
}

export function CardReel({
  card,
  seconds,
}: {
  readonly card: FilmCard;
  readonly seconds: number;
}): React.JSX.Element {
  const parts = useRef<(HTMLElement | null)[]>([]);
  const whole = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const clock = ownClock();
    clock.ready = true;
    window.__styleFrame = clock;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      clock.advance((now - last) / 1000);
      last = now;
      const t = clock.time;
      const starts = card.kind === 'open' ? [0.3, 1.6] : [0.2, 1.2, 2.2];
      parts.current.forEach((element, i) => {
        if (element === null) return;
        const k = rise(t, starts[i] ?? 0);
        element.style.opacity = String(k);
        element.style.transform = `translateY(${String((1 - k) * 14)}px)`;
      });
      if (whole.current !== null) {
        const out = Math.min(1, Math.max(0, (seconds - t) / 0.5));
        whole.current.style.opacity = String(card.kind === 'open' ? out : 1);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      delete window.__styleFrame;
    };
  }, [card, seconds]);

  const [first, second] = card.lines;
  return (
    <div className={styles.screen} data-testid="film-card">
      <div className={styles.card}>
        <div ref={whole} className={styles.cardInner}>
          {card.kind === 'close' ? (
            <span
              ref={(element) => {
                parts.current[0] = element;
              }}
            >
              <Wordmark width={360} idle={false} />
            </span>
          ) : null}
          <p
            className={styles.line}
            ref={(element) => {
              parts.current[card.kind === 'close' ? 1 : 0] = element;
            }}
          >
            {first}
          </p>
          <p
            className={styles.twist}
            ref={(element) => {
              parts.current[card.kind === 'close' ? 2 : 1] = element;
            }}
          >
            {second}
          </p>
        </div>
      </div>
    </div>
  );
}
