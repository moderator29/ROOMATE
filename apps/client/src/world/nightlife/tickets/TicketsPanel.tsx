/**
 * The player's tickets, in their Papers: one row each, with the venue's
 * mark, the act, the night and its doors, what was paid, and whether it is
 * coming up, on now, or been and gone. The door reads the same list.
 */

import { Ticket } from './icons.ts';
import { NIGHT_WEEK, formatCoins, nightActById, nightCopy, nightVenueById } from '@roomate/content';
import { nightEventById, nightWeekdayOf } from '@roomate/sim';
import { Badge, EmptyState, vars } from '../../../ui/index.ts';
import { LifeSection } from '../../../screens/lifekit/LifeSection.tsx';
import { useGameStore } from '../../../game/store.ts';
import { usePlayNet } from '../../../net/play/playStore.ts';
import { MarkSvg } from './MarkSvg.tsx';
import { programmeSeed } from './TonightPanel.tsx';
import { useTickets } from './ticketStore.ts';
import { clockText, ticketState, type TicketState } from './tonight.ts';
import styles from './tonight.module.css';

const ORDER: Readonly<Record<TicketState, number>> = { on: 0, upcoming: 1, gone: 2 };

export function TicketsPanel(): React.JSX.Element {
  const tickets = useTickets((s) => s.tickets);
  const clock = useGameStore((s) => s.clock);
  const seed = programmeSeed(usePlayNet((s) => s.flatCode));
  const rows = [...tickets]
    .map((ticket) => ({ ticket, state: ticketState(ticket, clock, seed) }))
    .sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.ticket.day - b.ticket.day);

  return (
    <LifeSection
      title={nightCopy('papers.title')}
      count={rows.filter((row) => row.state !== 'gone').length}
      testId="papers-tickets"
    >
      {rows.length === 0 ? (
        <EmptyState
          icon={<Ticket size={40} strokeWidth={2} />}
          title={nightCopy('papers.title')}
          line={nightCopy('papers.none')}
        />
      ) : (
        <ul className={styles.list}>
          {rows.map(({ ticket, state }, index) => {
            const event = nightEventById(ticket.eventId, seed);
            const venue = event === undefined ? undefined : nightVenueById(event.venueId);
            if (event === undefined || venue === undefined) return null;
            const act = nightActById(event.actId)?.name ?? '';
            return (
              <li
                key={ticket.requestId}
                className={styles.row}
                style={vars({ '--i': String(index) })}
                data-testid={`papers-ticket-${ticket.eventId}`}
              >
                <span className={styles.mark} style={{ background: venue.palette.primary }}>
                  <MarkSvg mark={venue.mark} palette={venue.palette} size={40} />
                </span>
                <span className={styles.facts}>
                  <span className={styles.venue}>{venue.name}</span>
                  <span className={styles.note}>
                    {act} ·{' '}
                    {nightCopy('papers.when', {
                      day: NIGHT_WEEK.names[nightWeekdayOf(event.day)] ?? '',
                      time: clockText(event.starts),
                    })}
                  </span>
                  <span className={styles.note}>
                    {nightCopy('papers.paid', { paid: formatCoins(ticket.paidMinor) })}
                  </span>
                </span>
                <Badge
                  tone={state === 'on' ? 'jade' : 'quiet'}
                  label={nightCopy(`papers.${state}`)}
                >
                  {nightCopy(`papers.${state}`)}
                </Badge>
              </li>
            );
          })}
        </ul>
      )}
    </LifeSection>
  );
}
