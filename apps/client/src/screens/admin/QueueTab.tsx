/**
 * The queue: the tickets the caller's role works on, the ones that need
 * someone first. A kind filter and an active/done switch; a ticket opens
 * into its own view. Row level security decides what is in the list.
 */

import { useState } from 'react';
import { Inbox } from '../../ui/icons/index.ts';
import { TICKET_KINDS, t, type TicketKind, type TicketStatus } from '@roomate/content';
import { Badge, Chip, EmptyState, Panel, SegmentedControl } from '../../ui/index.ts';
import { fetchQueue, type QueueTicket, type StaffMe } from '../../lib/staff.ts';
import { when } from '../../support/when.ts';
import { STATUS_TONE } from '../help/HelpRequests.tsx';
import { LoadView } from './LoadView.tsx';
import { TicketView } from './TicketView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

type Shelf = 'active' | 'done';

const SHELVES: Readonly<Record<Shelf, readonly TicketStatus[]>> = {
  active: ['open', 'in_review', 'waiting_on_player'],
  done: ['resolved', 'closed'],
};

export function QueueTab({ me }: { readonly me: StaffMe }): React.JSX.Element {
  const [kind, setKind] = useState<TicketKind | null>(null);
  const [shelf, setShelf] = useState<Shelf>('active');
  const [open, setOpen] = useState<QueueTicket | null>(null);
  const { load, reload } = useLoad(
    () => fetchQueue(kind, SHELVES[shelf]),
    `${kind ?? 'all'}:${shelf}`,
  );

  if (open !== null) {
    return (
      <TicketView
        ticket={open}
        canUpdate={me.can['tickets.update']}
        onBack={() => {
          setOpen(null);
        }}
        onChanged={reload}
      />
    );
  }

  return (
    <div className={styles.stack} data-testid="admin-queue">
      <div className={styles.filters}>
        <SegmentedControl<Shelf>
          label={t('admin.tab.queue')}
          options={[
            { id: 'active', label: t('help.status.open') },
            { id: 'done', label: t('help.status.resolved') },
          ]}
          value={shelf}
          onChange={setShelf}
          testId="admin-queue-shelf"
        />
        <div className={styles.chips}>
          <Chip
            selected={kind === null}
            onClick={() => {
              setKind(null);
            }}
          >
            {t('admin.queue.all')}
          </Chip>
          {TICKET_KINDS.map((item) => (
            <Chip
              key={item}
              selected={kind === item}
              onClick={() => {
                setKind(item);
              }}
              testId={`admin-queue-kind-${item}`}
            >
              {t(`admin.kind.${item}`)}
            </Chip>
          ))}
        </div>
      </div>
      <LoadView load={load} reload={reload}>
        {(tickets) =>
          tickets.length === 0 ? (
            <EmptyState
              icon={<Inbox size={40} strokeWidth={2} />}
              title={t('admin.queue.empty.title')}
              line={t('admin.queue.empty.line')}
              testId="admin-queue-empty"
            />
          ) : (
            <Panel flush>
              <ul className={styles.list}>
                {tickets.map((ticket) => (
                  <QueueRow
                    key={ticket.id}
                    ticket={ticket}
                    onOpen={() => {
                      setOpen(ticket);
                    }}
                  />
                ))}
              </ul>
            </Panel>
          )
        }
      </LoadView>
    </div>
  );
}

function QueueRow({
  ticket,
  onOpen,
}: {
  readonly ticket: QueueTicket;
  readonly onOpen: () => void;
}): React.JSX.Element {
  return (
    <li>
      <button
        type="button"
        className={styles.rowButton}
        onClick={onOpen}
        data-testid={`admin-ticket-${String(ticket.id)}`}
      >
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>{ticket.summary}</span>
          <span className={styles.rowMeta}>
            {t('help.ticket.number', { id: ticket.id })} · {t(`admin.kind.${ticket.kind}`)} ·{' '}
            {when(ticket.createdAt)}
          </span>
        </span>
        <Badge tone={STATUS_TONE[ticket.status]}>{t(`help.status.${ticket.status}`)}</Badge>
      </button>
    </li>
  );
}
