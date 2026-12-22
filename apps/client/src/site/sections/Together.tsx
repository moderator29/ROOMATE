/**
 * Six in the evening: the rent.
 *
 * The four of them behind the kitchen table, the bill on it, and the jar.
 * Ask one for the money and he shrugs, a moth leaves the jar, and he sinks
 * behind the table; the bill is split between whoever is left. When all four
 * have gone under, somebody else stands up. It ends where the game does: the
 * rent is 1,200 coins and you are the one who pays it.
 */

import { useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { RENT_COINS, TOGETHER } from '../copy/story.ts';
import { CAST_CUT } from '../media/landingPictures.ts';
import { useInView } from '../useInView.ts';
import { RentJar } from './RentJar.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import { useCount } from './useCount.ts';
import styles from './together.module.css';

/** The whole flat: four flatmates and you. */
const EVERYBODY = TOGETHER.friends.length + 1;

/** Long enough to read the last excuse before anybody else speaks. */
const LAST_WORD_MS = 2300;

/** How long a shrug is held when nothing is allowed to travel. */
const SHRUG_MS = 1100;

/** He looks up once by himself, so everybody can see that they answer. */
const GLANCES = 'freeloader';

/** Where each stands behind the table: across it in per cent, and how far back, as a share of his height. */
const PLACE: Readonly<Record<string, readonly [number, number]>> = {
  bosslady: [21, 0.13],
  freeloader: [43, 0],
  boss: [62, 0.15],
  billpayer: [81, 0.01],
};

export function Together(): React.JSX.Element {
  /** Who has been asked, in order. */
  const [asked, setAsked] = useState<readonly string[]>([]);
  /** How often anybody has been, so the moth knows. */
  const [times, setTimes] = useState(0);
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -20% 0px');
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);
  /** Whoever is still pretending, and you. */
  const paying = EVERYBODY - asked.length;
  const nobody = paying === 1;
  /** The last one has had his say, and the Landlord is up. */
  const [heard, setHeard] = useState(false);
  const alone = nobody && heard;
  useEffect(() => {
    if (!nobody) return undefined;
    const timer = window.setTimeout(() => {
      setHeard(true);
    }, LAST_WORD_MS);
    return () => {
      window.clearTimeout(timer);
      setHeard(false);
    };
  }, [nobody]);
  /** Whoever was asked last, until he ducks: with less motion this is what holds the shrug. */
  const [shrugs, setShrugs] = useState<string | null>(null);
  useEffect(() => {
    if (shrugs === null) return undefined;
    const timer = window.setTimeout(() => {
      setShrugs(null);
    }, SHRUG_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [shrugs]);
  const first = useRef<HTMLButtonElement>(null);
  const share = RENT_COINS / paying;
  const count = useCount(share);
  const last = TOGETHER.friends.find((friend) => friend.id === asked.at(-1));
  const from = alone || last === undefined ? 50 : (PLACE[last.id]?.[0] ?? 50);

  return (
    <section
      id="s-together"
      className={cx(shared.section, shared.dusk, styles.together)}
      aria-labelledby="together-title"
    >
      <div ref={ref} className={cx(styles.scene, seen && styles.on)} data-scene="">
        <span className={styles.sun} aria-hidden="true" />
        <div className={styles.words}>
          <SectionHead id="together-title" title={TOGETHER.title} className={styles.head} />
          <div className={styles.says} role="status">
            {last === undefined ? (
              <p className={styles.lede}>{TOGETHER.lede}</p>
            ) : (
              <div
                key={alone ? 'alone' : last.id}
                className={styles.bubble}
                style={vars({ '--from': `${String(from)}%` })}
              >
                <p>{alone ? TOGETHER.alone : last.excuse}</p>
                <span className="site-visually-hidden">
                  {share} {nobody ? TOGETHER.yours : TOGETHER.each}
                </span>
                {alone ? (
                  <div className={styles.keys}>
                    <button
                      type="button"
                      className={styles.key}
                      onClick={() => {
                        setAsked([]);
                        first.current?.focus({ preventScroll: true });
                      }}
                      data-testid="site-together-again"
                    >
                      {TOGETHER.again}
                    </button>
                    {signedIn ? null : (
                      <button
                        type="button"
                        className={styles.key}
                        onClick={() => {
                          openCard('signup');
                        }}
                        data-testid="site-together-create"
                      >
                        {TOGETHER.invite}
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <ul className={styles.cast} aria-label={TOGETHER.friendsLabel}>
          {TOGETHER.friends.map((friend, index) => {
            const gone = asked.includes(friend.id);
            const [at, back] = PLACE[friend.id] ?? [50, 0];
            return (
              <li
                key={friend.id}
                className={cx(styles.place, back > 0.1 && styles.behind)}
                style={vars({
                  '--at': `${String(at)}%`,
                  '--back': String(back),
                  '--i': String(index),
                })}
              >
                <button
                  ref={index === 0 ? first : undefined}
                  type="button"
                  className={cx(
                    styles.friend,
                    gone && styles.gone,
                    shrugs === friend.id && styles.shrugs,
                    times === 0 && friend.id === GLANCES && styles.glances,
                  )}
                  aria-pressed={gone}
                  aria-label={friend.name}
                  onClick={() => {
                    setTimes(times + 1);
                    setShrugs(gone ? null : friend.id);
                    setAsked(gone ? asked.filter((id) => id !== friend.id) : [...asked, friend.id]);
                  }}
                  data-testid={`site-rent-${friend.id}`}
                >
                  <img
                    className={styles.stood}
                    src={CAST_CUT(friend.id)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  {seen ? (
                    <img
                      className={styles.shrug}
                      src={CAST_CUT(friend.id, true)}
                      alt=""
                      decoding="async"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
        {seen ? (
          <img
            className={cx(styles.landlord, alone && styles.risen)}
            src={CAST_CUT('landlord')}
            alt=""
            decoding="async"
          />
        ) : null}

        <div className={styles.table}>
          <p className={styles.bill} data-testid="site-rent-share">
            <span className="site-visually-hidden">{share}</span>
            <span ref={count} className={styles.number} aria-hidden="true" />{' '}
            <span className={styles.each}>{nobody ? TOGETHER.yours : TOGETHER.each}</span>
          </p>
          <RentJar label={TOGETHER.jar} asked={times} className={styles.jar} />
        </div>
      </div>
    </section>
  );
}
