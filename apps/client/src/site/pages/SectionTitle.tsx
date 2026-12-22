/** A section's title, with a key that copies the address of that very part. */

import { useState } from 'react';
import { Check, Link } from '../../ui/icons/site.ts';
import { HELP } from '../copy/help.ts';
import type { SitePage } from '../siteRoute.ts';
import styles from './docPage.module.css';

export function SectionTitle({
  page,
  id,
  title,
}: {
  readonly page: SitePage;
  readonly id: string;
  readonly title: string;
}): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const copy = (): void => {
    navigator.clipboard.writeText(`${window.location.origin}/${page}#${id}`).then(
      () => {
        setCopied(true);
        window.setTimeout(() => {
          setCopied(false);
        }, 2400);
      },
      /* No leave to use the clipboard: the title stays as it was. */
      () => undefined,
    );
  };
  return (
    <div className={styles.titleRow}>
      <h2>{title}</h2>
      <button
        type="button"
        className={styles.copy}
        aria-label={copied ? HELP.copied : `${HELP.copyLink}: ${title}`}
        onClick={copy}
      >
        {copied ? <Check size={20} /> : <Link size={20} />}
      </button>
    </div>
  );
}
