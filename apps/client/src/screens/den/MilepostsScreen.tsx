/**
 * Mileposts: how far this raccoon has come.
 *
 * `road()` in the sim does the ordering — passed ones first, newest first
 * among them, then whichever is closest to being passed — so this screen
 * sorts nothing. Each unfinished stop carries its own small bar, which is
 * the difference between a list of things you have not done and a road.
 */

import { Check, Flag, MapPin } from '../../ui/icons/index.ts';
import { MILEPOSTS, formatNumber, t } from '@roomate/content';
import { road, type RoadStop } from '@roomate/sim';
import { EmptyState, Meter, Panel, Screen, cx, vars } from '../../ui/index.ts';
import { useJar } from '../../state/jar.ts';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { SubHeader } from '../SubHeader.tsx';
import { counted, milepostCounters } from './counters.ts';
import styles from './MilepostsScreen.module.css';

function Stop({
  stop,
  index,
}: {
  readonly stop: RoadStop;
  readonly index: number;
}): React.JSX.Element {
  return (
    <li
      className={cx(styles.stop, stop.done && styles.passed)}
      style={vars({ '--i': String(index) })}
      data-testid={`milepost-${stop.milestone.id}`}
    >
      <span className={styles.mark} aria-hidden="true">
        {stop.done ? <Check size={18} strokeWidth={3} /> : <MapPin size={18} strokeWidth={2.6} />}
      </span>
      <span className={styles.text}>
        <span className={styles.label}>{stop.milestone.label}</span>
        {stop.done ? (
          <span className={styles.count}>{t('mileposts.passed')}</span>
        ) : (
          <>
            <span className={styles.count}>
              {t('mileposts.progress', {
                have: formatNumber(Math.min(stop.have, stop.milestone.at)),
                at: formatNumber(stop.milestone.at),
              })}
            </span>
            <span className={styles.bar}>
              <Meter label={stop.milestone.label} value={stop.fraction} tone="gold" slim />
            </span>
          </>
        )}
      </span>
    </li>
  );
}

export function MilepostsScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const profile = useProfile();
  const jar = useJar();
  const stops = road(counted(MILEPOSTS), milepostCounters(profile, jar));
  const done = stops.filter((stop) => stop.done);
  const ahead = stops.filter((stop) => !stop.done);

  return (
    <Screen
      wide
      testId="mileposts-screen"
      header={
        <SubHeader
          title={t('mileposts.title')}
          onBack={() => {
            back();
          }}
        />
      }
    >
      <p className={styles.note}>
        {t('mileposts.note')}
        <span className={styles.walked}>
          {t('mileposts.walked', {
            done: formatNumber(done.length),
            total: formatNumber(stops.length),
          })}
        </span>
      </p>

      <div className={styles.columns}>
        <Panel title={t('mileposts.done.heading')} testId="mileposts-done">
          {done.length === 0 ? (
            <EmptyState
              icon={<Flag size={28} strokeWidth={2.4} />}
              title={t('mileposts.empty.title')}
              line={t('mileposts.empty.line')}
            />
          ) : (
            <ul className={styles.list}>
              {done.map((stop, index) => (
                <Stop key={stop.milestone.id} stop={stop} index={index} />
              ))}
            </ul>
          )}
        </Panel>

        {ahead.length === 0 ? null : (
          <Panel title={t('mileposts.ahead.heading')} testId="mileposts-ahead">
            <ul className={styles.list}>
              {ahead.map((stop, index) => (
                <Stop key={stop.milestone.id} stop={stop} index={index} />
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </Screen>
  );
}
