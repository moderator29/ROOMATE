/**
 * The last call before the footer: the street again, at full width, and
 * the gold key. Account and the guide sit beside it.
 */

import { BookOpen, UserPlus } from '../../ui/icons/site.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { Crown } from '../brand/Crown.tsx';
import { FINAL } from '../copy/sections.ts';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink } from '../SiteLink.tsx';
import { useInView } from '../useInView.ts';
import { cx } from '../../ui/cx.ts';
import styles from './final.module.css';

export function Final(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>();
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);
  return (
    <section className={styles.final} aria-labelledby="final-title">
      <div ref={ref} className={cx(styles.card, seen && styles.shown)}>
        <img className={styles.picture} src="/assets/site/hero-still.webp" alt="" loading="lazy" />
        <span className={styles.shade} aria-hidden="true" />
        <Crown size={44} reveal={seen} className={styles.crown} />
        <p className={styles.kicker}>{FINAL.kicker}</p>
        <h2 id="final-title" className={styles.title}>
          {FINAL.title}
        </h2>
        <p className={styles.lede}>{FINAL.lede}</p>
        <div className={styles.actions}>
          <PlayKey label={FINAL.play} testId="site-final-play" />
          {signedIn ? null : (
            <button
              type="button"
              className={styles.create}
              onClick={() => {
                openCard('signup');
              }}
              data-testid="site-final-create"
            >
              <UserPlus size={18} />
              {FINAL.create}
            </button>
          )}
        </div>
        <SiteLink href="/guide" className={styles.guide}>
          <BookOpen size={16} />
          {FINAL.guide}
        </SiteLink>
      </div>
    </section>
  );
}
