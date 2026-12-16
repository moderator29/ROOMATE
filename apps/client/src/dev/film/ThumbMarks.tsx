/**
 * The player's thumbs on the glass, drawn over a reel: a real thumb seen
 * from above, its pad on the spot it presses, coming in from the side of
 * the screen it belongs to, and a ring that spreads from the pad when it
 * lands. Hovering, it rides a little higher and its shadow is softer.
 */

import type { ThumbMark } from './thumbs.ts';
import styles from './film.module.css';

/** Where the pad sits in the drawing (viewBox 120 by 220). */
const PAD = { x: 60, y: 46 } as const;

function ThumbShape({ id }: { readonly id: string }): React.JSX.Element {
  return (
    <svg viewBox="0 0 120 220" className={styles.thumbShape} aria-hidden="true">
      <defs>
        <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c08463" />
          <stop offset="0.5" stopColor="#e3ae8d" />
          <stop offset="1" stopColor="#b47758" />
        </linearGradient>
        <radialGradient id={`nail-${id}`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fbe4d6" />
          <stop offset="1" stopColor="#e7bca4" />
        </radialGradient>
      </defs>
      <path d="M20 220 L23 72 Q25 14 60 12 Q95 14 97 72 L100 220 Z" fill={`url(#skin-${id})`} />
      <path
        d="M39 60 Q41 28 60 26 Q79 28 81 60 Q79 80 60 82 Q41 80 39 60 Z"
        fill={`url(#nail-${id})`}
        opacity="0.85"
      />
      <path d="M41 66 Q60 74 79 66" stroke="#f7d9c8" strokeWidth="2" fill="none" opacity="0.6" />
      <path
        d="M30 128 Q60 119 90 128"
        stroke="#9c6347"
        strokeWidth="2"
        fill="none"
        opacity="0.45"
      />
      <path
        d="M33 140 Q60 133 87 140"
        stroke="#9c6347"
        strokeWidth="1.6"
        fill="none"
        opacity="0.3"
      />
    </svg>
  );
}

export function ThumbMarks({ marks }: { readonly marks: readonly ThumbMark[] }): React.JSX.Element {
  const width = typeof window === 'undefined' ? 1280 : window.innerWidth;
  const height = typeof window === 'undefined' ? 720 : window.innerHeight;
  /* A thumb is about an eighth of a landscape phone's height across. */
  const scale = (height * 0.15) / 120;
  return (
    <div className={styles.thumbs} aria-hidden>
      {marks.map((mark, i) => {
        const left = mark.x < width / 2;
        const lift = mark.down ? 0 : 1;
        return (
          <div key={i}>
            {mark.down ? (
              <span
                className={styles.thumbRing}
                style={{ left: mark.x, top: mark.y, ['--ring' as string]: String(mark.ring) }}
              />
            ) : null}
            <div
              className={styles.thumbHand}
              style={{
                left: mark.x - PAD.x * scale,
                top: mark.y - PAD.y * scale,
                width: 120 * scale,
                height: 220 * scale,
                transformOrigin: `${String(PAD.x * scale)}px ${String(PAD.y * scale)}px`,
                transform: `translate(${String(lift * (left ? -4 : 4))}px, ${String(lift * 14)}px) rotate(${left ? 24 : -24}deg) scale(${String(1 + lift * 0.04)})`,
                filter: `drop-shadow(0 ${String(4 + lift * 8)}px ${String(6 + lift * 10)}px rgb(0 0 0 / ${String(0.34 - lift * 0.1)}))`,
              }}
            >
              <ThumbShape id={`t${String(i)}`} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
