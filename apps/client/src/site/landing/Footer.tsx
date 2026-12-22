/** The end of the page: the links, the motto, and the mark from edge to edge. */

import { useState } from 'react';
import { BRAND, FOOTER } from '../copy/landing.ts';
import { RoomateMark } from '../brand/RoomateMark.tsx';
import { lessMotion } from '../day/useScene.ts';
import { SiteLink } from '../SiteLink.tsx';
import styles from './footer.module.css';

const MARK_HEIGHT = 213;

export function Footer(): React.JSX.Element {
  const [twist, setTwist] = useState(false);
  return (
    <footer className={styles.footer} data-testid="site-footer">
      <nav className={styles.columns} aria-label={FOOTER.label}>
        {FOOTER.columns.map((column) => (
          <div key={column.title}>
            <h2 className={styles.columnTitle}>{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.href}>
                  <SiteLink href={link.href} className={styles.link}>
                    {link.label}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <button
          type="button"
          className={styles.motto}
          aria-expanded={twist}
          onClick={() => {
            setTwist(!twist);
          }}
        >
          {BRAND.motto}
          <span hidden={!twist}>{BRAND.mottoTwist}</span>
        </button>
      </nav>
      <RoomateMark height={MARK_HEIGHT} label={BRAND.markLabel} className={styles.mark} />
      <div className={styles.base}>
        <span>{FOOTER.copyright}</span>
        <button
          type="button"
          className={styles.top}
          onClick={() => {
            window.scrollTo({ top: 0, behavior: lessMotion() ? 'auto' : 'smooth' });
          }}
        >
          {FOOTER.top}
        </button>
      </div>
    </footer>
  );
}
