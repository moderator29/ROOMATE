/** The FAQ page's groups, each question opened in place. */

import { Plus } from '../../ui/icons/site.ts';
import { FAQ } from '../copy/faq.ts';
import { SectionTitle } from './SectionTitle.tsx';
import styles from './docPage.module.css';

export function FaqBody(): React.JSX.Element {
  return (
    <>
      {FAQ.map((group) => (
        <section key={group.id} id={group.id} className={styles.section} tabIndex={-1}>
          <SectionTitle page="faq" id={group.id} title={group.title} />
          {group.items.map((item) => (
            <details key={item.id} id={item.id} tabIndex={-1} className={styles.faq}>
              <summary className={styles.question}>
                {item.question}
                <span className={styles.sign} aria-hidden="true">
                  <Plus size={24} />
                </span>
              </summary>
              <div className={styles.answer}>
                {item.answer.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </details>
          ))}
        </section>
      ))}
    </>
  );
}
