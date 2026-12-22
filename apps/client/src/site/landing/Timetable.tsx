/**
 * The menu: the day as a timetable, one stop to a line, set as large as the
 * screen allows. A native dialog, so the page behind it is inert, Escape
 * closes it and focus comes back to the key that opened it.
 */

import { useEffect, useRef } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { NAV, STOPS } from '../copy/landing.ts';
import { clockText, useDay } from '../day/dayClock.ts';
import { SiteLink } from '../SiteLink.tsx';
import { SoundKey } from '../sound/SoundKey.tsx';
import styles from './timetable.module.css';

export interface TimetableProps {
  readonly open: boolean;
  readonly current?: string | undefined;
  readonly onClose: () => void;
}

export function Timetable({ open, current, onClose }: TimetableProps): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const stop = useDay((s) => s.stop);
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);

  useEffect(() => {
    const node = dialog.current;
    if (node === null) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      aria-label={NAV.menuTitle}
      onClose={onClose}
      data-testid="site-menu"
    >
      <div className={styles.head}>
        <p className={styles.title}>{NAV.menuTitle}</p>
        <button type="button" className={styles.close} onClick={onClose}>
          {NAV.close}
        </button>
      </div>
      <nav aria-label={NAV.label}>
        <ol className={styles.stops}>
          {STOPS.map((item, index) => (
            <li key={item.id} style={vars({ '--i': String(index) })}>
              <SiteLink
                href={`/#${item.id}`}
                className={cx(
                  styles.stop,
                  current === undefined && item.id === stop && styles.here,
                )}
                onNavigate={onClose}
              >
                <time className={styles.time}>{clockText(item.at)}</time>
                <span>{item.label}</span>
              </SiteLink>
            </li>
          ))}
        </ol>
      </nav>
      <div className={styles.foot}>
        <nav className={styles.pages} aria-label={NAV.pagesLabel}>
          {NAV.pages.map((link) => (
            <SiteLink
              key={link.id}
              href={link.href}
              className={styles.page}
              ariaCurrent={current === link.id ? 'page' : undefined}
              onNavigate={onClose}
            >
              {link.label}
            </SiteLink>
          ))}
        </nav>
        <div className={styles.account}>
          <SoundKey />
          {signedIn
            ? null
            : (['signup', 'signin'] as const).map((card) => (
                <button
                  key={card}
                  type="button"
                  className={styles.key}
                  onClick={() => {
                    onClose();
                    openCard(card);
                  }}
                >
                  {card === 'signup' ? NAV.create : NAV.signIn}
                </button>
              ))}
        </div>
      </div>
    </dialog>
  );
}
