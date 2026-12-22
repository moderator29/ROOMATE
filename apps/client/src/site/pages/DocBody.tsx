/** The sections of a reading page, block by block, with the guide's controls table. */

import { CONTROL_BINDINGS } from '@roomate/content';
import { DOC_TEXT, type DocBlock, type DocContent } from '../copy/docs.ts';
import { ControlMap } from './figures/ControlMap.tsx';
import { FirstGoals } from './figures/FirstGoals.tsx';
import { NeedsChart } from './figures/NeedsChart.tsx';
import { RentWeek } from './figures/RentWeek.tsx';
import { HELP } from '../copy/help.ts';
import { Plus } from '../../ui/icons/site.ts';
import type { SitePage } from '../siteRoute.ts';
import { SectionTitle } from './SectionTitle.tsx';
import styles from './docPage.module.css';

function Controls(): React.JSX.Element {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">{DOC_TEXT.controlsAction}</th>
          <th scope="col">{DOC_TEXT.controlsTouch}</th>
          <th scope="col">{DOC_TEXT.controlsKeys}</th>
        </tr>
      </thead>
      <tbody>
        {CONTROL_BINDINGS.map((control) => (
          <tr key={control.id}>
            <th scope="row">{control.name}</th>
            <td data-label={DOC_TEXT.controlsTouch}>{control.touch}</td>
            <td data-label={DOC_TEXT.controlsKeys}>{control.keysWords}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Block({ block }: { readonly block: DocBlock }): React.JSX.Element {
  switch (block.kind) {
    case 'p':
      return <p>{block.text}</p>;
    case 'list':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'review':
      return (
        <p className={styles.review}>
          <span className={styles.reviewLabel}>{DOC_TEXT.reviewLabel}</span>
          {block.text}
        </p>
      );
    case 'controls':
      return (
        <>
          <ControlMap />
          <details className={styles.faq}>
            <summary className={styles.question}>
              {HELP.inWords}
              <span className={styles.sign} aria-hidden="true">
                <Plus size={24} />
              </span>
            </summary>
            <Controls />
          </details>
        </>
      );
    case 'needs':
      return <NeedsChart />;
    case 'rent':
      return <RentWeek />;
    case 'goals':
      return <FirstGoals />;
    case 'steps':
      return (
        <ol className={styles.steps}>
          {block.items.map((step) => (
            <li key={step.do}>
              <strong>{step.do}</strong>
              <span>{step.why}</span>
            </li>
          ))}
        </ol>
      );
    case 'fix':
      return (
        <details id={block.id} tabIndex={-1} className={styles.faq}>
          <summary className={styles.question}>
            {block.problem}
            <span className={styles.sign} aria-hidden="true">
              <Plus size={24} />
            </span>
          </summary>
          <div className={styles.answer}>
            <strong>{HELP.fixTry}</strong>
            <ol>
              {block.tries.map((one) => (
                <li key={one}>{one}</li>
              ))}
            </ol>
          </div>
        </details>
      );
  }
}

export function DocBody({
  page,
  doc,
}: {
  readonly page: SitePage;
  readonly doc: DocContent;
}): React.JSX.Element {
  return (
    <>
      {doc.sections.map((section) => (
        <section key={section.id} id={section.id} className={styles.section} tabIndex={-1}>
          <SectionTitle page={page} id={section.id} title={section.title} />
          {section.blocks.map((block, at) => (
            <Block key={`${section.id}-${String(at)}`} block={block} />
          ))}
        </section>
      ))}
    </>
  );
}
