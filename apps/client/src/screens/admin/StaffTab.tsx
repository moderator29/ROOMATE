/**
 * The team: everyone with a role, highest first. A member the caller may
 * manage can be removed, after a confirmation that names them; the server
 * refuses the rest, keeps one super administrator, and logs every change.
 * Roles are given from the Players tab, where a person is found by name.
 */

import { useState } from 'react';
import { t } from '@roomate/content';
import { Badge, Button, Modal, Panel } from '../../ui/index.ts';
import type { Refusal } from '../../lib/messages.ts';
import { fetchStaff, revokeRole, type StaffMe, type StaffMember } from '../../lib/staff.ts';
import { useToasts } from '../../state/toasts.ts';
import { onDay } from '../../support/when.ts';
import { rolesManagedBy } from './GrantRole.tsx';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import styles from './admin.module.css';

function nameOf(member: StaffMember): string {
  if (member.displayName !== '') return member.displayName;
  return member.handle ?? t('admin.staff.unnamed');
}

export function StaffTab({ me }: { readonly me: StaffMe }): React.JSX.Element {
  const toast = useToasts((s) => s.push);
  const { load, reload } = useLoad(fetchStaff, 'staff');
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const manages = rolesManagedBy(me.role);

  const remove = async (): Promise<void> => {
    if (removing === null) return;
    const member = removing;
    setRemoving(null);
    setBusy(true);
    const done = await revokeRole(member.userId);
    setBusy(false);
    if (!done.ok) {
      setRefusal(done.refusal);
      return;
    }
    setRefusal(null);
    toast(t('admin.staff.done.revoke', { name: nameOf(member) }), 'success');
    reload();
  };

  return (
    <Panel title={t('admin.staff.heading')} testId="admin-staff">
      {refusal === null ? null : (
        <p className={styles.refusal} role="alert" data-testid="admin-staff-refusal">
          {refusal.message}
        </p>
      )}
      <LoadView load={load} reload={reload}>
        {(members) => (
          <ul className={styles.list}>
            {members.map((member) => (
              <li key={member.userId} className={styles.line}>
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{nameOf(member)}</span>
                  <span className={styles.rowMeta}>
                    {member.handle === null ? '' : `@${member.handle} · `}
                    {onDay(member.grantedAt)}
                  </span>
                </span>
                <Badge tone="quiet">{t(`admin.role.${member.role}`)}</Badge>
                {manages.includes(member.role) ? (
                  <Button
                    variant="ghost"
                    size="s"
                    disabled={busy}
                    onClick={() => {
                      setRemoving(member);
                    }}
                    testId={`admin-staff-remove-${member.userId}`}
                  >
                    {t('admin.staff.remove')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </LoadView>
      <Modal
        open={removing !== null}
        title={t('admin.staff.confirm.revoke', {
          name: removing === null ? '' : nameOf(removing),
        })}
        onClose={() => {
          setRemoving(null);
        }}
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setRemoving(null);
              }}
            >
              {t('admin.confirm.keep')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void remove();
              }}
              testId="admin-staff-confirm"
            >
              {t('admin.staff.remove')}
            </Button>
          </>
        }
      >
        <p className={styles.body}>{t('admin.staff.confirm.line')}</p>
      </Modal>
    </Panel>
  );
}
