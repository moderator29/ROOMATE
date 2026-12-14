/**
 * The audit log, newest first: when, which role, what, on what, and the
 * before and after. Read only; nobody can edit or delete a line of it.
 */

import { useState } from 'react';
import { STAFF_ROLES, t, type StaffRoleId } from '@roomate/content';
import { Button, Panel } from '../../ui/index.ts';
import { fetchAudit, type AuditEntry } from '../../lib/staff.ts';
import { when } from '../../support/when.ts';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

/** A before or after as one short line: `role: admin`, never raw JSON braces. */
export function describeChange(value: unknown): string {
  if (value === null || value === undefined || typeof value !== 'object') return '';
  return Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => `${key}: ${typeof item === 'string' ? item : JSON.stringify(item)}`)
    .join(', ');
}

function isRole(value: string): value is StaffRoleId {
  return (STAFF_ROLES as readonly string[]).includes(value);
}

/** The role that acted, named; a role since removed from the list shows as written. */
function roleLabel(role: string): string {
  return isRole(role) ? t(`admin.role.${role}`) : role;
}

function AuditRow({ entry }: { readonly entry: AuditEntry }): React.JSX.Element {
  const before = describeChange(entry.before);
  const after = describeChange(entry.after);
  return (
    <li className={styles.audit} data-testid={`admin-audit-${String(entry.id)}`}>
      <span className={styles.eventHead}>
        <span className={styles.rowTitle}>{entry.action}</span>
        <span className={styles.meta}>{when(entry.at)}</span>
      </span>
      <span className={styles.meta}>
        {roleLabel(entry.actorRole)} · {entry.targetKind} {entry.targetId}
      </span>
      {before === '' && after === '' ? null : (
        <span className={styles.body}>
          {before === '' ? '' : `${before} → `}
          {after}
        </span>
      )}
    </li>
  );
}

export function AuditTab(): React.JSX.Element {
  const { load, reload } = useLoad(() => fetchAudit(null), 'audit');
  const [older, setOlder] = useState<readonly AuditEntry[]>([]);
  const [more, setMore] = useState<'idle' | 'loading' | 'end'>('idle');

  return (
    <Panel title={t('admin.tab.audit')} testId="admin-audit">
      <LoadView load={load} reload={reload} lines={5}>
        {(first) => {
          const entries = [...first, ...older];
          if (entries.length === 0) return <p className={styles.meta}>{t('admin.audit.empty')}</p>;
          const oldest = entries[entries.length - 1]?.id ?? null;
          return (
            <>
              <ol className={styles.list}>
                {entries.map((entry) => (
                  <AuditRow key={entry.id} entry={entry} />
                ))}
              </ol>
              {more === 'end' || first.length === 0 ? null : (
                <Button
                  variant="ghost"
                  loading={more === 'loading'}
                  loadingLabel={t('admin.loading')}
                  onClick={() => {
                    setMore('loading');
                    void fetchAudit(oldest).then((page) => {
                      if (!page.ok) {
                        setMore('idle');
                        return;
                      }
                      setOlder((was) => [...was, ...page.value]);
                      setMore(page.value.length === 0 ? 'end' : 'idle');
                    });
                  }}
                  testId="admin-audit-more"
                >
                  {t('admin.audit.more')}
                </Button>
              )}
            </>
          );
        }}
      </LoadView>
    </Panel>
  );
}
