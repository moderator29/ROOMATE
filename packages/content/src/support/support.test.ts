import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHELL_COPY } from '../copy.js';
import {
  STAFF_PERMISSIONS,
  STAFF_ROLES,
  SUPPORT_LIMITS,
  TICKET_KINDS,
  TICKET_STATUSES,
} from './support.js';
import { SUPPORT_COPY } from './copy.js';

const migrations = new URL('../../../../supabase/migrations/', import.meta.url);
const support = readFileSync(
  new URL('20261214170000_roomate_support_and_staff.sql', migrations),
  'utf8',
);
const copilotControls = readFileSync(
  new URL('20261214190000_roomate_copilot_controls.sql', migrations),
  'utf8',
);
const staffScreens = readFileSync(
  new URL('20261215010000_roomate_staff_screens.sql', migrations),
  'utf8',
);

/** The quoted words inside the first `in (...)` after `marker`. */
function listAfter(sql: string, marker: string): string[] {
  const from = sql.indexOf(marker);
  expect(from, marker).toBeGreaterThanOrEqual(0);
  const open = sql.indexOf('(', sql.indexOf(' in', from));
  const close = sql.indexOf(')', open);
  return [...sql.slice(open, close).matchAll(/'([a-z_]+)'/g)].map((m) => m[1] ?? '');
}

describe('support content matches the database', () => {
  it('has the same ticket kinds, statuses and roles', () => {
    expect(listAfter(support, 'constraint support_tickets_kind_known')).toEqual([...TICKET_KINDS]);
    expect(listAfter(support, 'constraint support_tickets_status_known')).toEqual([
      ...TICKET_STATUSES,
    ]);
    expect(listAfter(support, 'constraint staff_members_role_known')).toEqual([...STAFF_ROLES]);
  });

  it('has the same permissions staff_me answers', () => {
    const from = staffScreens.indexOf('from unnest(array[');
    const list = staffScreens.slice(from, staffScreens.indexOf(']', from));
    expect([...list.matchAll(/'([a-z_.]+)'/g)].map((m) => m[1])).toEqual([...STAFF_PERMISSIONS]);
  });

  it('has the same limits', () => {
    expect(support).toContain(
      `char_length(summary) between ${String(SUPPORT_LIMITS.summaryMin)} and ${String(SUPPORT_LIMITS.summaryMax)}`,
    );
    expect(support).toContain(`char_length(detail) <= ${String(SUPPORT_LIMITS.detailMax)}`);
    expect(support).toContain(`>= ${String(SUPPORT_LIMITS.perHour)} then`);
    expect(support).toContain(`char_length(v_note) > ${String(SUPPORT_LIMITS.noteMax)}`);
    expect(copilotControls).toContain(
      `char_length(v_reason) not between ${String(SUPPORT_LIMITS.reasonMin)} and ${String(SUPPORT_LIMITS.reasonMax)}`,
    );
  });
});

describe('support copy', () => {
  it('names every kind, status and role', () => {
    const ids = Object.keys(SHELL_COPY);
    for (const kind of TICKET_KINDS) {
      expect(ids).toContain(`help.kind.${kind}`);
      expect(ids).toContain(`admin.kind.${kind}`);
    }
    for (const status of TICKET_STATUSES) expect(ids).toContain(`help.status.${status}`);
    for (const role of STAFF_ROLES) expect(ids).toContain(`admin.role.${role}`);
  });

  it('keeps every line to twelve words, with no emoji', () => {
    for (const [id, line] of Object.entries(SUPPORT_COPY)) {
      expect(line.split(/\s+/).length, id).toBeLessThanOrEqual(12);
      expect(/\p{Extended_Pictographic}/u.test(line), id).toBe(false);
    }
  });
});
