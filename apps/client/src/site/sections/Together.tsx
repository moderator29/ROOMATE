/**
 * Six in the evening: the rent.
 *
 * The share is the biggest thing on the page and the flatmates stand in
 * front of it. Ask one for the money and it ducks, with a reason, and the
 * number goes up for whoever is left. It ends where the game does: the rent
 * is 1,200 coins and you are the one who pays it.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { RENT_COINS, TOGETHER } from '../copy/story.ts';
import { CUTOUT, YOU } from '../media/landingPictures.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './together.module.css';

export function Together(): React.JSX.Element {
  /** Who has been asked, in order. */
  const [asked, setAsked] = useState<readonly string[]>([]);
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -20% 0px');
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);
  /** The flatmates still pretending, and you. */
  const paying = TOGETHER.friends.length - asked.length + 1;
  const share = String(RENT_COINS / paying);
  const last = TOGETHER.friends.find((friend) => friend.id === asked.at(-1));
  const said = paying === 1 ? TOGETHER.alone : (last?.excuse ?? TOGETHER.theory);

  return (
    <section
      id="s-together"
      className={cx(shared.section, shared.dusk, styles.together)}
      aria-labelledby="together-title"
    >
      <div className={cx(shared.inner, styles.scene)} data-scene="">
        <div className={styles.top}>
          <SectionHead id="together-title" title={TOGETHER.title} className={styles.head} />
          <p className={styles.lede}>{TOGETHER.lede}</p>
        </div>

        <div ref={ref} className={cx(styles.table, seen && styles.on)}>
          <p className={styles.share} aria-live="polite" data-testid="site-rent-share">
            <span
              key={paying}
              className={styles.number}
              style={vars({ '--digits': String(share.length) })}
            >
              {share}
            </span>
            <span className={styles.each}>{paying === 1 ? TOGETHER.yours : TOGETHER.each}</span>
          </p>
          <ul className={styles.friends} aria-label={TOGETHER.friendsLabel}>
            {TOGETHER.friends.map((friend, index) => {
              const ducked = asked.includes(friend.id);
              return (
                <li key={friend.id} style={vars({ '--i': String(index) })}>
                  <button
                    type="button"
                    className={cx(styles.friend, ducked && styles.ducked)}
                    aria-pressed={ducked}
                    aria-label={friend.name}
                    onClick={() => {
                      setAsked(
                        ducked ? asked.filter((id) => id !== friend.id) : [...asked, friend.id],
                      );
                    }}
                    data-testid={`site-rent-${friend.id}`}
                  >
                    <img src={CUTOUT(friend.id)} alt="" loading="lazy" decoding="async" />
                  </button>
                </li>
              );
            })}
            <li
              className={cx(styles.you, paying === 1 && styles.alone)}
              style={vars({ '--i': String(TOGETHER.friends.length) })}
            >
              <img src={YOU} alt="" loading="lazy" decoding="async" />
              <span>{TOGETHER.you}</span>
            </li>
          </ul>
        </div>

        <div className={styles.foot}>
          <p className={styles.said} role="status">
            <span key={said}>{said}</span>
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
      </div>
    </section>
  );
}
