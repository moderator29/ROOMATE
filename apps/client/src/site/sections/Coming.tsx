/**
 * Eight in the evening: a building across the road with its lights on.
 *
 * Every window is a thing. A lit one is in the game today, a half-lit one
 * is being built and a dark one is only planned. They come on one after
 * another as the building is reached; a tap brings the blind
 * down with the answer written on it. The list is `copy/story.ts`, so moving a thing on is one word.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { STATUS_LABEL, type Status } from '../copy/sections.ts';
import { COMING } from '../copy/story.ts';
import { useInView } from '../useInView.ts';
import { CAST_CUT, WINDOW_FRAME } from '../media/landingPictures.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './coming.module.css';

/** Who is in each lit window, and what they are up to when nobody looks. */
const HOME: Readonly<Record<string, { readonly who: string; readonly does: string }>> = {
  flat: { who: 'freeloader', does: 'dance' },
  weather: { who: 'boss', does: 'duck' },
  travel: { who: 'nightowl', does: 'pace' },
  cars: { who: 'bosslady', does: 'scold' },
};

const ORDER: readonly Status[] = ['available', 'building', 'planned'];

export function Coming(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLUListElement>('0px 0px -25% 0px');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section
      id="s-coming"
      className={cx(shared.section, shared.evening, styles.coming)}
      aria-labelledby="coming-title"
    >
      <div className={cx(shared.inner, styles.top)}>
        <SectionHead
          id="coming-title"
          title={COMING.title}
          lede={COMING.lede}
          className={styles.head}
        />
        <ul className={styles.key} aria-label={COMING.key}>
          {ORDER.map((status) => (
            <li key={status} className={cx(shared.badge, shared[status])}>
              {COMING.meaning[status]}
            </li>
          ))}
        </ul>
      </div>
      <ul ref={ref} className={cx(styles.house, seen && styles.on)} aria-label={COMING.pick}>
        {COMING.items.map((item, index) => {
          const chosen = open === item.id;
          const home = HOME[item.id];
          return (
            <li key={item.id} style={vars({ '--i': String((index * 7) % 10) })}>
              <button
                type="button"
                className={cx(styles.window, styles[item.status])}
                aria-expanded={chosen}
                onClick={() => {
                  setOpen(chosen ? null : item.id);
                }}
                data-testid={`site-coming-${item.id}`}
              >
                <span className={styles.frame}>
                  <span className={styles.glass}>
                    <span className={styles.room}>
                      {home === undefined ? null : (
                        <img
                          src={CAST_CUT(home.who)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className={styles.somebody}
                          data-does={home.does}
                        />
                      )}
                    </span>
                  </span>
                  <img src={WINDOW_FRAME} alt="" loading="lazy" decoding="async" />
                  <span className={styles.note} hidden={!chosen}>
                    {item.body}
                  </span>
                </span>
                <span className={styles.name}>{item.title}</span>
                <span className={styles.status}>{STATUS_LABEL[item.status]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
