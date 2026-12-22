/** The question box at the head of a reading page, and what it finds. */

import { useMemo, useState } from 'react';
import { DOC_TEXT } from '../copy/docs.ts';
import { HELP } from '../copy/help.ts';
import { PAGE_NAMES } from './pageMeta.ts';
import type { SitePage } from '../siteRoute.ts';
import { SiteLink } from '../SiteLink.tsx';
import { askFor, jumpTo } from './arrival.ts';
import { findAnswers } from './search.ts';
import styles from './docPage.module.css';

export function AskBox({ page }: { readonly page: SitePage }): React.JSX.Element {
  const [asked, setAsked] = useState('');
  const answers = useMemo(() => findAnswers(asked), [asked]);
  const empty = asked.trim().length > 2 && answers.length === 0;
  return (
    <div className={styles.ask}>
      <label htmlFor="site-ask">{DOC_TEXT.ask}</label>
      <input
        id="site-ask"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={DOC_TEXT.askHint}
        value={asked}
        onChange={(event) => {
          setAsked(event.target.value);
        }}
        data-testid="site-ask"
      />
      {asked === '' ? (
        <div className={styles.tries}>
          {HELP.tries.map((one) => (
            <button
              key={one}
              type="button"
              className={styles.try}
              onClick={() => {
                setAsked(one);
              }}
            >
              {one}
            </button>
          ))}
        </div>
      ) : null}
      <div aria-live="polite">
        {empty ? <p className={styles.nothing}>{DOC_TEXT.askNothing}</p> : null}
        {answers.length === 0 ? null : (
          <ul className={styles.answers}>
            {answers.map((answer) => (
              <li key={`${answer.page}-${answer.id}`}>
                <SiteLink
                  href={`/${answer.page}`}
                  onNavigate={() => {
                    if (answer.page !== page) askFor(answer.id);
                    else {
                      setAsked('');
                      /* After the link has put the page back to its top. */
                      window.requestAnimationFrame(() => {
                        jumpTo(answer.id);
                      });
                    }
                  }}
                >
                  <strong>{answer.title}</strong>
                  <span>{answer.line}</span>
                  <em>{PAGE_NAMES[answer.page]}</em>
                </SiteLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
