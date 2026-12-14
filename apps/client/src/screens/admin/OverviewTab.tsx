/**
 * What needs attention, from `staff_overview`: tickets in the caller's
 * queue by status, what is open by kind, the oldest open ticket and the
 * number of players. Each figure is a real count.
 */

import { Inbox } from '../../ui/icons/index.ts';
import { TICKET_KINDS, TICKET_STATUSES, t } from '@roomate/content';
import { EmptyState, Panel } from '../../ui/index.ts';
import { fetchOverview } from '../../lib/staff.ts';
import { when } from '../../support/when.ts';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

export function OverviewTab(): React.JSX.Element {
  const { load, reload } = useLoad(fetchOverview, 'overview');
  return (
    <LoadView load={load} reload={reload} lines={4}>
      {(overview) => {
        const openKinds = TICKET_KINDS.filter((kind) => (overview.byKindOpen[kind] ?? 0) > 0);
        return (
          <div className={styles.columns} data-testid="admin-overview">
            <Panel title={t('admin.overview.status')}>
              <dl className={styles.figures}>
                {TICKET_STATUSES.map((status) => (
                  <div key={status} className={styles.figure}>
                    <dt>{t(`help.status.${status}`)}</dt>
                    <dd data-testid={`admin-count-${status}`}>{overview.byStatus[status] ?? 0}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
            <Panel title={t('admin.overview.openByKind')}>
              {openKinds.length === 0 ? (
                <EmptyState
                  icon={<Inbox size={40} strokeWidth={2} />}
                  title={t('admin.queue.empty.title')}
                  line={t('admin.overview.clear')}
                />
              ) : (
                <dl className={styles.figures}>
                  {openKinds.map((kind) => (
                    <div key={kind} className={styles.figure}>
                      <dt>{t(`admin.kind.${kind}`)}</dt>
                      <dd>{overview.byKindOpen[kind] ?? 0}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <dl className={styles.facts}>
                <div>
                  <dt>{t('admin.overview.oldest')}</dt>
                  <dd>
                    {overview.oldestOpenAt === null
                      ? t('admin.overview.oldest.none')
                      : when(overview.oldestOpenAt)}
                  </dd>
                </div>
                <div>
                  <dt>{t('admin.overview.players')}</dt>
                  <dd data-testid="admin-players-count">{overview.players}</dd>
                </div>
              </dl>
            </Panel>
          </div>
        );
      }}
    </LoadView>
  );
}
