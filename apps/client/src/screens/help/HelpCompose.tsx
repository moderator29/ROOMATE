/**
 * Writing a request: what it is about, one line, the detail if any, and
 * what the game knows, shown in full before it is sent.
 *
 * "Sent" appears only after the database returned the ticket's id. A
 * refusal leaves every word where it was and says why; the ones worth
 * trying again offer Try again.
 */

import { useMemo } from 'react';
import { CheckCircle2, Send } from '../../ui/icons/index.ts';
import { SUPPORT_LIMITS, TICKET_KINDS, t, type CopyId } from '@roomate/content';
import { Button, Chip, Field, Panel, Toggle } from '../../ui/index.ts';
import { draftReady, type TicketContext } from '../../lib/support.ts';
import { gatherContext } from '../../support/context.ts';
import { useHelp } from '../../state/help.ts';
import styles from './help.module.css';

interface HelpComposeProps {
  readonly onShowMine: () => void;
}

const CONTEXT_ROWS: readonly { readonly key: keyof TicketContext; readonly label: CopyId }[] = [
  { key: 'version', label: 'help.context.version' },
  { key: 'device', label: 'help.context.device' },
  { key: 'screen', label: 'help.context.screen' },
  { key: 'place', label: 'help.context.place' },
  { key: 'lastAction', label: 'help.context.last' },
];

function shownValue(context: TicketContext, key: keyof TicketContext): string {
  if (key === 'device') return t(`help.device.${context.device}`);
  const value = context[key];
  return value === '' ? t('help.context.none') : value;
}

export function HelpCompose({ onShowMine }: HelpComposeProps): React.JSX.Element {
  const draft = useHelp((s) => s.draft);
  const sending = useHelp((s) => s.sending);
  const refusal = useHelp((s) => s.refusal);
  const sentId = useHelp((s) => s.sentId);
  const edit = useHelp((s) => s.edit);
  const send = useHelp((s) => s.send);
  const shown = useMemo(() => gatherContext(), []);

  const ready =
    draft.kind !== null &&
    draftReady({ kind: draft.kind, summary: draft.summary, detail: draft.detail, context: null });
  const submit = (): void => {
    void send(shown);
  };

  return (
    <div className={styles.compose}>
      <Panel title={t('help.kind.heading')} testId="help-form">
        <div className={styles.kinds} role="group" aria-label={t('help.kind.heading')}>
          {TICKET_KINDS.map((kind) => (
            <Chip
              key={kind}
              selected={draft.kind === kind}
              onClick={() => {
                edit({ kind });
              }}
              testId={`help-kind-${kind}`}
            >
              {t(`help.kind.${kind}`)}
            </Chip>
          ))}
        </div>
        <div className={styles.fields}>
          <Field
            label={t('help.summary.label')}
            value={draft.summary}
            onChange={(summary) => {
              edit({ summary });
            }}
            placeholder={t('help.summary.placeholder')}
            maxLength={SUPPORT_LIMITS.summaryMax}
            showCount
            testId="help-summary"
          />
          <Field
            label={t('help.detail.label')}
            value={draft.detail}
            onChange={(detail) => {
              edit({ detail });
            }}
            placeholder={t('help.detail.placeholder')}
            maxLength={SUPPORT_LIMITS.detailMax}
            lines={3}
            testId="help-detail"
          />
        </div>
      </Panel>

      <Panel title={t('help.context.label')} testId="help-context">
        <Toggle
          label={t('help.context.label')}
          hint={t('help.context.line')}
          checked={draft.share}
          onChange={(share) => {
            edit({ share });
          }}
          testId="help-share"
        />
        {draft.share ? (
          <dl className={styles.context} data-testid="help-context-shown">
            {CONTEXT_ROWS.map((row) => (
              <div key={row.key} className={styles.contextRow}>
                <dt>{t(row.label)}</dt>
                <dd>{shownValue(shown, row.key)}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className={styles.never}>{t('help.context.never')}</p>

        {sentId !== null ? (
          <div className={styles.sent} role="status" data-testid="help-sent">
            <CheckCircle2 size={20} strokeWidth={2.2} aria-hidden="true" />
            <span>{t('help.sent', { id: sentId })}</span>
            <Button variant="ghost" size="s" onClick={onShowMine} testId="help-sent-mine">
              {t('help.tab.mine')}
            </Button>
          </div>
        ) : null}
        {refusal !== null ? (
          <div className={styles.refusal} role="alert" data-testid="help-refusal">
            <span>{refusal.message}</span>
            {refusal.retryable ? (
              <Button variant="ghost" size="s" onClick={submit} testId="help-retry">
                {t('help.retry')}
              </Button>
            ) : null}
          </div>
        ) : null}
        <div className={styles.submit}>
          <Button
            block
            variant="primary"
            icon={<Send size={18} strokeWidth={2.4} />}
            disabled={!ready}
            loading={sending}
            loadingLabel={t('help.sending')}
            onClick={submit}
            feedback="confirm"
            testId="help-send"
          >
            {t('help.send')}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
