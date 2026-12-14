/**
 * One night on a sheet: the venue, tonight's act, getting in (dress, group,
 * hours, how full), what the door will say to the player as they are now,
 * the bar's menu, and the box office.
 *
 * "Get ticket" carries one request id per confirmation, waits for the box
 * office (the server online, the sim alone), and only then says the ticket
 * is held. Every refusal is the box office's own sentence, with how short
 * the wallet is. A door night says so: no ticket, pay at the door.
 */

import { useState } from 'react';
import { Clock, Shirt, Ticket, Users } from '../../../ui/icons/index.ts';
import { formatCoins, nightCopy } from '@roomate/content';
import { Button, Sheet, cx } from '../../../ui/index.ts';
import { useGameStore } from '../../../game/store.ts';
import { useThings } from '../../../state/things.ts';
import { MarkSvg } from './MarkSvg.tsx';
import { useTickets } from './ticketStore.ts';
import { nightSheet, type NightRow } from './tonight.ts';
import styles from './tonight.module.css';

interface NightSheetProps {
  readonly row: NightRow;
  readonly seed: number;
  readonly onClose: () => void;
}

export function NightSheet({ row, seed, onClose }: NightSheetProps): React.JSX.Element {
  const clock = useGameStore((s) => s.clock);
  const needs = useGameStore((s) => s.needs);
  /* Needs are only known once the flat has been walked in; before that the door judges the outfit and the ticket. */
  const live = useGameStore((s) => s.roommates).length > 0;
  const inventory = useThings((s) => s.inventory);
  const tickets = useTickets((s) => s.tickets);
  const answer = useTickets((s) => s.answers[row.event.id]);
  const buy = useTickets((s) => s.buy);
  const [requestId] = useState(
    () => `ticket-${row.event.id}-${String(clock.day)}-${String(Math.floor(clock.minuteOfDay))}`,
  );
  const wearing = inventory.items
    .filter((line) => line.place === 'worn')
    .map((line) => line.itemId);
  const model = nightSheet(row, clock, seed, {
    wearing,
    energy: live ? needs.energy : 100,
    sanity: live ? needs.sanity : 100,
    groupSize: 1,
    tickets,
  });
  const waiting = answer?.kind === 'waiting';

  return (
    <Sheet open title={row.venue.name} onClose={onClose} testId="night-sheet">
      <div className={styles.sheetHead}>
        <span className={styles.mark} style={{ background: row.venue.palette.primary }}>
          <MarkSvg mark={row.venue.mark} palette={row.venue.palette} size={40} />
        </span>
        <span className={styles.note}>{row.venue.tagline}</span>
      </div>

      <section className={styles.section}>
        <span className={styles.sectionTitle}>{nightCopy(`sheet.act.${row.when}`)}</span>
        <span className={styles.venue}>{row.act}</span>
        <span className={styles.note}>{row.actLine}</span>
        <span className={styles.fact}>
          <Clock size={16} strokeWidth={2.4} aria-hidden /> {row.time}
        </span>
        <span className={styles.fact}>
          <Ticket size={16} strokeWidth={2.4} aria-hidden /> {row.entry}
          {row.ticketed && !row.held && (
            <>
              {' · '}
              {row.soldOut
                ? nightCopy('tonight.soldOut')
                : nightCopy('tonight.left', { count: row.left })}
            </>
          )}
        </span>
      </section>

      <section className={styles.section}>
        <span className={styles.sectionTitle}>{nightCopy('sheet.entry')}</span>
        <span className={styles.fact}>
          <Shirt size={16} strokeWidth={2.4} aria-hidden /> {model.dress}
        </span>
        <span className={styles.fact}>
          <Users size={16} strokeWidth={2.4} aria-hidden /> {model.group}
        </span>
        <span className={styles.note}>{model.hours}</span>
        {model.busy !== null && <span className={styles.note}>{model.busy}</span>}
        <span
          className={cx(styles.door, !model.doorOk && styles.doorBad)}
          data-testid="night-door-says"
        >
          {model.doorSays}
        </span>
      </section>

      <section className={styles.section}>
        <span className={styles.sectionTitle}>{nightCopy('sheet.menu')}</span>
        <ul className={styles.menu}>
          {model.menu.map(({ line, price }) => (
            <li key={line.id} className={styles.menuLine}>
              <span>{line.name}</span>
              <span className={styles.price}>{price}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.actions}>
        {!row.ticketed ? (
          <span className={styles.note}>{nightCopy('sheet.payAtDoor')}</span>
        ) : row.held ? (
          <span className={styles.answer} data-testid="night-held">
            {nightCopy('sheet.holding')}
          </span>
        ) : (
          <Button
            block
            disabled={row.soldOut}
            loading={waiting}
            loadingLabel={nightCopy('sheet.waiting')}
            icon={<Ticket size={18} strokeWidth={2.4} aria-hidden />}
            onClick={() => {
              buy(row.event, clock, requestId);
            }}
            testId="night-buy"
          >
            {`${nightCopy('sheet.buy')} · ${formatCoins(row.priceMinor)}`}
          </Button>
        )}
        {answer?.kind === 'bought' && (
          <p className={styles.answer} data-testid="night-bought">
            {nightCopy('sheet.bought', {
              paid: formatCoins(answer.paidMinor),
              left: formatCoins(answer.leftMinor),
            })}
          </p>
        )}
        {answer?.kind === 'refused' && (
          <p className={cx(styles.answer, styles.refused)} data-testid="night-refused">
            {answer.reason}
            {answer.shortByMinor > 0 &&
              ` ${nightCopy('sheet.short', { short: formatCoins(answer.shortByMinor) })}`}
          </p>
        )}
      </div>
    </Sheet>
  );
}
