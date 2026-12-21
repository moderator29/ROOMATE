/**
 * Eight in the evening: a building across the road with its lights on.
 *
 * Every window is a thing. A lit one is in the game today, a half-lit one
 * is being built and a dark one is only planned. They come on one after
 * another as the building is reached; a tap opens the blind and says what
 * is inside. The list is `copy/story.ts`, so moving a thing on is one word.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { STATUS_LABEL, type Status } from '../copy/sections.ts';
import { COMING } from '../copy/story.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './coming.module.css';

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
          return (
            <li key={item.id} style={vars({ '--i': String((index * 7) % 10) })}>
              <button
                type="button"
                className={cx(styles.window, styles[item.status], chosen && styles.open)}
                aria-expanded={chosen}
                onClick={() => {
                  setOpen(chosen ? null : item.id);
                }}
                data-testid={`site-coming-${item.id}`}
              >
                <span className={styles.light} aria-hidden="true" />
                <span className={styles.name}>{item.title}</span>
                <span className={styles.inside} hidden={!chosen}>
                  {item.body}
                </span>
                <span className={styles.status}>{STATUS_LABEL[item.status]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
