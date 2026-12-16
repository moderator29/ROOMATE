/**
 * Meet the characters (the founder's profile-panel reference): a column of
 * round portraits joined by a line, and a large card for the one chosen,
 * with its portrait from the game, its name plate, its personality, the
 * first thing it says to you and bars read from its tuning in the game.
 * Changing raccoon replays the card's entrance and refills the bars.
 * A playable raccoon can be picked here: the pick waits on this device and
 * sign-up carries it onto the account (`auth/pendingRaccoon.ts`).
 */

import { useEffect, useMemo, useState, type PointerEvent } from 'react';
import { cx } from '../../ui/cx.ts';
import { Check } from '../../ui/icons/site.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { profiles } from '../characters/profiles.ts';
import { CHARACTERS } from '../copy/sections.ts';
import { useInView } from '../useInView.ts';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './characters.module.css';

/** How many stand in the landing's column; the collection has them all. */
const ON_LANDING = 8;
const TILT_DEG = 5;

export function Characters(): React.JSX.Element {
  const cast = useMemo(() => profiles().slice(0, ON_LANDING), []);
  const [chosenId, setChosenId] = useState(cast[0]?.id);
  const chosen = cast.find((p) => p.id === chosenId) ?? cast[0];
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [railRef, railSeen] = useInView<HTMLDivElement>();
  const pick = useSiteAccount((s) => s.pick);
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const moveIn = useSiteAccount((s) => s.moveIn);
  const recallPick = useSiteAccount((s) => s.recallPick);

  useEffect(() => {
    if (railSeen) recallPick();
  }, [railSeen, recallPick]);

  const lean = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    setTilt({
      x: ((event.clientX - box.left) / box.width - 0.5) * 2,
      y: ((event.clientY - box.top) / box.height - 0.5) * 2,
    });
  };

  if (chosen === undefined) return <></>;
  const index = cast.indexOf(chosen);

  return (
    <section id="s-characters" className={shared.section} aria-labelledby="characters-title">
      <div className={shared.inner}>
        <SectionHead
          id="characters-title"
          number={CHARACTERS.number}
          kicker={CHARACTERS.kicker}
          title={CHARACTERS.title}
          lede={CHARACTERS.lede}
        />
        <Reveal className={styles.panel}>
          <div
            ref={railRef}
            className={cx(styles.rail, railSeen && styles.railIn)}
            role="group"
            aria-label={CHARACTERS.pick}
            style={{ '--at': index } as React.CSSProperties}
          >
            <span className={styles.railLine} aria-hidden="true" />
            {cast.map((profile, order) => (
              <button
                key={profile.id}
                type="button"
                className={cx(
                  styles.face,
                  profile.id === chosen.id && styles.faceOn,
                  profile.id === pick && styles.faceMine,
                )}
                style={{ '--i': order } as React.CSSProperties}
                aria-pressed={profile.id === chosen.id}
                aria-label={profile.name}
                onClick={() => {
                  setChosenId(profile.id);
                }}
                data-testid={`site-character-${profile.id}`}
              >
                <img src={profile.head} alt="" width={64} height={64} loading="lazy" />
              </button>
            ))}
          </div>

          <article
            key={chosen.id}
            className={styles.card}
            style={{ '--accent': chosen.accent } as React.CSSProperties}
            aria-live="polite"
          >
            <div
              className={styles.portrait}
              onPointerMove={lean}
              onPointerLeave={() => {
                setTilt({ x: 0, y: 0 });
              }}
              style={
                {
                  '--tilt-x': `${(tilt.x * TILT_DEG).toFixed(2)}deg`,
                  '--tilt-y': `${(-tilt.y * TILT_DEG).toFixed(2)}deg`,
                } as React.CSSProperties
              }
            >
              <span className={styles.halo} aria-hidden="true" />
              <img
                className={styles.body}
                src={chosen.body}
                alt={`${chosen.name}, full length`}
                width={384}
                height={557}
                loading="lazy"
              />
              <span className={styles.floor} aria-hidden="true" />
            </div>

            <div className={styles.about}>
              <div className={styles.plate}>
                <span className={styles.plateIndex}>{String(index + 1).padStart(2, '0')}</span>
                <h3 className={styles.name}>{chosen.name}</h3>
              </div>
              <p className={styles.tagline}>{chosen.tagline}</p>
              <div className={styles.tags}>
                {chosen.flatmate ? <span className={styles.tag}>{CHARACTERS.flatmate}</span> : null}
                <span className={styles.tag}>
                  {chosen.playable ? CHARACTERS.playable : CHARACTERS.inCity}
                </span>
                {chosen.personality === null ? null : (
                  <span className={styles.tag}>
                    {CHARACTERS.personality}: {chosen.personality.name}
                  </span>
                )}
              </div>
              {chosen.playable && !signedIn ? (
                chosen.id === pick ? (
                  <p className={styles.mine} data-testid="site-character-mine">
                    <Check size={18} aria-hidden="true" />
                    <span>
                      <strong>{CHARACTERS.yours}.</strong> {CHARACTERS.yoursNote}
                    </span>
                  </p>
                ) : (
                  <button
                    type="button"
                    className={styles.moveIn}
                    onClick={() => {
                      moveIn(chosen.id);
                    }}
                    data-testid="site-character-move-in"
                  >
                    {CHARACTERS.moveIn} {chosen.name}
                  </button>
                )
              ) : null}
              {chosen.greeting === null ? null : (
                <blockquote className={styles.quote}>
                  <span className={styles.quoteLabel}>{CHARACTERS.says}</span>
                  <p>{chosen.greeting}</p>
                </blockquote>
              )}
              {chosen.traits === null ? (
                chosen.personality === null ? null : (
                  <p className={styles.blurb}>{chosen.personality.blurb}</p>
                )
              ) : (
                <div className={styles.traits}>
                  <p className={styles.traitsTitle}>{CHARACTERS.traits}</p>
                  <ul className={styles.bars}>
                    {CHARACTERS.traitLabels.map((trait, at) => {
                      const value = chosen.traits?.[trait.id] ?? 0;
                      return (
                        <li key={trait.id} className={styles.bar}>
                          <span className={styles.barLabel}>{trait.label}</span>
                          <span className={styles.barTrack}>
                            <span
                              className={styles.barFill}
                              style={
                                {
                                  '--value': value.toFixed(3),
                                  '--i': at,
                                } as React.CSSProperties
                              }
                            />
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className={styles.traitsNote}>{CHARACTERS.traitsNote}</p>
                </div>
              )}
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
