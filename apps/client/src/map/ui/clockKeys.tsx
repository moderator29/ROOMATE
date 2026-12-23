/**
 * The two parts of the map that turn on the minute: the clock key, and the
 * key that sets off and stamps the fare. They listen to the clock themselves,
 * so the rest of the map is left alone while the day goes by.
 */

import { PHASE_LABEL, WINTER, t } from '@roomate/content';
import { clockPhase, formatClock, type DestinationRecord } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { skyIcon } from '../../hud/skyIcon.ts';
import { Button, Icon } from '../../kit/index.ts';
import { useJarClock } from '../../state/jar.ts';
import type { weatherToday } from '../../world/weatherNow.ts';
import { mapMinute } from '../format.ts';
import { startJourney } from '../startJourney.ts';
import type { Way } from '../ways.ts';
import styles from './CityMap.module.css';

export function SkyKey({
  weather,
  snowing,
}: {
  readonly weather: ReturnType<typeof weatherToday>;
  readonly snowing: boolean;
}): React.JSX.Element {
  const clock = useGameStore((s) => s.clock);
  const now = { day: clock.day, minuteOfDay: mapMinute(clock) };
  const phase = clockPhase(now);
  const time = formatClock(now);
  return (
    <span
      className={styles.sky}
      role="img"
      aria-label={t('nav.sky', {
        time,
        sky: t('hud.clock.sky', {
          phase: PHASE_LABEL[phase],
          weather: snowing ? WINTER.skyName : weather.name,
        }),
      })}
      data-testid="map-sky"
    >
      <Icon icon={skyIcon(phase, weather.id, snowing)} size="m" />
      <span aria-hidden="true">{time}</span>
    </span>
  );
}

export function SetOffKey({
  record,
  way,
}: {
  readonly record: DestinationRecord;
  readonly way: Way | null;
}): React.JSX.Element {
  const jarClock = useJarClock();
  return (
    <Button
      variant="primary"
      size="l"
      block
      disabled={way === null}
      onClick={() => {
        if (way !== null) startJourney(record, way, jarClock);
      }}
      testId="go-confirm"
    >
      {t('nav.confirm.go')}
    </Button>
  );
}
