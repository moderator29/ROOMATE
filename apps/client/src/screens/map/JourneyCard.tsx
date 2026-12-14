/**
 * The journey, while it is happening and once it is done.
 *
 * Two states, and they must not read alike. On the way: where you are going,
 * how long is left, and that there is no getting out halfway — which is the
 * truth, so the screen offers no button that pretends otherwise. Arrived:
 * where you are, what the fare was, how many minutes it took and what time
 * it is now.
 */

import {
  CalendarDays,
  Clock,
  Coins,
  House,
  MapPinned,
  MoveRight,
  Sparkles,
} from '../../ui/icons/index.ts';
import { formatCoins, formatCoinsFull, formatNumber, t } from '@roomate/content';
import { formatClock, type Journey } from '@roomate/sim';
import { Button, Meter, Panel } from '../../ui/index.ts';
import { journeyView, type Arrival } from '../../map/travelStore.ts';
import { minutesLabel } from './TravelSheet.tsx';
import styles from './map.module.css';

export interface JourneyCardProps {
  readonly journey: Journey;
  readonly placeName: string;
  /** The place left behind, named, so the card has two ends. */
  readonly fromName: string;
}

/** On the way. No cancel: a journey in flight cannot be undone. */
export function JourneyCard({ journey, placeName, fromName }: JourneyCardProps): React.JSX.Element {
  const view = journeyView(journey);
  const riding = journey.plan.modeId === 'walk' ? t('travel.walking') : t('travel.riding');
  return (
    <Panel title={t('travel.going', { place: placeName })} testId="journey-card">
      {/* Where you left, where you are headed. A progress bar on its own
          reads as a wait; two named ends read as a journey. */}
      {fromName === '' ? null : (
        <p className={styles.journeyEnds} data-testid="journey-ends">
          <span>{fromName}</span>
          <MoveRight size={16} strokeWidth={2.6} aria-hidden="true" />
          <span className={styles.journeyTo}>{placeName}</span>
        </p>
      )}
      <Meter
        label={riding}
        value={view.progress}
        tone="gold"
        icon={<MapPinned size={16} strokeWidth={2.6} />}
        testId="journey-progress"
      />
      <p className={styles.journeyLeft} data-testid="journey-left">
        {t('travel.left', { minutes: minutesLabel(view.left) })}
      </p>
      <p className={styles.note}>{t('travel.nocancel')}</p>
    </Panel>
  );
}

export interface ArrivalCardProps {
  readonly arrival: Arrival;
  readonly onWalkIn: () => void;
  readonly onStay: () => void;
}

/** Arrived: a real arrival in the world, with the bill for it. */
export function ArrivalCard({ arrival, onWalkIn, onStay }: ArrivalCardProps): React.JSX.Element {
  const heading = arrival.inside
    ? t('travel.arrived', { place: arrival.name })
    : t('travel.arrived.door', { place: arrival.name });
  return (
    <Panel title={heading} testId="arrival-card">
      {/* The arrival, as data: which place the scene is now drawing and where
          in it the raccoon is standing. Nothing is drawn from it — it is how
          a test can prove a journey really moved the player. */}
      <ul
        className={styles.receipt}
        data-arrival-place={arrival.place}
        data-arrival-at={`${arrival.at.x.toFixed(3)},${arrival.at.z.toFixed(3)},${arrival.at.facing.toFixed(3)}`}
      >
        <li className={styles.receiptRow}>
          <span className={styles.receiptIcon} aria-hidden="true">
            <Clock size={16} strokeWidth={2.6} />
          </span>
          <span>{t('travel.arrived.took', { minutes: minutesLabel(arrival.minutes) })}</span>
        </li>
        <li className={styles.receiptRow} data-testid="arrival-fare">
          <span className={styles.receiptIcon} aria-hidden="true">
            <Coins size={16} strokeWidth={2.6} />
          </span>
          <span>
            {arrival.coins === 0
              ? t('travel.arrived.free')
              : t('travel.fare', { coins: formatCoins(arrival.coins) })}
          </span>
        </li>
        <li className={styles.receiptRow} data-testid="arrival-clock">
          <span className={styles.receiptIcon} aria-hidden="true">
            <CalendarDays size={16} strokeWidth={2.6} />
          </span>
          <span>
            {t('travel.arrived.time', {
              day: formatNumber(arrival.day),
              time: formatClock({ day: arrival.day, minuteOfDay: arrival.minuteOfDay }),
            })}
          </span>
        </li>
      </ul>
      {/*
        The first-visit reward. `arrival.discovery` is set only when the Jar
        really credited the purse and wrote the line, and it carries the
        exact amount that moved — the founder's rule, in the one place a
        player could be told otherwise.
      */}
      {arrival.discovery === null ? null : (
        <p
          className={styles.discovery}
          data-testid="arrival-discovery"
          data-discovery-minor={String(arrival.discovery.amountMinor)}
          data-discovery-txn={String(arrival.discovery.txnId)}
        >
          <span className={styles.discoveryIcon} aria-hidden="true">
            <Sparkles size={16} strokeWidth={2.6} />
          </span>
          <span>
            {t('discovery.paid', { coins: formatCoinsFull(arrival.discovery.amountMinor) })}
          </span>
        </p>
      )}
      <div className={styles.arrivalActions}>
        <Button
          icon={<House size={18} strokeWidth={2.6} />}
          onClick={onWalkIn}
          testId="arrival-walkin"
        >
          {t('travel.arrived.walkin')}
        </Button>
        <Button variant="ghost" onClick={onStay} testId="arrival-stay">
          {t('travel.arrived.stay')}
        </Button>
      </div>
    </Panel>
  );
}
