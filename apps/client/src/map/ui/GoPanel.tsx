/**
 * "Go here", step by step: the confirmation, the way there, the journey and
 * the arrival (directive §9D). Nothing is charged until the player confirms;
 * nothing is announced until it happened.
 *
 * The ways offered are the travel store's choices for this journey, priced
 * against the purse. Lane 15's item 3 replaces their source with the real
 * network (`planJourneys`) and pays through the sim wallet.
 */

import { useState } from 'react';
import {
  CarTaxiFront,
  Check,
  ChevronLeft,
  Clock,
  Footprints,
  House,
  MapPin,
} from '../../ui/icons/index.ts';
import { formatCoins, formatCoinsFull, formatNumber, t } from '@roomate/content';
import { formatClock, type DestinationRecord } from '@roomate/sim';
import { cx, vars } from '../../ui/index.ts';
import { minutesLabel } from '../format.ts';
import { journeyView, useChoices, useTravel, type Arrival } from '../travelStore.ts';
import { MapButton, MapIconButton } from './controls.tsx';
import { accentOf } from './marks.tsx';
import styles from './CityMap.module.css';

const MODE_ICON: Readonly<Record<string, React.JSX.Element>> = {
  walk: <Footprints size={18} strokeWidth={2.2} />,
  cab: <CarTaxiFront size={18} strokeWidth={2.2} />,
};

export interface GoPanelProps {
  readonly record: DestinationRecord;
  readonly fromName: string;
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

export function GoPanel({ record, fromName, onBack, onWalkIn }: GoPanelProps): React.JSX.Element {
  const journey = useTravel((s) => s.journey);
  const arrival = useTravel((s) => s.arrival);
  const refusal = useTravel((s) => s.refusal);
  const depart = useTravel((s) => s.depart);
  const acknowledge = useTravel((s) => s.acknowledge);
  const choices = useChoices().filter((choice) => choice.offered);
  const firstAffordable = choices.find((choice) => choice.affordable)?.option.mode.id ?? null;
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = picked ?? firstAffordable;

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
        {choices.length === 0 ? (
          <p className={styles.empty} data-testid="travel-none">
            {t('travel.none')}
          </p>
        ) : (
          <ul className={styles.options} role="radiogroup" aria-label={t('nav.how')}>
            {choices.map((choice) => {
              const mode = choice.option.mode;
              const on = chosen === mode.id;
              return (
                <li key={mode.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!choice.affordable}
                    className={cx(styles.option, on && styles.optionOn)}
                    onClick={() => {
                      setPicked(mode.id);
                    }}
                    data-testid={`travel-${mode.id}`}
                  >
                    <span className={styles.optionIcon} aria-hidden="true">
                      {MODE_ICON[mode.kind] ?? MODE_ICON['walk']}
                    </span>
                    <span className={styles.optionText}>
                      <span className={styles.optionName}>{mode.label}</span>
                      <span className={styles.optionFacts}>
                        {minutesLabel(choice.option.minutes)}
                        {mode.waitMinutes > 0
                          ? ` · ${t('travel.wait', { minutes: formatNumber(Math.round(mode.waitMinutes)) })}`
                          : ''}
                      </span>
                    </span>
                    <span
                      className={cx(styles.optionFare, !choice.affordable && styles.optionShort)}
                      data-testid={`fare-${mode.id}`}
                    >
                      {choice.option.coins === 0
                        ? t('travel.free')
                        : formatCoins(choice.option.coins)}
                    </span>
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
            if (chosen !== null) depart(chosen);
          }}
          testId="go-confirm"
        >
          {t('nav.confirm.go')}
        </MapButton>
      </div>
    </div>
  );
}
