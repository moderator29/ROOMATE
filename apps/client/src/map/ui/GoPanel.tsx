/**
 * Getting there: the ways with their time and fare, the trip while it runs,
 * and the arrival. Nothing is charged until the player confirms, and nothing
 * is announced until it happened.
 *
 * The ways come from `../ways.ts`: the street walk the place card shows, the
 * one taxi fare, and whatever the timetable planner returns.
 */

import { formatCoinsFull, formatNumber, t } from '@roomate/content';
import { formatClock, type DestinationRecord } from '@roomate/sim';
import { Button, Coin, List, Price, Progress, Row } from '../../kit/index.ts';
import { minutesLabel } from '../format.ts';
import { journeyView, useTravel, type Arrival } from '../travelStore.ts';
import type { Way } from '../ways.ts';
import { House } from './icons.ts';
import { markOf } from './marks.tsx';
import styles from './CityMap.module.css';

function detailOf(way: Way): string {
  if (!way.available && way.reason !== null) return way.reason;
  return [minutesLabel(way.minutes), way.detail].filter((part) => part !== '').join(' · ');
}

/** Nothing to pay and nothing to press: it is there to say why, so it is a line to read, not a faded key. */
const notRunning = (way: Way): boolean => !way.available && way.fareMinor === 0;

export function WaysList({
  ways,
  chosen,
  onChoose,
}: {
  readonly ways: readonly Way[];
  readonly chosen: Way | null;
  readonly onChoose: (id: string) => void;
}): React.JSX.Element {
  const refusal = useTravel((s) => s.refusal);
  return (
    <div className={styles.card} data-testid="go-panel">
      {ways.length === 0 ? (
        <p className={styles.quiet} data-testid="travel-none">
          {t('travel.none')}
        </p>
      ) : (
        <List>
          {ways.map((way) => (
            <Row
              key={way.id}
              title={way.recommended ? `${way.label} · ${t('nav.way.best')}` : way.label}
              detail={detailOf(way)}
              icon={markOf(way.kind)}
              trailing={
                way.available || way.fareMinor > 0 ? (
                  <span
                    data-testid={`fare-${way.id}`}
                    data-fare-minor={String(way.fareMinor)}
                    data-minutes={way.minutes.toFixed(3)}
                  >
                    <Price
                      amountMinor={way.fareMinor}
                      size="s"
                      tone={way.available ? 'plain' : 'short'}
                    />
                  </span>
                ) : undefined
              }
              disabled={!way.available}
              selected={chosen?.id === way.id}
              onClick={
                notRunning(way)
                  ? undefined
                  : () => {
                      onChoose(way.id);
                    }
              }
              testId={`travel-${way.id}`}
            />
          ))}
        </List>
      )}
      {refusal === null ? null : (
        <p className={styles.refusal} role="status" data-testid="travel-refusal">
          {refusal}
        </p>
      )}
      <p className={styles.quiet}>{t('travel.cancel.note')}</p>
    </div>
  );
}

export function TripCard({ record }: { readonly record: DestinationRecord }): React.JSX.Element {
  const journey = useTravel((s) => s.journey);
  if (journey === null) return <></>;
  const view = journeyView(journey);
  return (
    <div className={styles.trip} data-testid="journey-card">
      <h2 className={styles.title}>{t('travel.going', { place: record.name })}</h2>
      <span data-testid="journey-left">
        <Progress
          label={t('nav.on.way')}
          value={view.progress}
          detail={t('travel.left', { minutes: formatNumber(Math.max(1, Math.ceil(view.left))) })}
        />
      </span>
      <p className={styles.quiet}>{t('travel.nocancel')}</p>
    </div>
  );
}

export function ArrivalCard({
  arrival,
  onWalkIn,
  onStay,
}: {
  readonly arrival: Arrival;
  readonly onWalkIn: () => void;
  readonly onStay: () => void;
}): React.JSX.Element {
  const time = formatClock({ day: arrival.day, minuteOfDay: arrival.minuteOfDay });
  return (
    <div className={styles.trip} data-testid="arrival-card">
      <h2 className={styles.title}>
        {arrival.inside
          ? t('travel.arrived', { place: arrival.name })
          : t('travel.arrived.door', { place: arrival.name })}
      </h2>
      <dl
        className={styles.facts}
        data-arrival-place={arrival.place}
        data-arrival-at={`${arrival.at.x.toFixed(3)},${arrival.at.z.toFixed(3)},${arrival.at.facing.toFixed(3)}`}
      >
        <div>
          <dt>{t('nav.took')}</dt>
          <dd>{minutesLabel(arrival.minutes)}</dd>
        </div>
        <div data-testid="arrival-fare">
          <dt>{t('nav.paid')}</dt>
          <dd>
            <Price amountMinor={arrival.coins} />
          </dd>
        </div>
        <div data-testid="arrival-clock">
          <dt>{t('nav.now')}</dt>
          <dd>{t('nav.day', { day: formatNumber(arrival.day), time })}</dd>
        </div>
      </dl>
      {arrival.discovery === null ? null : (
        <p
          className={styles.pays}
          data-testid="arrival-discovery"
          data-discovery-minor={String(arrival.discovery.amountMinor)}
          data-discovery-txn={String(arrival.discovery.txnId)}
        >
          <Coin />
          {t('discovery.paid', { coins: formatCoinsFull(arrival.discovery.amountMinor) })}
        </p>
      )}
      <div className={styles.tripKeys}>
        <Button
          variant="primary"
          size="l"
          block
          icon={House}
          onClick={onWalkIn}
          testId="arrival-walkin"
        >
          {t(arrival.inside ? 'travel.arrived.walkin' : 'travel.arrived.walkup')}
        </Button>
        <Button variant="quiet" block onClick={onStay} testId="arrival-stay">
          {t('travel.arrived.stay')}
        </Button>
      </div>
    </div>
  );
}
