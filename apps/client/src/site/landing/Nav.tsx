/**
 * The top of every site page: the mark on the left, the account and the
 * menu on the right. It scrolls away with the page. On the landing the dock
 * (`day/DayDock.tsx`) takes over from there; on a reading page the Play key
 * stands beside the menu instead.
 */

import { cx } from '../../ui/cx.ts';
import { RoomateMark } from '../brand/RoomateMark.tsx';
import { BRAND, NAV } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink } from '../SiteLink.tsx';
import { hello } from './hello.ts';
import { setMenu, useMenu } from './menuStore.ts';
import { Timetable } from './Timetable.tsx';
import styles from './nav.module.css';

export interface NavProps {
  /** The link that names the page on screen, if it is one of the pages. */
  readonly current?: string | undefined;
  /** Over the hero the bar stands on the picture; on a page it has its own ground. */
  readonly overHero?: boolean | undefined;
}

export function Nav({ current, overHero = false }: NavProps): React.JSX.Element {
  const open = useMenu((s) => s.open);
  const status = useSiteAccount((s) => s.status);
  const name = useSiteAccount((s) => s.name);
  const openCard = useSiteAccount((s) => s.openCard);

  return (
    <>
      <a className={styles.skip} href="#main">
        {NAV.skip}
      </a>
      <header
        className={cx(
          styles.bar,
          overHero && styles.over,
          overHero && (hello().look === 'night' || hello().look === 'evening') && styles.overNight,
        )}
        data-testid="site-nav"
      >
        <SiteLink href="/" className={styles.home} ariaLabel={BRAND.homeLabel}>
          <RoomateMark height={48} reveal={overHero} label={BRAND.markLabel} />
        </SiteLink>
        <div className={styles.actions}>
          {status === 'signedIn' ? (
            <SiteLink href="/play#profile" className={styles.text} testId="site-account-name">
              {name}
            </SiteLink>
          ) : (
            <button
              type="button"
              className={styles.text}
              onClick={() => {
                openCard('signin');
              }}
              data-testid="site-sign-in"
            >
              {NAV.signIn}
            </button>
          )}
          <button
            type="button"
            className={styles.menu}
            aria-haspopup="dialog"
            onClick={() => {
              setMenu(true);
            }}
            data-testid="site-menu-key"
          >
            {NAV.menu}
          </button>
          {overHero ? null : (
            <PlayKey
              label={NAV.play}
              size="compact"
              className={styles.play}
              testId="site-nav-play"
            />
          )}
        </div>
      </header>
      <Timetable
        open={open}
        current={current}
        onClose={() => {
          setMenu(false);
        }}
      />
    </>
  );
}
