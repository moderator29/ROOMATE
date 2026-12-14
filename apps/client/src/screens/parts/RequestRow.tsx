/**
 * One request for coins, as a row the player can act on.
 *
 * The same row serves both lists: one somebody sent you, which you pay or
 * decline, and one you sent, which you can take back. Paying goes through
 * `payRequest` in the simulation and nowhere else — this row has no idea how
 * to move money, which is the point.
 */

import { t } from '@roomate/content';
import type { MoneyRequest } from '@roomate/sim';
import { Button } from '../../ui/index.ts';
import { Coins } from './Coins.tsx';
import styles from './requestRow.module.css';

export interface RequestRowProps {
  readonly request: MoneyRequest;
  /** `owed` is one you must answer; `waiting` is one of yours, still out. */
  readonly side: 'owed' | 'waiting';
  readonly onPay?: (() => void) | undefined;
  readonly onDecline?: (() => void) | undefined;
  readonly onCancel?: (() => void) | undefined;
  /** True while this row's own action is in flight. */
  readonly busy?: boolean;
  /** The model's own words, when the last attempt was refused. */
  readonly refusal?: string | null;
}

export function RequestRow({
  request,
  side,
  onPay,
  onDecline,
  onCancel,
  busy = false,
  refusal = null,
}: RequestRowProps): React.JSX.Element {
  const who = side === 'owed' ? request.from : request.to;
  const note =
    request.note.trim() === ''
      ? t('ask.row.nonote')
      : t('ask.row.for', { note: request.note.trim() });

  return (
    <li className={styles.row} data-testid={`request-${String(request.id)}`}>
      <div className={styles.grid}>
        <div className={styles.head}>
          <span className={styles.who}>{who}</span>
          <span className={styles.amount}>
            <Coins amountMinor={request.amountMinor} />
          </span>
          <p className={styles.note}>{note}</p>
          {refusal === null ? null : (
            <p className={styles.refusal} role="alert">
              {refusal}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          {side === 'owed' ? (
            <>
              <Button
                size="s"
                onClick={onPay}
                loading={busy}
                loadingLabel={t('ask.paying')}
                feedback="confirm"
                testId={`pay-${String(request.id)}`}
              >
                {t('ask.pay')}
              </Button>
              <Button
                size="s"
                variant="ghost"
                onClick={onDecline}
                disabled={busy}
                feedback="cancel"
                testId={`decline-${String(request.id)}`}
              >
                {t('ask.decline')}
              </Button>
            </>
          ) : (
            <Button
              size="s"
              variant="ghost"
              onClick={onCancel}
              disabled={busy}
              feedback="cancel"
              testId={`cancel-${String(request.id)}`}
            >
              {t('ask.cancel')}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
