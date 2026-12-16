/**
 * The bar across the top of every site page: the mark, four links, the
 * account key and the gold key. Clear over the hero, it gathers a night
 * glass once the page moves, and a gold hairline under it fills as you
 * read: the rent meter. On a phone the links fold into a side sheet.
 */

import { useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { LogIn, Menu, UserPlus, X } from '../../ui/icons/site.ts';
import { RoomateMark } from '../brand/RoomateMark.tsx';
import { BRAND, HERO, NAV } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink } from '../SiteLink.tsx';
import { useScrolled } from '../useScrolled.ts';
import styles from './nav.module.css';

export interface NavProps {
  /** The link that names the page on screen, if it is one of the four. */
  readonly current?: string | undefined;
  /** Over the hero the bar starts clear; on a reading page it starts solid. */
  readonly overHero?: boolean | undefined;
}

export function Nav({ current, overHero = false }: NavProps): React.JSX.Element {
  const { away, fraction } = useScrolled();
  const [open, setOpen] = useState(false);
  const status = useSiteAccount((s) => s.status);
  const name = useSiteAccount((s) => s.name);
  const returning = useSiteAccount((s) => s.returning);
  const openCard = useSiteAccount((s) => s.openCard);
  const sheet = useRef<HTMLDivElement>(null);
  const menuKey = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuKey.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    sheet.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const signedIn = status === 'signedIn';
  const playLabel = signedIn || returning ? NAV.continue : NAV.play;

  const account = signedIn ? (
    <SiteLink href="/play#profile" className={styles.who} testId="site-account-name">
      <span className={styles.avatar} aria-hidden="true">
        {name.slice(0, 1).toUpperCase()}
      </span>
      <span className={styles.whoName}>{name}</span>
    </SiteLink>
  ) : (
    <button
      type="button"
      className={styles.signIn}
      onClick={() => {
        setOpen(false);
        openCard('signin');
      }}
      data-testid="site-sign-in"
    >
      <LogIn size={16} />
      {NAV.signIn}
    </button>
  );

  return (
    <>
      <a className={styles.skip} href="#main">
        {NAV.skip}
      </a>
      <header
        className={cx(styles.bar, (away || !overHero) && styles.solid)}
        data-testid="site-nav"
      >
        <div className={styles.inner}>
          <SiteLink href="/" className={styles.home} ariaLabel={BRAND.homeLabel}>
            <RoomateMark height={24} label={BRAND.markLabel} />
          </SiteLink>

          <nav className={styles.links} aria-label={NAV.label}>
            {NAV.links.map((link) => (
              <SiteLink
                key={link.id}
                href={link.href.startsWith('#') ? `/${link.href}` : link.href}
                className={cx(styles.link, current === link.id && styles.current)}
                ariaCurrent={current === link.id ? 'page' : undefined}
              >
                {link.label}
              </SiteLink>
            ))}
          </nav>

          <div className={styles.actions}>
            <span className={styles.wide}>{account}</span>
            <PlayKey
              label={playLabel}
              size="compact"
              className={styles.play}
              testId="site-nav-play"
            />
            <button
              ref={menuKey}
              type="button"
              className={styles.menuKey}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? NAV.menuClose : NAV.menuOpen}
              onClick={() => {
                setOpen(!open);
              }}
              data-testid="site-menu-key"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <span
          className={styles.meter}
          style={{ transform: `scaleX(${fraction.toFixed(4)})` }}
          role="presentation"
          aria-label={NAV.progress}
        />
      </header>

      <div
        id="site-menu"
        ref={sheet}
        className={cx(styles.sheet, open && styles.sheetOpen)}
        inert={!open}
        aria-hidden={!open}
        data-testid="site-menu"
      >
        <nav className={styles.sheetLinks} aria-label={NAV.label}>
          {NAV.links.map((link, index) => (
            <SiteLink
              key={link.id}
              href={link.href.startsWith('#') ? `/${link.href}` : link.href}
              className={styles.sheetLink}
              onNavigate={() => {
                setOpen(false);
              }}
            >
              <span className={styles.sheetIndex}>{String(index + 1).padStart(2, '0')}</span>
              {link.label}
            </SiteLink>
          ))}
        </nav>
        <div className={styles.sheetFoot}>
          {signedIn ? (
            account
          ) : (
            <>
              <button
                type="button"
                className={styles.sheetKey}
                onClick={() => {
                  setOpen(false);
                  openCard('signup');
                }}
              >
                <UserPlus size={18} />
                {HERO.create}
              </button>
              <button
                type="button"
                className={styles.sheetKey}
                onClick={() => {
                  setOpen(false);
                  openCard('signin');
                }}
              >
                <LogIn size={18} />
                {NAV.signIn}
              </button>
            </>
          )}
        </div>
      </div>
      {open ? (
        <div
          className={styles.scrim}
          aria-hidden="true"
          onClick={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
