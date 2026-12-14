/**
 * One ticket, for staff: what the player wrote, what the game sent, the
 * history, and the one write a staff member makes: move it with a note, or
 * reply on it. A move asks first; both are logged by the server.
 */

import { useState } from 'react';
import { ArrowLeft, Send } from '../../ui/icons/index.ts';
import {
  SUPPORT_LIMITS,
  TICKET_STATUSES,
  t,
  type CopyId,
  type TicketStatus,
} from '@roomate/content';
import { Badge, Button, Chip, Field, Modal, Panel, cx } from '../../ui/index.ts';
import type { Refusal } from '../../lib/messages.ts';
import { fetchTicketHistory, setTicketStatus, type QueueTicket } from '../../lib/staff.ts';
import type { TicketEvent } from '../../lib/support.ts';
import { useToasts } from '../../state/toasts.ts';
import { when } from '../../support/when.ts';
import { STATUS_TONE } from '../help/HelpRequests.tsx';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

interface TicketViewProps {
  readonly ticket: QueueTicket;
  readonly canUpdate: boolean;
  readonly onBack: () => void;
  readonly onChanged: () => void;
}

function historyLine(event: TicketEvent): string {
  if (event.kind === 'opened') return t('help.ticket.opened');
  if (event.kind === 'reply' || event.toStatus === null) return t('admin.ticket.reply');
  return t('help.ticket.moved', { status: t(`help.status.${event.toStatus}`) });
}

/** The context keys the game sends, named as the player saw them; anything else as written. */
const CONTEXT_LABELS: Readonly<Record<string, CopyId>> = {
  version: 'help.context.version',
  device: 'help.context.device',
  screen: 'help.context.screen',
  place: 'help.context.place',
  lastAction: 'help.context.last',
};

function contextLabel(key: string): string {
  const id = CONTEXT_LABELS[key];
  return id === undefined ? key : t(id);
}

export function TicketView({
  ticket,
  canUpdate,
  onBack,
  onChanged,
}: TicketViewProps): React.JSX.Element {
  const toast = useToasts((s) => s.push);
  const history = useLoad(() => fetchTicketHistory(ticket.id), `history:${String(ticket.id)}`);
  /** Where the ticket stands now, moved by a save on this screen. */
  const [current, setCurrent] = useState<TicketStatus>(ticket.status);
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const moving = status !== current;
  const ready = moving || note.trim() !== '';
  const contextRows = Object.entries(ticket.context);

  const save = async (): Promise<void> => {
    setAsking(false);
    setSaving(true);
    setRefusal(null);
    const done = await setTicketStatus(ticket.id, status, note);
    setSaving(false);
    if (!done.ok) {
      setRefusal(done.refusal);
      return;
    }
    setNote('');
    setCurrent(status);
    toast(t('admin.ticket.saved', { id: ticket.id }), 'success');
    history.reload();
    onChanged();
  };

  return (
    <div className={styles.stack} data-testid="admin-ticket-view">
      <div>
        <Button
          variant="ghost"
          size="s"
          icon={<ArrowLeft size={18} strokeWidth={2.4} />}
          onClick={onBack}
          testId="admin-ticket-back"
        >
          {t('admin.ticket.back')}
        </Button>
      </div>
      <div className={styles.columns}>
        <Panel
          title={t('help.ticket.number', { id: ticket.id })}
          action={<Badge tone={STATUS_TONE[current]}>{t(`help.status.${current}`)}</Badge>}
        >
          <p className={styles.summary}>{ticket.summary}</p>
          <p className={styles.meta}>
            {t(`admin.kind.${ticket.kind}`)} · {when(ticket.createdAt)}
          </p>
          <p className={styles.body}>
            {ticket.detail === '' ? t('admin.ticket.detail.none') : ticket.detail}
          </p>
          <h3 className={styles.subhead}>{t('admin.ticket.context')}</h3>
          {contextRows.length === 0 ? (
            <p className={styles.meta}>{t('admin.ticket.context.none')}</p>
          ) : (
            <dl className={styles.facts} data-testid="admin-ticket-context">
              {contextRows.map(([key, value]) => (
                <div key={key}>
                  <dt>{contextLabel(key)}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>

        <Panel title={t('admin.ticket.history')}>
          <LoadView load={history.load} reload={history.reload}>
            {(events) => (
              <ol className={styles.history}>
                {events.map((event) => (
                  <li
                    key={event.id}
                    className={cx(styles.event, event.byStaff && styles.eventStaff)}
                  >
                    <span className={styles.eventHead}>
                      <span>
                        {historyLine(event)} ·{' '}
                        {event.byStaff ? t('admin.ticket.byStaff') : t('admin.ticket.byPlayer')}
                      </span>
                      <span className={styles.meta}>{when(event.at)}</span>
                    </span>
                    {event.note === '' ? null : <span className={styles.body}>{event.note}</span>}
                  </li>
                ))}
              </ol>
            )}
          </LoadView>

          {canUpdate ? (
            <div className={styles.form}>
              <span className={styles.label}>{t('admin.ticket.move')}</span>
              <div className={styles.chips}>
                {TICKET_STATUSES.map((item) => (
                  <Chip
                    key={item}
                    selected={status === item}
                    onClick={() => {
                      setStatus(item);
                      setRefusal(null);
                    }}
                    testId={`admin-status-${item}`}
                  >
                    {t(`help.status.${item}`)}
                  </Chip>
                ))}
              </div>
              <Field
                label={t('admin.ticket.note.label')}
                value={note}
                onChange={(value) => {
                  setNote(value);
                  setRefusal(null);
                }}
                placeholder={t('admin.ticket.note.placeholder')}
                maxLength={SUPPORT_LIMITS.noteMax}
                lines={3}
                testId="admin-ticket-note"
              />
              {refusal === null ? null : (
                <p className={styles.refusal} role="alert" data-testid="admin-ticket-refusal">
                  {refusal.message}
                </p>
              )}
              <Button
                variant="primary"
                icon={<Send size={18} strokeWidth={2.4} />}
                disabled={!ready}
                loading={saving}
                loadingLabel={t('admin.loading')}
                onClick={() => {
                  if (moving) setAsking(true);
                  else void save();
                }}
                testId="admin-ticket-save"
              >
                {moving ? t('admin.ticket.save') : t('admin.ticket.reply')}
              </Button>
            </div>
          ) : null}
        </Panel>
      </div>

      <Modal
        open={asking}
        title={t('admin.ticket.confirm.title', {
          id: ticket.id,
          status: t(`help.status.${status}`),
        })}
        onClose={() => {
          setAsking(false);
        }}
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setAsking(false);
              }}
            >
              {t('admin.confirm.keep')}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                void save();
              }}
              testId="admin-ticket-confirm"
            >
              {t('admin.ticket.confirm.go')}
            </Button>
          </>
        }
        testId="admin-ticket-modal"
      >
        <p className={styles.body}>{t('admin.ticket.confirm.line')}</p>
      </Modal>
    </div>
  );
}
