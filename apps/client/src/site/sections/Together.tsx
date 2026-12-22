/**
 * Six in the evening: the rent.
 *
 * The share is the biggest thing on the page and the flatmates stand in
 * front of it. They turn up one at a time and it is split again for each,
 * from all of it down to a fifth; the last place is yours. Ask one for the money and it ducks, with a reason, and the
 * number goes up for whoever is left. It ends where the game does: the rent
 * is 1,200 coins and you are the one who pays it.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { RENT_COINS, TOGETHER } from '../copy/story.ts';
import { CAST_CUT, YOU } from '../media/landingPictures.ts';
import { lessMotion } from '../day/useScene.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import { useCount } from './useCount.ts';
import styles from './together.module.css';

/** The whole flat: four flatmates and you. */
const EVERYBODY = TOGETHER.friends.length + 1;
/** They turn up one by one, and the share drops each time. */
const TURN_UP_MS = 380;

export function Together(): React.JSX.Element {
  /** Who has been asked, in order. */
  const [asked, setAsked] = useState<readonly string[]>([]);
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -20% 0px');
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);
  const [here, setHere] = useState(() => (lessMotion() ? EVERYBODY : 1));
  useEffect(() => {
    if (!seen || here === EVERYBODY) return;
    const next = window.setTimeout(() => {
      setHere(here + 1);
    }, TURN_UP_MS);
    return () => {
      window.clearTimeout(next);
    };
  }, [seen, here]);
  const settled = here === EVERYBODY;
  /** Whoever has turned up and is still pretending, and you. */
  const paying = here - asked.length;
  const share = RENT_COINS / paying;
  const count = useCount(share);
  const last = TOGETHER.friends.find((friend) => friend.id === asked.at(-1));
  const said = settled && paying === 1 ? TOGETHER.alone : (last?.excuse ?? TOGETHER.theory);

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

        <div ref={ref} className={styles.table}>
          <p
            className={styles.share}
            aria-live={settled ? 'polite' : 'off'}
            data-testid="site-rent-share"
          >
            <span
              ref={count}
              className={styles.number}
              style={vars({ '--digits': String(String(share).length) })}
            />
            <span className={styles.each}>
              {settled && paying === 1 ? TOGETHER.yours : TOGETHER.each}
            </span>
          </p>
          <ul className={styles.friends} aria-label={TOGETHER.friendsLabel}>
            {TOGETHER.friends.map((friend, index) => {
              const ducked = asked.includes(friend.id);
              return (
                <li key={friend.id} style={vars({ '--i': String(index) })}>
                  <button
                    type="button"
                    className={cx(
                      styles.friend,
                      seen && index < here && styles.here,
                      ducked && styles.ducked,
                    )}
                    disabled={!settled}
                    aria-pressed={ducked}
                    aria-label={friend.name}
                    onClick={() => {
                      setAsked(
                        ducked ? asked.filter((id) => id !== friend.id) : [...asked, friend.id],
                      );
                    }}
                    data-testid={`site-rent-${friend.id}`}
                  >
                    <img src={CAST_CUT(friend.id)} alt="" loading="lazy" decoding="async" />
                  </button>
                </li>
              );
            })}
            <li
              className={cx(
                styles.you,
                settled && styles.here,
                settled && paying === 1 && styles.alone,
              )}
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
