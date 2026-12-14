/**
 * Give a player a role. Only the roles the caller may hand out are offered
 * (`staff_role_manages`: an administrator gives the roles below them, a super
 * administrator gives any); the server refuses the rest regardless. The
 * grant asks first, names the person and the role, and is logged.
 */

import { useState } from 'react';
import { STAFF_ROLES, t, type StaffRoleId } from '@roomate/content';
import { Button, Chip, Modal } from '../../ui/index.ts';
import type { Refusal } from '../../lib/messages.ts';
import { grantRole, type StaffMe } from '../../lib/staff.ts';
import { useToasts } from '../../state/toasts.ts';
import styles from './admin.module.css';

/** The roles a role may hand out, as the database's `staff_role_manages` says. */
export function rolesManagedBy(role: StaffRoleId): readonly StaffRoleId[] {
  if (role === 'super_admin') return STAFF_ROLES;
  if (role === 'admin') return ['moderator', 'support', 'community_manager'];
  return [];
}

interface GrantRoleProps {
  readonly me: StaffMe;
  readonly userId: string;
  readonly name: string;
  readonly onGranted?: () => void;
}

export function GrantRole({ me, userId, name, onGranted }: GrantRoleProps): React.JSX.Element {
  const toast = useToasts((s) => s.push);
  const roles = rolesManagedBy(me.role);
  const [role, setRole] = useState<StaffRoleId | null>(null);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const grant = async (): Promise<void> => {
    if (role === null) return;
    setAsking(false);
    setSaving(true);
    const done = await grantRole(userId, role);
    setSaving(false);
    if (!done.ok) {
      setRefusal(done.refusal);
      return;
    }
    setRefusal(null);
    toast(t('admin.staff.done.grant', { name, role: t(`admin.role.${role}`) }), 'success');
    onGranted?.();
  };

  return (
    <section className={styles.section} data-testid="admin-grant">
      <h3 className={styles.subhead}>{t('admin.staff.grant.title', { name })}</h3>
      <div className={styles.chips}>
        {roles.map((item) => (
          <Chip
            key={item}
            selected={role === item}
            onClick={() => {
              setRole(item);
              setRefusal(null);
            }}
            testId={`admin-grant-${item}`}
          >
            {t(`admin.role.${item}`)}
          </Chip>
        ))}
      </div>
      {refusal === null ? null : (
        <p className={styles.refusal} role="alert">
          {refusal.message}
        </p>
      )}
      <Button
        variant="secondary"
        disabled={role === null}
        loading={saving}
        loadingLabel={t('admin.loading')}
        onClick={() => {
          setAsking(true);
        }}
        testId="admin-grant-go"
      >
        {t('admin.staff.grant.go')}
      </Button>
      <Modal
        open={asking}
        title={t('admin.staff.confirm.grant', {
          name,
          role: role === null ? '' : t(`admin.role.${role}`),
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
                void grant();
              }}
              testId="admin-grant-confirm"
            >
              {t('admin.staff.grant.go')}
            </Button>
          </>
        }
      >
        <p className={styles.body}>{t('admin.staff.confirm.line')}</p>
      </Modal>
    </section>
  );
}
