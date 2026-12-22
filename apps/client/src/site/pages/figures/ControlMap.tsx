/** Where everything is on the screen, drawn: a phone held either way, and a keyboard. */

import { useState } from 'react';
import { cx } from '../../../ui/cx.ts';
import { HELP } from '../../copy/help.ts';
import styles from './figures.module.css';

type Way = keyof typeof HELP.map.ways;
const WAYS = Object.keys(HELP.map.ways) as Way[];

function Phone({ wide }: { readonly wide: boolean }): React.JSX.Element {
  const [w, h] = wide ? [420, 214] : [214, 420];
  return (
    <svg
      className={cx(styles.phone, wide && styles.phoneWide)}
      viewBox={`0 0 ${String(w)} ${String(h)}`}
      aria-hidden="true"
    >
      <rect className={styles.shell} width={w} height={h} rx="30" />
      <image
        className={styles.glass}
        href={wide ? '/media/guide/phone-wide.webp' : '/media/guide/phone-tall.webp'}
        x="9"
        y="9"
        width={w - 18}
        height={h - 18}
        preserveAspectRatio="xMidYMid slice"
      />
      {/* Status along the top. */}
      <rect className={styles.bar} x="24" y="25" width={wide ? 120 : 84} height="16" rx="8" />
      <circle className={styles.bar} cx={w - 34} cy="33" r="9" />
      <circle className={styles.bar} cx={w - 58} cy="33" r="9" />
      {/* The stick, and the action keys. */}
      <circle className={styles.ring} cx="58" cy={h - 58} r="32" />
      <circle className={styles.thumb} cx="66" cy={h - 66} r="14" />
      <circle className={styles.act} cx={w - 48} cy={h - 50} r="23" />
      <circle className={styles.bar} cx={w - 94} cy={h - 38} r="13" />
      {[
        ['1', 58, h - 104],
        ['2', w - 48, h - 90],
        ['3', wide ? 160 : 122, 33],
        ['4', w - 46, 62],
      ].map(([mark, x, y]) => (
        <g key={mark} transform={`translate(${String(x)} ${String(y)})`}>
          <circle className={styles.mark} r="11" />
          <text className={styles.markText} textAnchor="middle" dy="4.5">
            {mark}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Keys(): React.JSX.Element {
  return (
    <div className={styles.keyboard} aria-hidden="true">
      {HELP.map.keyRows.map((row) => (
        <div key={row.does} className={styles.keyRow}>
          <span className={styles.caps}>
            {row.keys.map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
          </span>
          <span>{row.does}</span>
        </div>
      ))}
    </div>
  );
}

export function ControlMap(): React.JSX.Element {
  const [way, setWay] = useState<Way>('upright');
  return (
    <figure className={styles.figure}>
      <div className={styles.switch} role="group" aria-label={HELP.map.label}>
        {WAYS.map((one) => (
          <button
            key={one}
            type="button"
            className={styles.choice}
            aria-pressed={way === one}
            onClick={() => {
              setWay(one);
            }}
          >
            {HELP.map.ways[one]}
          </button>
        ))}
      </div>
      <div className={styles.mapBody}>
        <div className={styles.device}>
          {way === 'keys' ? <Keys /> : <Phone wide={way === 'sideways'} />}
        </div>
        {way === 'keys' ? null : (
          <ol className={styles.legend}>
            {HELP.map.parts.map((part) => (
              <li key={part.name}>
                <strong>{part.name}</strong>
                <span>{part.line}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <figcaption>{way === 'keys' ? HELP.map.keysCaption : HELP.map.caption}</figcaption>
    </figure>
  );
}
