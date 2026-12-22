/**
 * Half past eight: the Landlord's file, open under his nose. A page for each
 * raccoon; pull one away with a thumb and the next is there. He reads, looks
 * up, and brings the stamp down on it. The last page is empty, and he
 * neither stamps it nor pretends he has not been waiting.
 *
 * A playable raccoon is picked here: the pick waits on this device and
 * sign-up carries it onto the account (`auth/pendingRaccoon.ts`).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { Check, ChevronLeft, ChevronRight } from '../../ui/icons/site.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { ACTS } from '../characters/acts.ts';
import { profiles } from '../characters/profiles.ts';
import { FILE } from '../copy/file.ts';
import { CAST_CUT } from '../media/landingPictures.ts';
import { SiteLink } from '../SiteLink.tsx';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './landlordFile.module.css';

const POSES = ['reads', 'looks', 'stamps', 'kind'] as const;
type Pose = (typeof POSES)[number];
const LAST = FILE.pages.length;
/** A page pulled further than this, in pixels, goes. */
const PULLED = 64;
/** He reads for a moment, stamps, and looks at you to see how you took it. */
const STAMPS_MS = 620;
const LOOKS_MS = 1300;

export function LandlordFile(): React.JSX.Element {
  const people = useMemo(() => new Map(profiles().map((one) => [one.id, one])), []);
  const [at, setAt] = useState(0);
  /** Which way the last page went, so the new one comes from under it. */
  const [way, setWay] = useState<1 | -1>(1);
  const [poked, setPoked] = useState(false);
  const [mood, setMood] = useState<Pose>('reads');
  const [scene, seen] = useInView<HTMLDivElement>('0px 0px -30% 0px');
  const paper = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const pick = useSiteAccount((s) => s.pick);
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const moveIn = useSiteAccount((s) => s.moveIn);
  const openCard = useSiteAccount((s) => s.openCard);
  const recallPick = useSiteAccount((s) => s.recallPick);

  const blank = at === LAST;
  const page = FILE.pages[at];
  const who = page === undefined ? undefined : people.get(page.id);
  const picked = who !== undefined && pick === who.id;

  useEffect(() => {
    if (seen) recallPick();
  }, [seen, recallPick]);

  useEffect(() => {
    if (!seen) return undefined;
    setMood('reads');
    const timers = blank
      ? [window.setTimeout(setMood, STAMPS_MS, 'kind')]
      : [
          window.setTimeout(setMood, STAMPS_MS, 'stamps'),
          window.setTimeout(setMood, LOOKS_MS, 'looks'),
        ];
    return () => {
      timers.forEach((timer) => {
        window.clearTimeout(timer);
      });
    };
  }, [at, blank, seen]);

  const turn = (by: 1 | -1): void => {
    const next = at + by;
    if (next < 0 || next > LAST) return;
    setWay(by);
    setPoked(false);
    setAt(next);
  };
  const drag = (by: number): void => {
    paper.current?.style.setProperty('--pull', `${String(by)}px`);
  };
  const letGo = (x: number): void => {
    if (from.current === null) return;
    const by = x - from.current;
    from.current = null;
    paper.current?.removeAttribute('data-held');
    drag(0);
    if (Math.abs(by) > PULLED) turn(by < 0 ? 1 : -1);
  };

  return (
    <section
      id="s-characters"
      className={cx(shared.section, shared.snow, styles.file)}
      aria-labelledby="file-title"
    >
      <div ref={scene} className={cx(styles.scene, seen && styles.on)} data-scene="">
        <span className={styles.sun} aria-hidden="true" />
        <SectionHead id="file-title" title={FILE.title} lede={FILE.lede} className={styles.head} />
        <div className={styles.landlord} aria-hidden="true">
          {POSES.map((pose) => (
            <picture key={pose} className={cx(pose === mood && styles.now)}>
              <source srcSet={`/media/landing/file/${pose}.avif`} type="image/avif" />
              <img
                src={`/media/landing/file/${pose}.webp`}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </picture>
          ))}
        </div>

        <div
          className={cx(
            styles.folder,
            blank ? null : at % 2 === 0 ? styles.thudOne : styles.thudTwo,
          )}
        >
          <span className={styles.under} aria-hidden="true" />
          <div
            key={at}
            ref={paper}
            role="group"
            aria-label={FILE.label}
            tabIndex={0}
            className={cx(styles.page, way === 1 ? styles.fromUnder : styles.fromLeft)}
            style={vars({ '--lie': `${String(((at * 7) % 5) * 0.5 - 1.1)}deg` })}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') turn(1);
              else if (event.key === 'ArrowLeft') turn(-1);
              else return;
              event.preventDefault();
            }}
            onPointerDown={(event) => {
              if (event.target instanceof Element && event.target.closest('button, a') !== null)
                return;
              from.current = event.clientX;
              event.currentTarget.setPointerCapture(event.pointerId);
              event.currentTarget.dataset['held'] = '';
            }}
            onPointerMove={(event) => {
              if (from.current !== null) drag(event.clientX - from.current);
            }}
            onPointerUp={(event) => {
              letGo(event.clientX);
            }}
            onPointerCancel={() => {
              letGo(from.current ?? 0);
            }}
            data-testid="site-file-page"
          >
            <div className={styles.top}>
              <button
                type="button"
                className={cx(styles.photo, blank && styles.empty)}
                disabled={blank}
                aria-label={who === undefined ? FILE.blank.name : `${FILE.poke} ${who.name}`}
                aria-pressed={poked}
                onClick={() => {
                  setPoked(!poked);
                }}
              >
                {who === undefined ? null : (
                  <img
                    src={CAST_CUT(who.id, poked ? ACTS[who.id].second : false)}
                    alt=""
                    decoding="async"
                    draggable={false}
                  />
                )}
              </button>
              <div aria-live="polite">
                <p className={styles.where}>
                  {page === undefined ? FILE.blank.under : FILE.under[page.under]}
                </p>
                <h3 className={styles.name}>{who?.name ?? FILE.blank.name}</h3>
              </div>
            </div>
            {page === undefined ? (
              <div className={styles.lines}>
                {FILE.blank.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            ) : (
              <dl className={styles.lines}>
                {(['rent', 'seen', 'note'] as const).map((row) => (
                  <div key={row}>
                    <dt>{FILE.rows[row]}</dt>
                    <dd>{page[row]}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className={styles.keys}>
              {blank && !signedIn ? (
                <button
                  type="button"
                  className={styles.key}
                  onClick={() => {
                    openCard('signup');
                  }}
                  data-testid="site-file-name"
                >
                  {FILE.blank.key}
                </button>
              ) : null}
              {who?.playable === true ? (
                <button
                  type="button"
                  className={styles.key}
                  aria-pressed={picked}
                  onClick={() => {
                    moveIn(who.id);
                  }}
                  data-testid="site-character-move-in"
                >
                  {picked ? <Check size={18} /> : null}
                  {picked ? FILE.yours : `${FILE.moveIn} ${who.name}`}
                </button>
              ) : null}
              {who?.playable === false ? <p className={styles.taken}>{FILE.taken}</p> : null}
              {blank || (picked && !signedIn) ? (
                <SiteLink href="/collections#characters" className={styles.all}>
                  {FILE.all}
                </SiteLink>
              ) : null}
            </div>
            {page === undefined ? null : (
              <span className={styles.stamp} data-stamp="" aria-hidden="true">
                {page.stamp}
              </span>
            )}
          </div>
        </div>

        <div className={styles.steps}>
          <button
            type="button"
            className={styles.step}
            aria-label={FILE.previous}
            disabled={at === 0}
            onClick={() => {
              turn(-1);
            }}
          >
            <ChevronLeft size={22} />
          </button>
          <span className={styles.count} aria-hidden="true">
            {at + 1} / {LAST + 1}
          </span>
          <button
            type="button"
            className={styles.step}
            aria-label={FILE.next}
            disabled={blank}
            onClick={() => {
              turn(1);
            }}
            data-testid="site-file-next"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </div>
    </section>
  );
}
