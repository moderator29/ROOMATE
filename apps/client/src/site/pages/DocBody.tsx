/** The sections of a reading page, block by block, with the guide's controls table. */

import { CONTROL_BINDINGS } from '@roomate/content';
import { DOC_TEXT, type DocBlock, type DocContent } from '../copy/docs.ts';
import styles from './docPage.module.css';

function Controls(): React.JSX.Element {
  return (
    <div className={styles.tableWrap}>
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
              <td>{control.touch}</td>
              <td>{control.keysWords}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
      return <Controls />;
  }
}

export function DocBody({ doc }: { readonly doc: DocContent }): React.JSX.Element {
  return (
    <>
      {doc.sections.map((section, index) => (
        <section key={section.id} id={section.id} className={styles.section} tabIndex={-1}>
          <h2 className={styles.sectionTitle}>
            <span className={styles.sectionIndex}>{String(index + 1).padStart(2, '0')}</span>
            {section.title}
          </h2>
          {section.blocks.map((block, at) => (
            <Block key={`${section.id}-${String(at)}`} block={block} />
          ))}
        </section>
      ))}
    </>
  );
}
