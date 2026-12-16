/**
 * What's coming: the roadmap as three stages on one track (in the game,
 * being built, planned) with a light that runs along it when it is reached,
 * and the work under each stage. A filter narrows it to one stage. The list
 * lives in `copy/sections.ts`, so moving a thing on is one word.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { COMING, STATUS_LABEL, type Status } from '../copy/sections.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import { StatusBadge } from './StatusBadge.tsx';
import shared from './sections.module.css';
import styles from './coming.module.css';

const STAGES: readonly Status[] = ['available', 'building', 'planned'];

export function Coming(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>();
  const [only, setOnly] = useState<Status | null>(null);
  const stages = only === null ? STAGES : STAGES.filter((stage) => stage === only);

  return (
    <section id="s-coming" className={shared.section} aria-labelledby="coming-title">
      <div className={shared.inner}>
        <SectionHead
          id="coming-title"
          number={COMING.number}
          kicker={COMING.kicker}
          title={COMING.title}
          lede={COMING.lede}
        />
        <div className={styles.filters} role="group" aria-label={COMING.filterLabel}>
          {[null, ...STAGES].map((stage) => (
            <button
              key={stage ?? 'all'}
              type="button"
              className={cx(styles.filter, only === stage && styles.filterOn)}
              aria-pressed={only === stage}
              onClick={() => {
                setOnly(stage);
              }}
            >
              {stage === null ? COMING.all : STATUS_LABEL[stage]}
            </button>
          ))}
        </div>

        <div ref={ref} className={cx(styles.track, seen && styles.trackOn)}>
          <span className={styles.rail} aria-hidden="true">
            <span className={styles.railFill} />
          </span>
          <div className={styles.stages} data-count={stages.length}>
            {stages.map((stage, column) => (
              <div key={stage} className={styles.stage}>
                <p className={styles.stageHead}>
                  <span className={cx(styles.node, styles[stage])} aria-hidden="true" />
                  {STATUS_LABEL[stage]}
                </p>
                <ul className={styles.items}>
                  {COMING.items
                    .filter((item) => item.status === stage)
                    .map((item, row) => (
                      <li
                        key={item.id}
                        className={styles.item}
                        style={{ '--i': column * 3 + row } as React.CSSProperties}
                      >
                        <StatusBadge status={item.status} className={styles.badge} />
                        <h3 className={styles.itemTitle}>{item.title}</h3>
                        <p className={styles.itemBody}>{item.body}</p>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
