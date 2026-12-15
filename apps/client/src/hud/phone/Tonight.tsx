/**
 * Tonight: the one night out worth knowing about, on the phone's home.
 *
 * The programme is Lane 13's (`sim/events/night`), seeded as their box office
 * seeds it (`programmeSeed`), so the card and the server agree on what is on.
 * The press goes through Lane 13's own ticket store: online it sends a
 * night's id and a request id, never a price (`nightTickets.ts` on the server
 * decides it), offline the sim sells against the profile wallet. A ticket
 * shows only once the sale went through, with the amount actually charged;
 * a refusal shows the box office's own line.
 */

import { useMemo, useState } from 'react';
import { Ticket } from '../../ui/icons/index.ts';
import {
  EVENT_SERIES,
  NIGHT_TICKETS,
  NIGHT_WEEK,
  formatCoins,
  nightActById,
  nightVenueById,
  t,
} from '@roomate/content';
import { nightWeekdayOf, programmeFor, type NightEvent } from '@roomate/sim';
import { tap } from '../../ui/index.ts';
import { useGameStore } from '../../game/store.ts';
import { usePlayNet } from '../../net/play/playStore.ts';
import { programmeSeed } from '../../world/nightlife/tickets/TonightPanel.tsx';
import { useTickets } from '../../world/nightlife/tickets/ticketStore.ts';
import styles from './tonight.module.css';

/** Minutes since midnight as HH:MM. */
function hhmm(minutes: number): string {
  const day = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(day / 60)).padStart(2, '0')}:${String(day % 60).padStart(2, '0')}`;
}

/**
 * Tonight's night out if there is one, preferring a ticketed headline;
 * otherwise the next ticketed night still on sale.
 */
export function pickNight(
  day: number,
  seed: number,
): { readonly event: NightEvent; readonly tonight: boolean } | null {
  const tonight = programmeFor(day, seed);
  const best =
    tonight.find((event) => event.entry.kind === 'ticket') ??
    tonight.find((event) => event.headline) ??
    tonight[0];
  if (best !== undefined) return { event: best, tonight: true };
  for (let ahead = 1; ahead < NIGHT_TICKETS.onSaleDays; ahead += 1) {
    const next = programmeFor(day + ahead, seed).find((event) => event.entry.kind === 'ticket');
    if (next !== undefined) return { event: next, tonight: false };
  }
  return null;
}

export function Tonight(): React.JSX.Element | null {
  const clock = useGameStore((s) => s.clock);
  const flatCode = usePlayNet((s) => s.flatCode);
  const tickets = useTickets((s) => s.tickets);
  const answers = useTickets((s) => s.answers);
  const buy = useTickets((s) => s.buy);
  /* One id per card: a double tap buys one ticket. */
  const [requestId] = useState(
    () => `phone-${String(clock.day)}-${String(Math.floor(clock.minuteOfDay))}`,
  );
  /* Coins never move on one tap: the price is asked, then confirmed. */
  const [confirming, setConfirming] = useState(false);
  /* A retry is a new request, so the box office does not read it as a repeat. */
  const [attempt, setAttempt] = useState(0);

  const seed = programmeSeed(flatCode);
  const night = useMemo(() => pickNight(clock.day, seed), [clock.day, seed]);
  if (night === null) return null;

  const { event } = night;
  const venue = nightVenueById(event.venueId);
  const act = nightActById(event.actId);
  const series = EVENT_SERIES.find((item) => item.id === event.seriesId);
  const ticket = tickets.find((item) => item.eventId === event.id);
  const answer = answers[event.id];
  const asking = answer?.kind === 'waiting';
  const when = t('phone.tonight.when', {
    day: NIGHT_WEEK.names[nightWeekdayOf(event.day)] ?? '',
    from: hhmm(event.starts),
    to: hhmm(event.ends),
  });

  return (
    <section className={styles.card} data-testid="phone-tonight" data-event={event.id}>
      <header className={styles.head}>
        <span className={styles.kicker}>
          {night.tonight ? t('phone.tonight.title') : t('phone.tonight.next')}
        </span>
        <span className={styles.when}>{when}</span>
      </header>
      <div className={styles.body}>
        <div className={styles.text}>
          <span className={styles.name}>{series?.name ?? act?.name ?? ''}</span>
          <span className={styles.line}>
            {t('phone.tonight.with', { act: act?.name ?? '', venue: venue?.name ?? '' })}
          </span>
        </div>
        {event.entry.kind === 'door' ? (
          <span className={styles.door}>
            {event.entry.priceMinor === 0
              ? t('phone.tonight.free')
              : t('phone.tonight.door', { amount: formatCoins(event.entry.priceMinor) })}
          </span>
        ) : ticket !== undefined ? (
          <span className={styles.held} data-testid="phone-tonight-held">
            <Ticket size={18} strokeWidth={2} aria-hidden />
            {t('phone.tonight.held')}
          </span>
        ) : confirming && !asking ? (
          <span className={styles.confirm} data-testid="phone-tonight-confirm">
            <button
              type="button"
              className={styles.cancel}
              onClick={() => {
                tap();
                setConfirming(false);
              }}
              data-testid="phone-tonight-cancel"
            >
              {t('phone.tonight.cancel')}
            </button>
            <button
              type="button"
              className={styles.buy}
              onClick={() => {
                tap();
                setConfirming(false);
                buy(event, clock, `${requestId}-${event.id}-${String(attempt)}`);
              }}
              data-testid="phone-tonight-pay"
            >
              {t('phone.tonight.pay', { amount: formatCoins(event.entry.priceMinor) })}
            </button>
          </span>
        ) : answer?.kind === 'refused' ? null : (
          <button
            type="button"
            className={styles.buy}
            disabled={asking}
            data-testid="phone-tonight-buy"
            onClick={() => {
              tap();
              setConfirming(true);
            }}
          >
            {asking
              ? t('phone.tonight.buying')
              : t('phone.tonight.buy', { amount: formatCoins(event.entry.priceMinor) })}
          </button>
        )}
      </div>
      {ticket !== undefined ? (
        <p className={styles.note} data-testid="phone-tonight-paid">
          {t('phone.tonight.paid', { amount: formatCoins(ticket.paidMinor) })}
        </p>
      ) : answer?.kind === 'refused' && !confirming ? (
        <div className={styles.refusal} role="status" data-testid="phone-tonight-refused">
          <p>{answer.reason}</p>
          <button
            type="button"
            className={styles.retry}
            onClick={() => {
              tap();
              setAttempt((n) => n + 1);
              setConfirming(true);
            }}
            data-testid="phone-tonight-retry"
          >
            {t('phone.tonight.retry')}
          </button>
        </div>
      ) : null}
    </section>
  );
}
