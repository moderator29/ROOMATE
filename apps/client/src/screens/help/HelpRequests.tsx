/**
 * The player's own requests, newest first. Each shows its status, and
 * opens to its history: sent, every status change, every reply from the
 * team. Opening one with a new reply marks it read.
 */

import { useState } from 'react';
import { ChevronDown, Inbox } from '../../ui/icons/index.ts';
import { t, type TicketStatus } from '@roomate/content';
import { Badge, EmptyState, FailureState, Panel, Skeleton, cx } from '../../ui/index.ts';
import type { BadgeTone } from '../../ui/index.ts';
import type { Ticket, TicketEvent } from '../../lib/support.ts';
import { isUnread, useHelp } from '../../state/help.ts';
import { when } from '../../support/when.ts';
import styles from './help.module.css';

/** The status chip's tone: amber-coral when it is on the player, green when sorted. */
export const STATUS_TONE: Readonly<Record<TicketStatus, BadgeTone>> = {
  open: 'quiet',
  in_review: 'quiet',
  waiting_on_player: 'coral',
  resolved: 'jade',
  closed: 'quiet',
};

function eventLine(event: TicketEvent): string {
  if (event.kind === 'opened') return t('help.ticket.opened');
  if (event.kind === 'reply' || event.toStatus === null) return t('help.ticket.reply');
  return t('help.ticket.moved', { status: t(`help.status.${event.toStatus}`) });
}

function TicketRow({ ticket }: { readonly ticket: Ticket }): React.JSX.Element {
  const seen = useHelp((s) => s.seen);
  const markRead = useHelp((s) => s.markRead);
  const [open, setOpen] = useState(false);
  const unread = isUnread(ticket, seen);

  return (
    <li className={styles.ticket} data-testid={`help-ticket-${String(ticket.id)}`}>
      <button
        type="button"
        className={styles.ticketHead}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open) markRead(ticket);
        }}
      >
        <span className={styles.ticketTitle}>
          <span className={styles.ticketSummary}>{ticket.summary}</span>
          <span className={styles.ticketMeta}>
            {t('help.ticket.number', { id: ticket.id })} · {t(`help.kind.${ticket.kind}`)} ·{' '}
            {when(ticket.createdAt)}
          </span>
        </span>
        {unread ? (
          <span className={styles.unreadDot} role="img" aria-label={t('help.ticket.unread')} />
        ) : null}
        <Badge tone={STATUS_TONE[ticket.status]}>{t(`help.status.${ticket.status}`)}</Badge>
        <ChevronDown
          size={18}
          strokeWidth={2.4}
          aria-hidden="true"
          className={cx(styles.chevron, open && styles.chevronOpen)}
        />
      </button>
      {open ? (
        <ol className={styles.history}>
          {ticket.detail === '' ? null : <li className={styles.detail}>{ticket.detail}</li>}
          {ticket.events.map((event) => (
            <li
              key={event.id}
              className={cx(styles.event, event.byStaff && styles.eventStaff)}
              data-testid={`help-event-${String(event.id)}`}
            >
              <span className={styles.eventHead}>
                <span>{eventLine(event)}</span>
                <span className={styles.eventWhen}>{when(event.at)}</span>
              </span>
              {event.note === '' ? null : <span className={styles.eventNote}>{event.note}</span>}
            </li>
          ))}
        </ol>
      ) : null}
    </li>
  );
}

export function HelpRequests(): React.JSX.Element {
  const tickets = useHelp((s) => s.tickets);
  const loadTickets = useHelp((s) => s.loadTickets);

  if (tickets.status === 'idle' || tickets.status === 'loading') {
    return (
      <Panel title={t('help.tab.mine')} testId="help-mine-loading">
        <div aria-busy="true" aria-label={t('help.mine.loading')}>
          <Skeleton lines={3} />
        </div>
      </Panel>
    );
  }
  if (tickets.status === 'failed') {
    return (
      <FailureState
        title={t('help.mine.error')}
        line={tickets.refusal.message}
        onRetry={
          tickets.refusal.retryable
            ? () => {
                void loadTickets();
              }
            : undefined
        }
        retryLabel={t('help.retry')}
        testId="help-mine-failed"
      />
    );
  }
  if (tickets.list.length === 0) {
    return (
      <EmptyState
        icon={<Inbox size={40} strokeWidth={2} />}
        title={t('help.mine.empty.title')}
        line={t('help.mine.empty.line')}
        testId="help-mine-empty"
      />
    );
  }
  return (
    <Panel title={t('help.tab.mine')} testId="help-mine">
      <ul className={styles.tickets}>
        {tickets.list.map((ticket) => (
          <TicketRow key={ticket.id} ticket={ticket} />
        ))}
      </ul>
    </Panel>
  );
}
