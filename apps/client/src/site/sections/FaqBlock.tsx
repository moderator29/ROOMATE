/**
 * Three in the morning: the questions people lie awake with. Choosing one
 * opens the fridge, and the answer is in the light. On a wide screen the
 * open door stands beside the questions; on a phone it opens under the one
 * that was asked.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { FAQ, FAQ_ON_LANDING } from '../copy/faq.ts';
import { FAQ_BLOCK } from '../copy/story.ts';
import { SiteLink } from '../SiteLink.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './faq.module.css';

const ITEMS = FAQ.flatMap((group) => group.items).filter((item) =>
  FAQ_ON_LANDING.includes(item.id),
);

export function FaqBlock(): React.JSX.Element {
  const [open, setOpen] = useState(ITEMS[0]?.id);
  return (
    <section id="s-faq" className={cx(shared.section, shared.late)} aria-labelledby="faq-title">
      <div className={shared.inner}>
        <SectionHead id="faq-title" title={FAQ_BLOCK.title} className={styles.head} />
        <ul className={styles.list}>
          {ITEMS.map((item) => {
            const on = item.id === open;
            return (
              <li key={item.id}>
                <h3 className={styles.ask}>
                  <button
                    type="button"
                    className={styles.question}
                    aria-expanded={on}
                    aria-controls={`faq-${item.id}`}
                    onClick={() => {
                      setOpen(item.id);
                    }}
                  >
                    {item.question}
                  </button>
                </h3>
                <div id={`faq-${item.id}`} className={styles.fridge} hidden={!on}>
                  {item.answer.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        <SiteLink href="/faq" className={shared.ghostKey} testId="site-faq-all">
          {FAQ_BLOCK.all}
        </SiteLink>
      </div>
    </section>
  );
}
