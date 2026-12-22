/**
 * Three in the morning: the questions people lie awake with. Choosing one
 * opens the fridge: a dark room, one tall beam of light with the answer in
 * it, and whoever was already standing there. On a wide screen the light
 * fills the right side; on a phone it opens under the question. The missing
 * breakfast is in there too, behind one of them.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { FAQ, FAQ_ON_LANDING } from '../copy/faq.ts';
import { FAQ_BLOCK } from '../copy/story.ts';
import { BOWL, CAST_CUT } from '../media/landingPictures.ts';
import { SiteLink } from '../SiteLink.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './faq.module.css';

const ITEMS = FAQ.flatMap((group) => group.items).filter((item) =>
  FAQ_ON_LANDING.includes(item.id),
);

/** Who is found at the fridge, question by question. */
const AWAKE = ['freeloader', 'nightowl', 'bosslady', 'boss'] as const;

export function FaqBlock(): React.JSX.Element {
  const [open, setOpen] = useState(ITEMS[0]?.id);
  const [found, setFound] = useState(false);
  return (
    <section
      id="s-faq"
      className={cx(shared.section, shared.late, styles.kitchen)}
      aria-labelledby="faq-title"
    >
      <div className={shared.inner}>
        <SectionHead id="faq-title" title={FAQ_BLOCK.title} className={styles.head} />
        <ul className={styles.list}>
          {ITEMS.map((item, index) => {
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
                <div id={`faq-${item.id}`} className={styles.light} hidden={!on}>
                  <div className={styles.answer}>
                    {item.answer.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                  <img
                    className={styles.caught}
                    src={CAST_CUT(AWAKE[index % AWAKE.length] ?? AWAKE[0])}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  {item.id === FAQ_BLOCK.bowl.on ? (
                    <button
                      type="button"
                      className={styles.bowl}
                      aria-label={FAQ_BLOCK.bowl.label}
                      onClick={() => {
                        setFound(true);
                      }}
                      data-testid="site-bowl"
                    >
                      <img src={BOWL} alt="" loading="lazy" decoding="async" />
                    </button>
                  ) : null}
                  {item.id === FAQ_BLOCK.bowl.on && found ? (
                    <p className={styles.owns} role="status">
                      {FAQ_BLOCK.bowl.says}
                    </p>
                  ) : null}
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
