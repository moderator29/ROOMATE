/**
 * What the site shows if a section throws: a friendly card with a retry.
 * A piece of code that never arrived is the connection's doing, not a
 * broken page, and is said as one.
 */

import { ChunkLoadError } from '../platform/loadChunk.ts';
import { SITE_TEXT } from './copy/site.ts';
import styles from './siteFailure.module.css';

export function SiteFailure({ error }: { readonly error?: unknown }): React.JSX.Element {
  const lineDropped = error instanceof ChunkLoadError;
  return (
    <main className={styles.failure} role="alert">
      <h1 className={styles.title}>
        {lineDropped ? SITE_TEXT.droppedTitle : SITE_TEXT.failedTitle}
      </h1>
      <p className={styles.line}>{lineDropped ? SITE_TEXT.droppedLine : SITE_TEXT.failedLine}</p>
      <div className={styles.keys}>
        <button
          type="button"
          className={styles.retry}
          onClick={() => {
            window.location.reload();
          }}
        >
          {lineDropped ? SITE_TEXT.droppedRetry : SITE_TEXT.failedRetry}
        </button>
        {lineDropped ? null : (
          <a className={styles.play} href="/play">
            {SITE_TEXT.failedPlay}
          </a>
        )}
      </div>
    </main>
  );
}
