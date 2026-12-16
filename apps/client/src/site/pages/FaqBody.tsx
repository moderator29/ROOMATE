/** The FAQ page's groups, each question opened in place. */

import { Plus } from '../../ui/icons/site.ts';
import { FAQ } from '../copy/faq.ts';
import styles from './docPage.module.css';

export function FaqBody(): React.JSX.Element {
  return (
    <>
      {FAQ.map((group, index) => (
        <section key={group.id} id={group.id} className={styles.section} tabIndex={-1}>
          <h2 className={styles.sectionTitle}>
            <span className={styles.sectionIndex}>{String(index + 1).padStart(2, '0')}</span>
            {group.title}
          </h2>
          {group.items.map((item) => (
            <details key={item.id} className={styles.faq}>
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
        </section>
      ))}
    </>
  );
}
