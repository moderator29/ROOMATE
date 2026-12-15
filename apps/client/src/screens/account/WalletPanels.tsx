import { Bell, Package, Receipt } from '../../ui/icons/index.ts';
import { formatNumber, t, type CopyId } from '@roomate/content';
import { EmptyState, FailureState, LoadingState, Panel, cx } from '../../ui/index.ts';
import { formatCoin } from '../../lib/coin.ts';
import { useWallet } from '../../lib/wallet.ts';
import styles from './wallet.module.css';

/**
 * The player's real wallet, drawn four ways: the balance, the ledger, the
 * post and what they own.
 *
 * Every number on these panels came off the server. Nothing here is
 * predicted, rounded or worked out: a balance is `wallets.balance_minor` as
 * the last audited function left it, and a ledger line is a row that will
 * never be edited. That is why the ledger shows no "pending" anything —
 * money has either moved or it has not.
 *
 * The humour on these panels lives in the empty states and nowhere else.
 */

/** Which copy line names a ledger reason. An unknown reason is an adjustment. */
function reasonLabel(reason: string): string {
  const known: Readonly<Record<string, CopyId>> = {
    bonus: 'wallet.ledger.reason.bonus',
    purchase: 'wallet.ledger.reason.purchase',
    sale: 'wallet.ledger.reason.sale',
    gift_sent: 'wallet.ledger.reason.gift_sent',
    gift_received: 'wallet.ledger.reason.gift_received',
  };
  return t(known[reason] ?? 'wallet.ledger.reason.other');
}

/** The balance, and the retry if it could not be read. */
export function BalancePanel(): React.JSX.Element {
  const phase = useWallet((s) => s.phase);
  const balanceMinor = useWallet((s) => s.balanceMinor);
  const refusal = useWallet((s) => s.refusal);
  const load = useWallet((s) => s.load);

  return (
    <Panel title={t('wallet.heading')} tone="gold" testId="wallet-panel">
      {phase === 'failed' ? (
        <FailureState
          title={t('wallet.failed')}
          line={refusal?.message ?? t('account.error.generic')}
          retryLabel={t('account.retry')}
          onRetry={() => {
            void load();
          }}
          testId="wallet-failed"
        />
      ) : balanceMinor === null ? (
        <LoadingState title={t('wallet.loading')} size={26} testId="wallet-loading" />
      ) : (
        <div className={styles.balance}>
          <span className={styles.balanceLabel}>{t('wallet.balance.label')}</span>
          <span className={styles.balanceRow}>
            <img src="/brand/coin.svg" alt="" width={28} height={28} />
            <span className={styles.balanceValue} data-testid="wallet-balance">
              {formatCoin(balanceMinor)}
            </span>
          </span>
        </div>
      )}
    </Panel>
  );
}

/** Every Coin in and out, newest first. History, never edited. */
export function LedgerPanel(): React.JSX.Element {
  const ledger = useWallet((s) => s.ledger);

  return (
    <Panel title={t('wallet.ledger.heading')} testId="ledger-panel">
      {ledger.length === 0 ? (
        <EmptyState
          icon={<Receipt size={36} strokeWidth={2} />}
          title={t('wallet.ledger.empty.title')}
          line={t('wallet.ledger.empty.line')}
          testId="ledger-empty"
        />
      ) : (
        <>
          <p className={styles.quiet}>{t('wallet.ledger.order')}</p>
          <ul className={styles.list}>
            {ledger.map((line) => {
              const out = line.amountMinor < 0;
              return (
                <li key={line.id} className={styles.row} data-testid={`ledger-${String(line.id)}`}>
                  <span className={styles.rowName}>{reasonLabel(line.reason)}</span>
                  <span className={cx(styles.amount, out ? styles.out : styles.in)}>
                    {out
                      ? t('wallet.ledger.out', {
                          amount: formatCoin(Math.abs(line.amountMinor)),
                        })
                      : t('wallet.ledger.in', { amount: formatCoin(line.amountMinor) })}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}

/** The post: what the game has told this player, newest first. */
export function PostPanel(): React.JSX.Element {
  const notices = useWallet((s) => s.notices);

  return (
    <Panel title={t('wallet.post.heading')} testId="post-panel">
      {notices.length === 0 ? (
        <EmptyState
          icon={<Bell size={36} strokeWidth={2} />}
          title={t('wallet.post.empty.title')}
          line={t('wallet.post.empty.line')}
          testId="post-empty"
        />
      ) : (
        <ul className={styles.list}>
          {notices.map((notice) => (
            <li
              key={notice.id}
              className={cx(styles.notice, notice.weight === 'milestone' && styles.milestone)}
              data-testid={`post-${notice.kind}`}
            >
              <span className={styles.noticeTitle}>{notice.title}</span>
              {notice.body === '' ? null : <span className={styles.quiet}>{notice.body}</span>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** What the player owns on the server, by name, with how many. */
export function HoldingsPanel(): React.JSX.Element {
  const holdings = useWallet((s) => s.holdings);
  const catalogue = useWallet((s) => s.catalogue);
  const lines = Object.entries(holdings).filter(([, count]) => count > 0);

  return (
    <Panel title={t('wallet.things.heading')} testId="holdings-panel">
      {lines.length === 0 ? (
        <EmptyState
          icon={<Package size={36} strokeWidth={2} />}
          title={t('wallet.things.empty.title')}
          line={t('wallet.things.empty.line')}
          testId="holdings-empty"
        />
      ) : (
        <ul className={styles.list}>
          {lines.map(([itemId, count]) => (
            <li key={itemId} className={styles.row} data-testid={`holding-${itemId}`}>
              <span className={styles.rowName}>
                {catalogue.find((item) => item.id === itemId)?.name ?? itemId}
              </span>
              <span className={styles.quiet}>
                {t('wallet.things.count', { count: formatNumber(count) })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
