/**
 * The end of the evening (docs/LANDING-BRIEF.md §5.9). A skyline of the
 * city's flats sits on the footer with its windows lit; as it comes into
 * view they go out a few at a time, until one is left on — somebody is
 * always still up in Flat 3B. Under it: the mark, the links and the motto.
 */

import { useMemo } from 'react';
import { cx } from '../../ui/cx.ts';
import { ArrowUp } from '../../ui/icons/site.ts';
import { vars } from '../../ui/style.ts';
import { RoomateMark } from '../brand/RoomateMark.tsx';
import { BRAND, FOOTER } from '../copy/landing.ts';
import { SiteLink } from '../SiteLink.tsx';
import { useInView } from '../useInView.ts';
import styles from './footer.module.css';

interface Tower {
  readonly x: number;
  readonly w: number;
  readonly h: number;
}

const TOWERS: readonly Tower[] = [
  { x: 0, w: 70, h: 90 },
  { x: 74, w: 54, h: 150 },
  { x: 132, w: 88, h: 112 },
  { x: 224, w: 46, h: 196 },
  { x: 274, w: 96, h: 128 },
  { x: 374, w: 60, h: 168 },
  { x: 438, w: 110, h: 100 },
  { x: 552, w: 52, h: 214 },
  { x: 608, w: 84, h: 140 },
  { x: 696, w: 64, h: 176 },
  { x: 764, w: 120, h: 108 },
  { x: 888, w: 56, h: 160 },
  { x: 948, w: 92, h: 124 },
  { x: 1044, w: 60, h: 188 },
  { x: 1108, w: 92, h: 96 },
];

interface Window {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly order: number;
  readonly last: boolean;
}

/** A fixed scatter, so the skyline is the same on every visit. */
function windowsFor(towers: readonly Tower[]): readonly Window[] {
  const out: Window[] = [];
  let seed = 7;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  towers.forEach((tower, t) => {
    for (let y = 220 - tower.h + 14; y < 206; y += 16) {
      for (let x = tower.x + 9; x < tower.x + tower.w - 12; x += 14) {
        if (next() < 0.42) out.push({ key: `${t}-${x}-${y}`, x, y, order: next(), last: false });
      }
    }
  });
  const keep = out.findIndex((w) => w.x > 560 && w.x < 600);
  return out.map((w, i) => (i === keep ? { ...w, last: true } : w));
}

export function Footer(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -20% 0px');
  const windows = useMemo(() => windowsFor(TOWERS), []);

  return (
    <footer className={styles.footer} data-testid="site-footer">
      <div ref={ref} className={cx(styles.skyline, seen && styles.out)} aria-hidden="true">
        <svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice">
          {TOWERS.map((tower) => (
            <rect
              key={tower.x}
              x={tower.x}
              y={220 - tower.h}
              width={tower.w}
              height={tower.h}
              className={styles.tower}
            />
          ))}
          {windows.map((w) => (
            <rect
              key={w.key}
              x={w.x}
              y={w.y}
              width="6"
              height="8"
              className={w.last ? styles.stillUp : styles.window}
              style={vars({ '--at': `${Math.round(w.order * 2600)}ms` })}
            />
          ))}
        </svg>
      </div>

      <div className={styles.inner}>
        <div className={styles.brand}>
          <RoomateMark height={30} label={BRAND.markLabel} />
          <p className={styles.blurb}>{FOOTER.blurb}</p>
          <p className={styles.motto}>
            {BRAND.motto} <span>{BRAND.mottoTwist}</span>
          </p>
        </div>
        <nav className={styles.columns} aria-label={BRAND.name}>
          {FOOTER.columns.map((column) => (
            <div key={column.title} className={styles.column}>
              <h2 className={styles.columnTitle}>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <SiteLink href={link.href} className={styles.link}>
                      {link.label}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={styles.base}>
        <span>{FOOTER.copyright}</span>
        <a
          className={styles.top}
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'auto'
                : 'smooth',
            });
          }}
        >
          {FOOTER.top}
          <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  );
}
