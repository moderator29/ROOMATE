/** What the site shows if a section throws: a friendly card with a retry. */

import { SITE_TEXT } from './copy/site.ts';
import styles from './siteFailure.module.css';

export function SiteFailure(): React.JSX.Element {
  return (
    <main className={styles.failure} role="alert">
      <h1 className={styles.title}>{SITE_TEXT.failedTitle}</h1>
      <p className={styles.line}>{SITE_TEXT.failedLine}</p>
      <div className={styles.keys}>
        <button
          type="button"
          className={styles.retry}
          onClick={() => {
            window.location.reload();
          }}
        >
          {SITE_TEXT.failedRetry}
        </button>
        <a className={styles.play} href="/play">
          {SITE_TEXT.failedPlay}
        </a>
      </div>
    </main>
  );
}
