/**
 * At a venue's door: the queue, the door host's check, and the bar.
 *
 * The queue chip reads the sim's `queueWait`; "Step up to the door" runs
 * `admitGuest` (the door's rules, then the door price through the wallet,
 * once a night), and the host's own line is shown, funny and fair, with a
 * way back when it is a no. Once in, the bar's menu orders through the
 * wallet with `orderAtBar`; the drink is in hand only after it answered.
 */

import { useState } from 'react';
import { Martini, ShieldCheck, Users } from './icons.ts';
import { formatCoins, nightCopy, nightVenueById } from '@roomate/content';
import type { NightGuest, SimClock } from '@roomate/sim';
import { Button, Sheet, cx } from '../../../ui/index.ts';
import { MarkSvg } from './MarkSvg.tsx';
import { useNightOut } from './nightOutStore.ts';
import styles from './tonight.module.css';

interface DoorSheetProps {
  readonly venueId: string;
  readonly clock: SimClock;
  readonly seed: number;
  readonly guest: NightGuest;
  readonly onClose: () => void;
}

export function DoorSheet({
  venueId,
  clock,
  seed,
  guest,
  onClose,
}: DoorSheetProps): React.JSX.Element | null {
  const venue = nightVenueById(venueId);
  const queue = useNightOut((s) => s.queues[venueId]);
  const door = useNightOut((s) => s.door[venueId]);
  const bar = useNightOut((s) => s.bar[venueId]);
  const joinQueue = useNightOut((s) => s.joinQueue);
  const atDoor = useNightOut((s) => s.atDoor);
  const order = useNightOut((s) => s.order);
  const [step, setStep] = useState<'outside' | 'queue' | 'door'>('outside');
  /* One id per order: a second press is a second drink, and is meant to be. */
  const [orders, setOrders] = useState(0);
  if (venue === undefined) return null;
  const inside = door?.kind === 'in';
  const doorRequest = `door-${venue.id}-${String(clock.day)}-${String(Math.floor(clock.minuteOfDay))}`;

  const queueText =
    queue === undefined
      ? null
      : queue.atLimit
        ? nightCopy('door.full')
        : queue.length === 0
          ? nightCopy('door.noQueue')
          : nightCopy('door.queue', { count: queue.length, minutes: queue.minutes });

  return (
    <Sheet open title={venue.name} onClose={onClose} testId="door-sheet">
      <div className={styles.sheetHead}>
        <span className={styles.mark} style={{ background: venue.palette.primary }}>
          <MarkSvg mark={venue.mark} palette={venue.palette} size={40} />
        </span>
        <span className={styles.note}>{venue.line}</span>
      </div>

      <section className={styles.section}>
        {queueText !== null && (
          <span className={styles.fact} data-testid="door-queue">
            <Users size={16} strokeWidth={2.4} aria-hidden /> {queueText}
          </span>
        )}
        {step === 'outside' && (
          <Button
            block
            onClick={() => {
              joinQueue(venue.id, clock, seed);
              setStep('queue');
            }}
            testId="door-join"
          >
            {nightCopy('door.join')}
          </Button>
        )}
        {step === 'queue' && (
          <>
            <span className={styles.note}>{nightCopy('door.inQueue')}</span>
            <Button
              block
              icon={<ShieldCheck size={18} strokeWidth={2.4} aria-hidden />}
              loading={door?.kind === 'waiting'}
              onClick={() => {
                atDoor(venue.id, guest, clock, seed, doorRequest);
                setStep('door');
              }}
              testId="door-step-up"
            >
              {nightCopy('door.stepUp')}
            </Button>
          </>
        )}
        {step === 'door' && door !== undefined && door.kind !== 'waiting' && (
          <>
            <span className={styles.sectionTitle}>{nightCopy('door.host')}</span>
            <span
              className={cx(styles.door, door.kind === 'refused' && styles.doorBad)}
              data-testid={door.kind === 'in' ? 'door-welcome' : 'door-refused'}
            >
              {door.line}
              {door.kind === 'refused' &&
                door.shortByMinor > 0 &&
                ` ${nightCopy('door.short', { short: formatCoins(door.shortByMinor) })}`}
            </span>
            {door.kind === 'in' ? (
              <span className={styles.note}>
                {door.paidMinor > 0
                  ? nightCopy('door.paid', { paid: formatCoins(door.paidMinor) })
                  : nightCopy('door.free')}
              </span>
            ) : (
              <Button variant="secondary" block onClick={onClose} testId="door-back">
                {nightCopy('door.back')}
              </Button>
            )}
          </>
        )}
      </section>

      {inside && (
        <section className={styles.section} data-testid="bar">
          <span className={styles.sectionTitle}>{nightCopy('bar.title')}</span>
          <ul className={styles.menu}>
            {venue.menu.map((line) => (
              <li key={line.id} className={styles.menuLine}>
                <span>
                  {line.name}
                  <span className={styles.note}> · {formatCoins(line.priceMinor)}</span>
                </span>
                <Button
                  size="s"
                  variant="secondary"
                  icon={<Martini size={16} strokeWidth={2.4} aria-hidden />}
                  loading={bar?.kind === 'waiting'}
                  onClick={() => {
                    order(venue.id, line.id, clock, `bar-${venue.id}-${String(orders)}`);
                    setOrders(orders + 1);
                  }}
                  testId={`bar-order-${line.id}`}
                >
                  {nightCopy('bar.order')}
                </Button>
              </li>
            ))}
          </ul>
          {bar !== undefined && bar.kind !== 'waiting' && (
            <p
              className={cx(styles.answer, bar.kind === 'refused' && styles.refused)}
              data-testid={bar.kind === 'served' ? 'bar-served' : 'bar-refused'}
            >
              {bar.kind === 'served'
                ? nightCopy('bar.inHand', { name: bar.name, left: formatCoins(bar.leftMinor) })
                : bar.reason}
            </p>
          )}
        </section>
      )}
    </Sheet>
  );
}
