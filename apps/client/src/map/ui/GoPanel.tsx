/**
 * "Go here", step by step: the confirmation, the way there, the journey and
 * the arrival (directive §9D). Nothing is charged until the player confirms;
 * nothing is announced until it happened.
 *
 * The ways offered come from `../ways.ts`: the same street walk the panel
 * shows, the one taxi fare, and whatever the Tailway planner returns. The
 * fare is paid through the sim wallet when the player confirms.
 */

import { useMemo, useState } from 'react';
import {
  Bus,
  CarTaxiFront,
  Check,
  ChevronLeft,
  Clock,
  Footprints,
  House,
  MapPin,
  Ship,
  TrainFront,
  TramFront,
} from 'lucide-react';
import { formatCoins, formatCoinsFull, formatNumber, t } from '@roomate/content';
import { formatClock, type CityPoint, type DestinationRecord } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useJarClock } from '../../state/jar.ts';
import { useProfile } from '../../state/profile.ts';
import { cx, vars } from '../../ui/index.ts';
import { mapMinute, minutesLabel } from '../format.ts';
import { journeyView, useTravel, type Arrival } from '../travelStore.ts';
import { waysTo, type WayKind } from '../ways.ts';
import { MapButton, MapIconButton } from './controls.tsx';
import { accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

const MODE_ICON: Readonly<Record<WayKind, React.JSX.Element>> = {
  walk: <Footprints size={18} strokeWidth={2.2} />,
  taxi: <CarTaxiFront size={18} strokeWidth={2.2} />,
  bus: <Bus size={18} strokeWidth={2.2} />,
  metro: <TrainFront size={18} strokeWidth={2.2} />,
  intercity: <TrainFront size={18} strokeWidth={2.2} />,
  glide: <TramFront size={18} strokeWidth={2.2} />,
  ferry: <Ship size={18} strokeWidth={2.2} />,
};

export interface GoPanelProps {
  readonly record: DestinationRecord;
  readonly fromName: string;
  /** Where the player stands, in city metres: the same point the panel measured from. */
  readonly from: CityPoint;
  readonly onBack: () => void;
  readonly onWalkIn: () => void;
}

function ArrivalView({
  arrival,
  onWalkIn,
  onStay,
}: {
  readonly arrival: Arrival;
  readonly onWalkIn: () => void;
  readonly onStay: () => void;
}): React.JSX.Element {
  return (
    <div className={styles.goBody} data-testid="arrival-card">
      <p className={styles.goKicker}>
        <Check size={16} strokeWidth={2.6} aria-hidden="true" />
        {t('nav.arrived')}
      </p>
      <h2 className={styles.panelName}>
        {arrival.inside
          ? t('travel.arrived', { place: arrival.name })
          : t('travel.arrived.door', { place: arrival.name })}
      </h2>
      <ul
        className={styles.receipt}
        data-arrival-place={arrival.place}
        data-arrival-at={`${arrival.at.x.toFixed(3)},${arrival.at.z.toFixed(3)},${arrival.at.facing.toFixed(3)}`}
      >
        <li>
          <span>{t('nav.took')}</span>
          <span>{minutesLabel(arrival.minutes)}</span>
        </li>
        <li data-testid="arrival-fare">
          <span>{t('nav.paid')}</span>
          <span>{arrival.coins === 0 ? t('travel.free') : formatCoins(arrival.coins)}</span>
        </li>
        <li data-testid="arrival-clock">
          <span>{t('nav.now')}</span>
          <span>
            {t('nav.day', {
              day: formatNumber(arrival.day),
              time: formatClock({ day: arrival.day, minuteOfDay: arrival.minuteOfDay }),
            })}
          </span>
        </li>
      </ul>
      {arrival.discovery === null ? null : (
        <p
          className={styles.earned}
          data-testid="arrival-discovery"
          data-discovery-minor={String(arrival.discovery.amountMinor)}
          data-discovery-txn={String(arrival.discovery.txnId)}
        >
          {t('discovery.paid', { coins: formatCoinsFull(arrival.discovery.amountMinor) })}
        </p>
      )}
      <div className={styles.goActions}>
        <MapButton
          onClick={onWalkIn}
          icon={<House size={18} strokeWidth={2.4} />}
          testId="arrival-walkin"
        >
          {t('travel.arrived.walkin')}
        </MapButton>
        <MapButton tone="secondary" onClick={onStay} testId="arrival-stay">
          {t('travel.arrived.stay')}
        </MapButton>
      </div>
    </div>
  );
}

export function GoPanel({
  record,
  fromName,
  from,
  onBack,
  onWalkIn,
}: GoPanelProps): React.JSX.Element {
  const journey = useTravel((s) => s.journey);
  const arrival = useTravel((s) => s.arrival);
  const refusal = useTravel((s) => s.refusal);
  const departOn = useTravel((s) => s.departOn);
  const acknowledge = useTravel((s) => s.acknowledge);
  const clock = useGameStore((s) => s.clock);
  const balanceMinor = useProfile((s) => s.coinsMinor);
  const at = useJarClock();
  const minuteOfDay = mapMinute(clock);
  const ways = useMemo(
    () => waysTo(record, from, clock.day * 1440 + minuteOfDay, minuteOfDay, balanceMinor),
    [record, from, clock.day, minuteOfDay, balanceMinor],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const chosen =
    ways.find((way) => way.id === picked && way.available) ??
    ways.find((way) => way.recommended) ??
    null;

  if (arrival !== null) {
    return (
      <div className={styles.panel} style={vars({ '--accent': accentOf(record.filter) })}>
        <ArrivalView arrival={arrival} onWalkIn={onWalkIn} onStay={acknowledge} />
      </div>
    );
  }

  if (journey !== null && journey.phase === 'travelling') {
    const view = journeyView(journey);
    return (
      <div className={styles.panel} style={vars({ '--accent': accentOf(record.filter) })}>
        <div className={styles.goBody} data-testid="journey-card">
          <p className={styles.goKicker}>{t('nav.on.way')}</p>
          <h2 className={styles.panelName}>{record.name}</h2>
          <p className={styles.panelWhere}>{t('nav.from', { place: fromName })}</p>
          <div
            className={styles.progress}
            role="progressbar"
            aria-valuenow={Math.round(view.progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span className={styles.progressFill} style={vars({ '--p': String(view.progress) })} />
          </div>
          <p className={styles.panelLine} data-testid="journey-left">
            <Clock size={16} strokeWidth={2.4} aria-hidden="true" />{' '}
            {t('travel.left', { minutes: formatNumber(Math.max(1, Math.ceil(view.left))) })}
          </p>
          <p className={styles.note}>{t('travel.nocancel')}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={styles.panel}
      style={vars({ '--accent': accentOf(record.filter) })}
      data-testid="go-panel"
    >
      <div className={styles.panelBar}>
        <MapIconButton
          icon={<ChevronLeft size={18} strokeWidth={2.4} />}
          label={t('nav.back.place')}
          onClick={onBack}
          testId="go-back"
        />
        <span className={styles.panelBarTitle}>{t('nav.confirm')}</span>
      </div>
      <div className={styles.panelScroll}>
        <div className={styles.legs} aria-label={t('nav.trip')}>
          <span className={styles.legDot} aria-hidden="true" />
          <span className={styles.legText}>{fromName}</span>
          <span className={styles.legLine} aria-hidden="true" />
          <span className={styles.legPin} aria-hidden="true">
            <MapPin size={14} strokeWidth={2.6} />
          </span>
          <span className={styles.legText}>{record.name}</span>
        </div>
        {ways.length === 0 ? (
          <p className={styles.empty} data-testid="travel-none">
            {t('travel.none')}
          </p>
        ) : (
          <ul className={styles.options} role="radiogroup" aria-label={t('nav.how')}>
            {ways.map((way) => {
              const on = chosen?.id === way.id;
              return (
                <li key={way.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!way.available}
                    className={cx(styles.option, on && styles.optionOn)}
                    onClick={() => {
                      setPicked(way.id);
                    }}
                    data-testid={`travel-${way.id}`}
                    data-fare-minor={String(way.fareMinor)}
                    data-minutes={way.minutes.toFixed(3)}
                  >
                    <span className={styles.optionIcon} aria-hidden="true">
                      {MODE_ICON[way.kind]}
                    </span>
                    <span className={styles.optionText}>
                      <span className={styles.optionName}>
                        {way.label}
                        {way.recommended ? (
                          <span className={styles.optionBest}>{t('nav.way.best')}</span>
                        ) : null}
                      </span>
                      <span className={styles.optionFacts}>
                        {way.available || way.reason === null
                          ? [minutesLabel(way.minutes), way.detail]
                              .filter((part) => part !== '')
                              .join(' · ')
                          : way.reason}
                      </span>
                    </span>
                    {way.available || way.fareMinor > 0 ? (
                      <span
                        className={cx(styles.optionFare, !way.available && styles.optionShort)}
                        data-testid={`fare-${way.id}`}
                      >
                        {way.fareMinor === 0 ? t('travel.free') : formatCoins(way.fareMinor)}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {refusal === null ? null : (
          <p className={styles.refusal} role="status" data-testid="travel-refusal">
            {refusal}
          </p>
        )}
        <p className={styles.note}>{t('travel.cancel.note')}</p>
      </div>
      <div className={styles.panelActions}>
        <MapButton
          disabled={chosen === null}
          onClick={() => {
            if (chosen === null) return;
            departOn(
              {
                to: record.place,
                modeId: chosen.kind,
                coins: chosen.fareMinor,
                minutes: chosen.minutes,
                distanceM: chosen.metres,
              },
              t('nav.paid.note', { way: chosen.label, place: record.name }),
              at,
            );
          }}
          testId="go-confirm"
        >
          {t('nav.confirm.go')}
        </MapButton>
      </div>
    </div>
  );
}
