/**
 * Nosy, for staff: the switch every player's copilot reads before it asks
 * the model, and today's use per anonymous player against the daily model
 * limit.
 *
 * The data is Lane 24b's (`20261214190000_roomate_copilot_controls.sql`):
 * the switch turns the model off for everyone (Nosy then answers from what
 * the game knows), takes a reason, asks before it applies, and is logged
 * with the before and after. Reading the usage is logged too. Players are
 * counted by an anonymous key and the text of a question is never stored,
 * so neither a name nor a question can be shown.
 */

import { useState } from 'react';
import { Bot } from '../../ui/icons/index.ts';
import { COPILOT_TUNING, SUPPORT_LIMITS, t } from '@roomate/content';
import { Button, EmptyState, Field, Meter, Modal, Panel, Toggle } from '../../ui/index.ts';
import type { Refusal } from '../../lib/messages.ts';
import {
  fetchCopilotDay,
  setCopilotModel,
  type CopilotDay,
  type CopilotUse,
  type StaffMe,
} from '../../lib/staff.ts';
import { useToasts } from '../../state/toasts.ts';
import { when } from '../../support/when.ts';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

export function CopilotTab({ me }: { readonly me: StaffMe }): React.JSX.Element {
  const live = useLoad(fetchCopilotDay, 'copilot');
  return (
    <div data-testid="admin-copilot">
      <LoadView load={live.load} reload={live.reload}>
        {(day) => (
          <div className={styles.columns}>
            <Panel title={t('admin.copilot.heading')}>
              <SwitchForm
                key={day.config.updatedAt ?? 'never'}
                now={day.config}
                canManage={me.can['copilot.manage']}
                onSaved={live.reload}
              />
            </Panel>
            <UsagePanel day={day} />
          </div>
        )}
      </LoadView>
    </div>
  );
}

function SwitchForm({
  now,
  canManage,
  onSaved,
}: {
  readonly now: CopilotDay['config'];
  readonly canManage: boolean;
  readonly onSaved: () => void;
}): React.JSX.Element {
  const toast = useToasts((s) => s.push);
  const [model, setModel] = useState(now.modelEnabled);
  const [reason, setReason] = useState('');
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const ready = model !== now.modelEnabled && reason.trim().length >= SUPPORT_LIMITS.reasonMin;

  const apply = async (): Promise<void> => {
    setAsking(false);
    setSaving(true);
    const done = await setCopilotModel(model, reason);
    setSaving(false);
    if (!done.ok) {
      setRefusal(done.refusal);
      return;
    }
    toast(t('admin.copilot.saved'), 'success');
    onSaved();
  };

  return (
    <div className={styles.form}>
      <Toggle
        label={t('admin.copilot.model')}
        hint={t('admin.copilot.model.off')}
        checked={model}
        disabled={!canManage}
        onChange={(value) => {
          setModel(value);
          setRefusal(null);
        }}
        testId="admin-copilot-model"
      />
      {now.updatedAt === null ? null : (
        <p className={styles.meta}>
          {when(now.updatedAt)}
          {now.reason === null ? '' : ` · ${now.reason}`}
        </p>
      )}
      {canManage ? (
        <>
          <Field
            label={t('admin.copilot.reason.label')}
            value={reason}
            onChange={setReason}
            placeholder={t('admin.copilot.reason.placeholder')}
            maxLength={SUPPORT_LIMITS.reasonMax}
            testId="admin-copilot-reason"
          />
          {refusal === null ? null : (
            <p className={styles.refusal} role="alert" data-testid="admin-copilot-refusal">
              {refusal.message}
            </p>
          )}
          <Button
            variant="primary"
            disabled={!ready}
            loading={saving}
            loadingLabel={t('admin.loading')}
            onClick={() => {
              setAsking(true);
            }}
            testId="admin-copilot-apply"
          >
            {t('admin.copilot.apply')}
          </Button>
        </>
      ) : (
        <p className={styles.meta} data-testid="admin-copilot-readonly">
          {t('admin.copilot.readonly')}
        </p>
      )}
      <Modal
        open={asking}
        title={t('admin.copilot.confirm.title')}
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
                void apply();
              }}
              testId="admin-copilot-confirm"
            >
              {t('admin.copilot.apply')}
            </Button>
          </>
        }
      >
        <p className={styles.body}>{t('admin.copilot.confirm.line')}</p>
      </Modal>
    </div>
  );
}

function UsagePanel({ day }: { readonly day: CopilotDay }): React.JSX.Element {
  return (
    <Panel title={t('admin.copilot.usage')}>
      <p className={styles.meta} data-testid="admin-copilot-totals">
        {t('admin.copilot.totals', {
          players: day.totals.players,
          questions: day.totals.questions,
          model: day.totals.modelQuestions,
        })}
      </p>
      {day.players.length === 0 ? (
        <EmptyState
          icon={<Bot size={40} strokeWidth={2} />}
          title={t('admin.copilot.usage')}
          line={t('admin.copilot.usage.none')}
          testId="admin-copilot-usage-empty"
        />
      ) : (
        <ul className={styles.list} data-testid="admin-copilot-usage">
          {day.players.map((row) => (
            <UsageRow key={row.playerKey} row={row} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function UsageRow({ row }: { readonly row: CopilotUse }): React.JSX.Element {
  const limit = COPILOT_TUNING.modelPerDay;
  const atLimit = row.modelQuestions >= limit;
  return (
    <li className={styles.usage}>
      <span className={styles.eventHead}>
        <span className={styles.rowTitle}>
          {t('admin.copilot.player', { key: row.playerKey.slice(0, 8) })}
        </span>
        <span className={styles.meta}>{when(row.lastAt)}</span>
      </span>
      <Meter
        value={Math.min(1, row.modelQuestions / limit)}
        tone={atLimit ? 'coral' : 'jade'}
        slim
        label={t('admin.copilot.usage.limit', { used: row.modelQuestions, limit })}
      />
      <span className={styles.meta}>
        {t('admin.copilot.usage.limit', { used: row.modelQuestions, limit })} ·{' '}
        {t('admin.copilot.usage.asked', { count: row.questions })}
        {row.fallbacks > 0
          ? ` · ${t('admin.copilot.usage.fallbacks', { count: row.fallbacks })}`
          : ''}
        {atLimit ? ` · ${t('admin.copilot.usage.atLimit')}` : ''}
      </span>
    </li>
  );
}
