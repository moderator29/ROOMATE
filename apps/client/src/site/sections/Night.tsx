/**
 * Eight in the evening: the house, from across the road, with its lights on.
 * Every window can be tapped. Most answer in a few words; five of them bring
 * you closer, to that very window, and whoever is at it. Each light goes out
 * once it has been looked into, and when enough have, so do the rest. Then
 * there is one left on, and it is not in this street.
 */

import { type CSSProperties, useEffect, useReducer, useRef } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { ACTS } from '../characters/acts.ts';
import { NIGHT, type NightWindow, windowId } from '../copy/night.ts';
import { lessMotion } from '../day/useScene.ts';
import { CAST_CUT } from '../media/landingPictures.ts';
import { EVENING, nightMove, quiet } from '../night/nightRules.ts';
import { useHere } from '../night/useHere.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './night.module.css';
import { WindowClose } from './WindowClose.tsx';

const AT = '/media/landing/night';
/** Time to read the last words before the house goes dark, and to see that it has. */
const READ_MS = 2200;
const DARK_MS = 3000;

const set = (name: string, widths: readonly number[], type: 'avif' | 'webp'): string =>
  widths.map((w) => `${AT}/${name}-${String(w)}.${type} ${String(w)}w`).join(', ');

/** A phone held upright has a picture of its own; a tablet does not need one. */
const UPRIGHT = '(max-aspect-ratio: 1/1) and (max-width: 699px)';

function TwoShapes({
  name,
  tall,
  wide,
  sizes,
  alt,
  className,
}: {
  readonly name: string;
  readonly tall: readonly number[];
  readonly wide: readonly number[];
  readonly sizes: string;
  readonly alt: string;
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <picture className={className}>
      <source
        media={UPRIGHT}
        srcSet={set(`${name}-tall`, tall, 'avif')}
        sizes="100vw"
        type="image/avif"
      />
      <source media={UPRIGHT} srcSet={set(`${name}-tall`, tall, 'webp')} sizes="100vw" />
      <source srcSet={set(`${name}-wide`, wide, 'avif')} sizes={sizes} type="image/avif" />
      <img
        srcSet={set(`${name}-wide`, wide, 'webp')}
        sizes={sizes}
        src={`${AT}/${name}-wide-${String(wide[0])}.webp`}
        alt={alt}
        decoding="async"
      />
    </picture>
  );
}

const spot = ({ floor, along }: NightWindow): CSSProperties =>
  vars({ '--floor': String(floor), '--along': String(along) });

export function Night(): React.JSX.Element {
  const { ref, near, here } = useHere<HTMLDivElement>();
  const [night, move] = useReducer(nightMove, EVENING);
  const keys = useRef(new Map<string, HTMLButtonElement>());
  const { phase } = night;

  const speaking = NIGHT.windows.find((one) => windowId(one) === night.said);
  const looks = night.said === null ? 0 : (night.looks[night.said] ?? 1);
  const caller = speaking?.callers[(looks - 1) % speaking.callers.length];
  const closeUp = night.near === null ? undefined : speaking?.close;

  const goodnight = quiet(night);
  useEffect(() => {
    if (!goodnight && phase !== 'dark') return undefined;
    const timer = window.setTimeout(
      () => {
        move({ kind: goodnight ? 'dark' : 'last' });
      },
      goodnight ? READ_MS : lessMotion() ? 0 : DARK_MS,
    );
    return () => {
      window.clearTimeout(timer);
    };
    /* A tap in the meantime starts the reading time again. */
  }, [goodnight, phase, night.said]);

  const leave = (): void => {
    const from = night.near;
    move({ kind: 'leave' });
    if (from !== null) keys.current.get(from)?.focus({ preventScroll: true });
  };

  return (
    <section
      id="s-night"
      className={cx(shared.section, shared.evening, styles.night)}
      aria-labelledby="night-title"
    >
      <div
        ref={ref}
        className={cx(styles.scene, here && styles.here, phase !== 'up' && styles.asleep)}
        data-scene=""
        data-phase={phase}
        data-testid="site-night"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && night.said !== null) leave();
        }}
      >
        <SectionHead
          id="night-title"
          title={NIGHT.title}
          lede={NIGHT.lede}
          className={cx(styles.head, closeUp !== undefined && styles.aside)}
        />

        <div className={styles.house} inert={phase !== 'up'}>
          {near ? (
            <TwoShapes
              name="house"
              tall={[780, 1170]}
              wide={[1200, 2000]}
              sizes="max(100vw, 178vh)"
              alt=""
              className={styles.photo}
            />
          ) : null}
          <span className={styles.steam} aria-hidden="true" />
          {NIGHT.windows.map((one) => {
            const id = windowId(one);
            const lit = one.lit && !night.out.includes(id);
            return (
              <button
                key={id}
                ref={(node) => {
                  if (node === null) keys.current.delete(id);
                  else keys.current.set(id, node);
                }}
                type="button"
                className={cx(styles.window, one.along > 4 && styles.round)}
                style={spot(one)}
                aria-label={`${one.plate ?? `${NIGHT.floors[one.floor] ?? ''}, ${NIGHT.window} ${String(one.along + 1)}`}, ${lit ? NIGHT.on : NIGHT.off}`}
                onClick={() => {
                  move({ kind: 'tap', id, lit: one.lit, close: one.close !== undefined });
                }}
                data-testid={`site-night-${id}`}
              >
                <span className={styles.pane} data-pane="">
                  <span className={cx(styles.glass, one.lit && !lit && styles.out)}>
                    {id === '4-1' && near ? (
                      <img
                        src={CAST_CUT('boss', false)}
                        alt=""
                        className={styles.passer}
                        decoding="async"
                      />
                    ) : null}
                    {one.close === 'cat' ? <span className={styles.eyes} /> : null}
                    {id === '1-3' ? <span className={styles.lamp} /> : null}
                  </span>
                </span>
              </button>
            );
          })}
          {speaking !== undefined && caller !== undefined && closeUp === undefined ? (
            <p
              key={`${night.said ?? ''}-${String(looks)}`}
              className={cx(
                styles.word,
                speaking.along === 0 && styles.wordRight,
                speaking.along > 2 && styles.wordLeft,
                speaking.floor === 5 && styles.wordUnder,
              )}
              style={spot(speaking)}
              aria-hidden="true"
            >
              {caller.line}
            </p>
          ) : null}
        </div>

        {closeUp !== undefined && speaking !== undefined && caller !== undefined ? (
          <WindowClose
            key={night.near}
            picture={closeUp}
            from={keys.current.get(windowId(speaking))?.querySelector('[data-pane]') ?? null}
            plate={speaking.plate}
            line={caller.line}
            who={caller.who}
            cut={
              caller.who === undefined ? undefined : CAST_CUT(caller.who, ACTS[caller.who].second)
            }
            onLeave={leave}
          />
        ) : null}

        <p className="site-visually-hidden" role="status">
          {caller === undefined ? '' : caller.line}
        </p>

        {phase === 'up' ? null : (
          <div
            className={cx(styles.end, phase === 'last' && styles.shown)}
            inert={phase !== 'last'}
          >
            <TwoShapes
              name="last"
              tall={[780, 1170]}
              wide={[1000, 1800]}
              sizes="100vw"
              alt={NIGHT.end.picture}
              className={styles.last}
            />
            <p className={styles.where}>{NIGHT.end.where}</p>
            <button
              type="button"
              className={styles.again}
              onClick={() => {
                move({ kind: 'again' });
              }}
              data-testid="site-night-again"
            >
              {NIGHT.end.again}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
