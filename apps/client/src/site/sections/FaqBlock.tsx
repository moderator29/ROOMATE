/**
 * Four questions on the landing, opened in place, and the way to the full
 * FAQ page. Native disclosure, so it works by keyboard and without script.
 */

import { ChevronRight, Plus } from '../../ui/icons/site.ts';
import { FAQ, FAQ_ON_LANDING } from '../copy/faq.ts';
import { FAQ_BLOCK } from '../copy/sections.ts';
import { SiteLink } from '../SiteLink.tsx';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './faq.module.css';

const ITEMS = FAQ.flatMap((group) => group.items).filter((item) =>
  FAQ_ON_LANDING.includes(item.id),
);

export function FaqBlock(): React.JSX.Element {
  return (
    <section id="s-faq" className={shared.section} aria-labelledby="faq-title">
      <div className={`${shared.inner} ${styles.layout}`}>
        <div>
          <SectionHead
            id="faq-title"
            number={FAQ_BLOCK.number}
            kicker={FAQ_BLOCK.kicker}
            title={FAQ_BLOCK.title}
          />
          <SiteLink href="/faq" className={shared.ghostKey} testId="site-faq-all">
            {FAQ_BLOCK.all}
            <ChevronRight size={16} />
          </SiteLink>
        </div>
        <Reveal className={styles.list}>
          {ITEMS.map((item, index) => (
            <details
              key={item.id}
              className={styles.item}
              style={{ '--i': index } as React.CSSProperties}
            >
              <summary className={styles.question}>
                {item.question}
                <span className={styles.sign} aria-hidden="true">
                  <Plus size={18} />
                </span>
              </summary>
              <div className={styles.answer}>
                {item.answer.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
