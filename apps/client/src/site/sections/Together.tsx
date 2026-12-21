/**
 * Six in the evening: the rent.
 *
 * The share is the biggest thing on the page and the flatmates stand in
 * front of it. Send one home and the number goes up for everybody else,
 * which is the whole game in one tap.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { RENT_COINS, TOGETHER } from '../copy/story.ts';
import { CUTOUT } from '../media/landingPictures.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './together.module.css';

const FULL = TOGETHER.friends.length;

export function Together(): React.JSX.Element {
  const [gone, setGone] = useState<readonly string[]>([]);
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -20% 0px');
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);
  const home = FULL - gone.length;
  const share = home === 0 ? RENT_COINS : Math.ceil(RENT_COINS / home);

  return (
    <section
      id="s-together"
      className={cx(shared.section, shared.dusk, styles.together)}
      aria-labelledby="together-title"
    >
      <div className={cx(shared.inner, styles.top)}>
        <SectionHead id="together-title" title={TOGETHER.title} className={styles.head} />
        <p className={styles.lede}>{TOGETHER.lede}</p>
      </div>

      <div ref={ref} className={cx(styles.table, seen && styles.on)}>
        <p className={styles.share} aria-live="polite" data-testid="site-rent-share">
          <span key={share} className={styles.number}>
            {share}
          </span>
          <span className={styles.each}>{home === 0 ? TOGETHER.nobody : TOGETHER.each}</span>
        </p>
        <ul className={styles.friends} aria-label={TOGETHER.friendsLabel}>
          {TOGETHER.friends.map((friend, index) => {
            const away = gone.includes(friend.id);
            return (
              <li key={friend.id} style={vars({ '--i': String(index) })}>
                <button
                  type="button"
                  className={cx(styles.friend, away && styles.away)}
                  aria-pressed={!away}
                  aria-label={friend.name}
                  onClick={() => {
                    setGone(away ? gone.filter((id) => id !== friend.id) : [...gone, friend.id]);
                  }}
                  data-testid={`site-rent-${friend.id}`}
                >
                  <img src={CUTOUT(friend.id)} alt="" loading="lazy" decoding="async" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={cx(shared.inner, styles.foot)}>
        <p className={styles.verdict} key={home}>
          {TOGETHER.verdicts[home]}
        </p>
        {signedIn ? null : (
          <button
            type="button"
            className={shared.ghostKey}
            onClick={() => {
              openCard('signup');
            }}
            data-testid="site-together-create"
          >
            {TOGETHER.invite}
          </button>
        )}
      </div>
    </section>
  );
}
