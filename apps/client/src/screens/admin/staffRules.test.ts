/**
 * The client's copy of who may hand out which role must say what the
 * database says, or the panel offers a grant the server then refuses.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STAFF_ROLES } from '@roomate/content';
import { rolesManagedBy } from './GrantRole.tsx';
import { describeChange } from './AuditTab.tsx';

const migration = readFileSync(
  new URL(
    '../../../../../supabase/migrations/20261214170000_roomate_support_and_staff.sql',
    import.meta.url,
  ),
  'utf8',
);

describe('rolesManagedBy', () => {
  it('matches staff_role_manages in the migration', () => {
    const start = migration.indexOf('function public.staff_role_manages');
    const body = migration.slice(start, migration.indexOf('$$;', start));
    const rules = new Map<string, string[]>();
    for (const match of body.matchAll(/when '([a-z_]+)' then\s+p_target in \(([^)]*)\)/g)) {
      const role = match[1] ?? '';
      const targets = [...(match[2] ?? '').matchAll(/'([a-z_]+)'/g)].map((t) => t[1] ?? '');
      rules.set(role, targets);
    }
    expect(rules.size).toBe(2);
    for (const role of STAFF_ROLES) {
      expect(rolesManagedBy(role)).toEqual(rules.get(role) ?? []);
    }
  });
});

describe('describeChange', () => {
  it('writes a change as one plain line', () => {
    expect(describeChange({ role: 'admin' })).toBe('role: admin');
    expect(describeChange({ enabled: false, reason: 'spam' })).toBe('enabled: false, reason: spam');
  });

  it('writes nothing for an empty side', () => {
    expect(describeChange(null)).toBe('');
    expect(describeChange('text')).toBe('');
  });
});
