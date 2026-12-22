/**
 * Eleven in the morning: the shopping comes home. He walks it back by
 * himself; a thumb held on the key hurries him, which is faster until it is
 * not. The race is drawn on a canvas (`race/`), with a still of the same
 * street under it for as long as that takes, and if it never comes.
 */

import { cx } from '../../ui/cx.ts';
import { BRAND } from '../copy/landing.ts';
import { SHOP_RUN } from '../copy/story.ts';
import { clock } from '../race/raceRules.ts';
import { useRace } from '../race/useRace.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './race.module.css';

export function Race(): React.JSX.Element {
  const { canvas, his, hers, near, drawn, now, hurry, again } = useRace();
  const home = now.phase === 'home';
  const time = clock(now.time);
  const ended =
    now.spills > 0
      ? SHOP_RUN.hurried(time)
      : now.hurried
        ? SHOP_RUN.nearly(time)
        : SHOP_RUN.walked(time);
  const letGo = (): void => {
    hurry(false);
  };
  return (
    <section
      id="s-race"
      className={cx(shared.section, shared.noon, styles.race)}
      aria-labelledby="race-title"
    >
      <div className={styles.scene} data-scene="">
        <div className={styles.words}>
          <SectionHead
            key={home ? 'end' : 'start'}
            id="race-title"
            title={home ? BRAND.motto : SHOP_RUN.title}
            className={cx(styles.head, home && styles.motto)}
          />
          <div className={styles.told} role="status">
            {home ? (
              <p key="end">
                <span className="site-visually-hidden">{BRAND.motto}</span> {ended}
                {now.spills > 0 ? <strong>{BRAND.mottoTwist}</strong> : null}
              </p>
            ) : (
              <p key="lede">{SHOP_RUN.lede}</p>
            )}
          </div>
          <dl className={styles.clocks} aria-hidden="true">
            <div>
              <dt>{SHOP_RUN.him}</dt>
              <dd>
                <span ref={his} data-testid="site-race-his">
                  0:00
                </span>
              </dd>
            </div>
            <div>
              <dt>{SHOP_RUN.her}</dt>
              <dd>
                <span ref={hers}>0:00</span>
              </dd>
            </div>
          </dl>
        </div>
        <div className={cx(styles.street, near && styles.near)}>
          <canvas
            ref={canvas}
            className={cx(styles.canvas, drawn && styles.drawn)}
            role="img"
            aria-label={SHOP_RUN.scene}
            data-phase={now.phase}
            data-testid="site-race"
          />
          {home ? (
            <button
              key="again"
              type="button"
              className={styles.key}
              onClick={again}
              data-testid="site-race-again"
            >
              {SHOP_RUN.again}
            </button>
          ) : (
            <button
              key="hold"
              type="button"
              className={cx(styles.key, now.phase === 'run' && styles.down)}
              onPointerDown={(event) => {
                if (event.button === 0) hurry(true);
              }}
              onPointerUp={letGo}
              onPointerLeave={letGo}
              onPointerCancel={letGo}
              onContextMenu={(event) => {
                event.preventDefault();
              }}
              onKeyDown={(event) => {
                if (event.key !== ' ' && event.key !== 'Enter') return;
                event.preventDefault();
                hurry(true);
              }}
              onKeyUp={letGo}
              onBlur={letGo}
              data-testid="site-race-hurry"
            >
              {SHOP_RUN.hold}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
