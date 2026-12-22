/**
 * The cast, as a queue on one floor: every raccoon at full height, cut out
 * of the game, and the one at the front stands largest with their name set
 * behind them as big as the screen allows. Push the queue along with a
 * finger, the arrows or the keyboard. Poke the one in front and they change
 * their pose and say the first thing they say in the game.
 *
 * Names, lines and the habits bars come from the game's own tables
 * (`characters/profiles.ts`). A playable raccoon can be picked here: the
 * pick waits on this device and sign-up carries it onto the account
 * (`auth/pendingRaccoon.ts`).
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { Check, ChevronLeft, ChevronRight } from '../../ui/icons/site.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { ACTS } from '../characters/acts.ts';
import { profiles } from '../characters/profiles.ts';
import { CHARACTERS } from '../copy/sections.ts';
import { CAST_CUT } from '../media/landingPictures.ts';
import { SiteLink } from '../SiteLink.tsx';
import { lessMotion } from '../day/useScene.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import screen from './screen.module.css';
import styles from './characters.module.css';

/** Who is at the front to begin with: one with company on both sides. */
const START = 2;

export function Characters(): React.JSX.Element {
  const cast = useMemo(() => profiles(), []);
  const [front, setFront] = useState(START);
  const [poked, setPoked] = useState<string | null>(null);
  const queue = useRef<HTMLOListElement>(null);
  const [stage, seen] = useInView<HTMLDivElement>();
  const pick = useSiteAccount((s) => s.pick);
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const moveIn = useSiteAccount((s) => s.moveIn);
  const recallPick = useSiteAccount((s) => s.recallPick);
  const chosen = cast[front] ?? cast[0];

  /* Turning the phone changes how wide a place in the queue is: whoever was at
     the front stays there. */
  const kept = useRef(START);
  useLayoutEffect(() => {
    kept.current = front;
  }, [front]);
  useLayoutEffect(() => {
    const line = queue.current;
    if (line === null) return;
    const watch = new ResizeObserver(() => {
      const one = line.children[0];
      if (one instanceof HTMLElement) line.scrollLeft = kept.current * one.offsetWidth;
    });
    watch.observe(line);
    return () => {
      watch.disconnect();
    };
  }, []);

  useEffect(() => {
    if (seen) recallPick();
  }, [seen, recallPick]);

  if (chosen === undefined) return <></>;
  const picked = pick === chosen.id;
  const bare = chosen.name.replace(/^The /, '');

  /** Whoever stands nearest the middle is at the front. */
  const read = (): void => {
    const line = queue.current;
    const width = line?.children[1];
    if (line === null || !(width instanceof HTMLElement)) return;
    const index = Math.round(line.scrollLeft / width.offsetWidth);
    const next = Math.min(cast.length - 1, Math.max(0, index));
    if (next === front) return;
    setFront(next);
    setPoked(null);
  };

  const call = (index: number): void => {
    const line = queue.current;
    const one = line?.children[index];
    if (line === null || !(one instanceof HTMLElement)) return;
    line.scrollTo({ left: index * one.offsetWidth, behavior: lessMotion() ? 'auto' : 'smooth' });
  };

  return (
    <section
      id="s-characters"
      className={cx(shared.section, shared.snow, styles.cast)}
      aria-labelledby="characters-title"
    >
      <div className={cx(screen.screen, styles.first)} data-scene="">
        <div className={styles.across}>
          <SectionHead
            id="characters-title"
            title={CHARACTERS.title}
            lede={CHARACTERS.lede}
            className={screen.head}
          />
        </div>

        <div ref={stage} className={cx(styles.stage, seen && styles.stageOn)}>
          <p
            key={chosen.id}
            className={styles.name}
            style={vars({ '--letters': String(bare.length) })}
            aria-hidden="true"
          >
            {bare}
          </p>
          <ol
            ref={queue}
            className={styles.queue}
            onScroll={read}
            aria-label={CHARACTERS.queue}
            tabIndex={0}
            onKeyDown={(event) => {
              const way = event.key.endsWith('Right') ? 1 : event.key.endsWith('Left') ? -1 : 0;
              if (way === 0) return;
              event.preventDefault();
              call(front + way);
            }}
          >
            {cast.map((one, index) => {
              const act = ACTS[one.id];
              const isFront = index === front;
              const isPoked = isFront && poked === one.id;
              return (
                <li key={one.id} className={cx(styles.spot, isFront && styles.front)}>
                  <button
                    type="button"
                    className={cx(styles.body, isPoked && styles.poked)}
                    data-move={act.move}
                    tabIndex={isFront ? 0 : -1}
                    aria-label={isFront ? `${CHARACTERS.poke} ${one.name}` : one.name}
                    onClick={() => {
                      if (isFront) setPoked(isPoked ? null : one.id);
                      else call(index);
                    }}
                  >
                    <span className={styles.pose}>
                      <img
                        src={CAST_CUT(one.id)}
                        alt=""
                        width={768}
                        height={1114}
                        loading="lazy"
                        decoding="async"
                        className={styles.cut}
                      />
                    </span>
                    {isFront ? (
                      <span className={cx(styles.pose, styles.second)}>
                        <img
                          src={CAST_CUT(one.id, act.second)}
                          alt=""
                          width={768}
                          height={1114}
                          decoding="async"
                          className={styles.cut}
                        />
                      </span>
                    ) : null}
                  </button>
                  {isPoked && one.greeting !== null ? (
                    <p className={styles.says}>{one.greeting}</p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
        <div className={cx(styles.across, styles.plate)}>
          <div aria-live="polite">
            <h3 className={styles.who}>{chosen.name}</h3>
            <p className={styles.tagline}>{chosen.tagline}</p>
          </div>
          <div className={styles.steps}>
            <button
              type="button"
              className={styles.step}
              aria-label={CHARACTERS.previous}
              disabled={front === 0}
              onClick={() => {
                call(front - 1);
              }}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className={styles.step}
              aria-label={CHARACTERS.next}
              disabled={front === cast.length - 1}
              onClick={() => {
                call(front + 1);
              }}
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      </div>

      <div className={cx(shared.inner, styles.about)}>
        <div>
          <p className={styles.where}>
            {chosen.flatmate ? CHARACTERS.flatmate : CHARACTERS.inCity}
            {chosen.playable ? `. ${CHARACTERS.playable}.` : '.'}
          </p>
        </div>
        <div className={styles.habits}>
          {chosen.personality === null ? null : <p>{chosen.personality.blurb}</p>}
          {chosen.traits === null ? null : (
            <dl aria-label={CHARACTERS.traits}>
              {CHARACTERS.traitLabels.map((trait) => (
                <div key={trait.id}>
                  <dt>{trait.label}</dt>
                  <dd
                    style={vars({ '--level': String(chosen.traits?.[trait.id] ?? 0) })}
                    aria-label={`${String(Math.round((chosen.traits?.[trait.id] ?? 0) * 10))} of 10`}
                  />
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className={styles.keys}>
          {chosen.playable ? (
            <button
              type="button"
              className={shared.ghostKey}
              data-testid="site-character-move-in"
              aria-pressed={picked}
              onClick={() => {
                moveIn(chosen.id);
              }}
            >
              {picked ? <Check size={18} /> : null}
              {picked ? CHARACTERS.yours : `${CHARACTERS.moveIn} ${chosen.name}`}
            </button>
          ) : null}
          {picked && !signedIn ? <p className={styles.note}>{CHARACTERS.yoursNote}</p> : null}
          <SiteLink href="/collections#characters" className={styles.all}>
            {CHARACTERS.all}
          </SiteLink>
        </div>
      </div>
    </section>
  );
}
