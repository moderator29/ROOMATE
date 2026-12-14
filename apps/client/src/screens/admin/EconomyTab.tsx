/**
 * Economy, read only: how many wallets, how much Coin is in them, and the
 * last day's movements by reason. Opening it is logged by the server.
 */

import { formatCoinsFull, t } from '@roomate/content';
import { Panel } from '../../ui/index.ts';
import { fetchEconomy } from '../../lib/staff.ts';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

export function EconomyTab(): React.JSX.Element {
  const { load, reload } = useLoad(fetchEconomy, 'economy');
  return (
    <LoadView load={load} reload={reload}>
      {(economy) => (
        <div className={styles.columns} data-testid="admin-economy">
          <Panel title={t('admin.tab.economy')}>
            <dl className={styles.figures}>
              <div className={styles.figure}>
                <dt>{t('admin.economy.wallets')}</dt>
                <dd>{economy.wallets}</dd>
              </div>
              <div className={styles.figure}>
                <dt>{t('admin.economy.total')}</dt>
                <dd>{formatCoinsFull(economy.totalMinor)}</dd>
              </div>
            </dl>
            <p className={styles.meta}>{t('admin.economy.logged')}</p>
          </Panel>
          <Panel title={t('admin.economy.day')}>
            {economy.lastDay.length === 0 ? (
              <p className={styles.meta}>{t('admin.economy.day.none')}</p>
            ) : (
              <ul className={styles.list}>
                {economy.lastDay.map((row) => (
                  <li key={row.reason} className={styles.line}>
                    <span>{row.reason}</span>
                    <span className={styles.meta}>{row.count}</span>
                    <span className={styles.amount}>{formatCoinsFull(row.sumMinor)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </LoadView>
  );
}
