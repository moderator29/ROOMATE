/**
 * The gate and the clubhouse, as a player uses them (W-12).
 *
 * A side sheet with two tabs. At the gate: say which house you have come to
 * see, hear what the guard says, read the visitor log. At the clubhouse:
 * book an hour at the pool, the gym or the court, paid from the wallet. A
 * booking is announced only after the debit has gone through; a refusal says
 * why and moves nothing.
 *
 * Lane 4 owns the phone, where the booking screen belongs. This panel is the
 * working stand-in on the yard page: the rules are the sim's own.
 */

import { useState } from 'react';
import { CalendarDays, DoorOpen, PanelRightClose, PanelRightOpen } from '../../ui/icons/index.ts';
import { formatCoinsFull, type EstateDef, type FacilityId } from '@roomate/content';
import {
  eventsOn,
  slotPrice,
  slotsOn,
  type Booking,
  type GateLogEntry,
  type Wallet,
} from '@roomate/sim';
import styles from './estatePanel.module.css';

export interface EstatePanelProps {
  readonly estate: EstateDef;
  readonly day: number;
  readonly hour: number;
  readonly wallet: Wallet;
  readonly bookings: readonly Booking[];
  readonly log: readonly GateLogEntry[];
  /** What the guard last said, and whether it let the player in. */
  readonly said: { readonly line: string; readonly admitted: boolean } | null;
  /** What the clubhouse last said about a booking. */
  readonly notice: { readonly text: string; readonly ok: boolean } | null;
  readonly onAsk: (house: string) => void;
  readonly onBook: (facility: FacilityId, hour: number) => void;
}

const clock = (minuteOfDay: number): string =>
  `${Math.floor(minuteOfDay / 60)
    .toString()
    .padStart(2, '0')}:${(minuteOfDay % 60).toString().padStart(2, '0')}`;

export function EstatePanel(props: EstatePanelProps): React.JSX.Element {
  const { estate, day, hour, wallet, bookings, log, said, notice, onAsk, onBook } = props;
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<'gate' | 'club'>('gate');
  const [facilityId, setFacilityId] = useState<FacilityId>('court');
  const facility = estate.facilities.find((one) => one.id === facilityId) ?? estate.facilities[0];
  const today = eventsOn(estate, day);

  return (
    <>
      {open ? null : (
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setOpen(true)}
          data-testid="estate-open"
        >
          <PanelRightOpen size={18} aria-hidden />
          {estate.name}
        </button>
      )}
      <aside
        className={styles.sheet}
        data-open={open}
        data-testid="estate-panel"
        aria-hidden={!open}
      >
        <div className={styles.head}>
          <h1 className={styles.title}>{estate.name}</h1>
          <button
            type="button"
            className={styles.close}
            onClick={() => setOpen(false)}
            aria-label="Hide the panel"
            data-testid="estate-close"
          >
            <PanelRightClose size={18} aria-hidden />
          </button>
        </div>
        <div className={styles.tabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gate'}
            className={styles.tab}
            onClick={() => setTab('gate')}
            data-testid="tab-gate"
          >
            <DoorOpen size={16} aria-hidden /> Gate
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'club'}
            className={styles.tab}
            onClick={() => setTab('club')}
            data-testid="tab-club"
          >
            <CalendarDays size={16} aria-hidden /> Clubhouse
          </button>
        </div>

        {tab === 'gate' ? (
          <>
            <p className={styles.line}>
              {estate.guardName} is on the gate. Who are you here to see?
            </p>
            <div className={styles.choices}>
              {estate.residents.map((resident) => (
                <button
                  key={resident.house}
                  type="button"
                  className={styles.choice}
                  onClick={() => onAsk(resident.house)}
                  data-testid={`ask-${resident.house.toLowerCase()}`}
                >
                  {resident.house}
                </button>
              ))}
            </div>
            {said === null ? null : (
              <p
                className={styles.said}
                data-tone={said.admitted ? 'in' : 'out'}
                data-testid="guard-line"
              >
                {said.line}
              </p>
            )}
            <p className={styles.label}>Visitor log</p>
            {log.length === 0 ? (
              <p className={styles.line}>Nobody has called today.</p>
            ) : (
              <ul className={styles.list} data-testid="gate-log">
                {[...log].reverse().map((entry, index) => (
                  <li key={index}>
                    <span>
                      {clock(entry.minuteOfDay)} {entry.visitor}
                      {entry.visiting === '' ? '' : `, ${entry.visiting}`}
                    </span>
                    <span>{entry.admitted ? 'In' : 'Turned away'}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : facility === undefined ? null : (
          <>
            <div className={styles.row}>
              <span className={styles.line}>Your wallet</span>
              <strong data-testid="wallet">{formatCoinsFull(wallet.balanceMinor)}</strong>
            </div>
            <div className={styles.slots}>
              {estate.facilities.map((one) => (
                <button
                  key={one.id}
                  type="button"
                  className={styles.slot}
                  data-mine={one.id === facilityId}
                  onClick={() => setFacilityId(one.id)}
                  data-testid={`facility-${one.id}`}
                >
                  {one.name.replace('The ', '')}
                </button>
              ))}
            </div>
            <p className={styles.line}>{facility.line}</p>
            <div className={styles.row}>
              <span className={styles.line}>One hour</span>
              <strong data-testid="price">
                {slotPrice(estate, facility, wallet.username) === 0
                  ? 'Free'
                  : formatCoinsFull(slotPrice(estate, facility, wallet.username))}
              </strong>
            </div>
            <div className={styles.slots}>
              {slotsOn(facility, day, bookings, wallet.username)
                .filter((slot) => slot.hour >= Math.floor(hour))
                .slice(0, 6)
                .map((slot) => (
                  <button
                    key={slot.hour}
                    type="button"
                    className={styles.slot}
                    disabled={!slot.free || slot.mine}
                    data-mine={slot.mine}
                    onClick={() => onBook(facility.id, slot.hour)}
                    data-testid={`slot-${slot.hour}`}
                  >
                    {slot.hour}:00
                  </button>
                ))}
            </div>
            {notice === null ? null : (
              <p
                className={styles.said}
                data-tone={notice.ok ? 'in' : 'out'}
                data-testid="booking-notice"
              >
                {notice.text}
              </p>
            )}
            <p className={styles.label}>On the board today</p>
            {today.length === 0 ? (
              <p className={styles.line}>Nothing on today. The lawn is yours.</p>
            ) : (
              <ul className={styles.list}>
                {today.map((event) => (
                  <li key={event.id}>
                    <span>
                      {event.hour}:00 {event.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </aside>
    </>
  );
}
