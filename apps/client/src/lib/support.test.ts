import { describe, expect, it } from 'vitest';
import { SUPPORT_LIMITS, t } from '@roomate/content';
import { draftReady, newestStaffEvent, submitRefusal, ticketFrom } from './support.ts';

const draft = { kind: 'bug' as const, summary: 'Door stuck', detail: '', context: null };

describe('submitRefusal', () => {
  it('reads a dropped connection as a network failure worth retrying', () => {
    expect(submitRefusal({ message: 'TypeError: Failed to fetch' })).toEqual({
      message: t('help.error.network'),
      retryable: true,
    });
  });

  it('names the hourly guard and does not offer a retry', () => {
    expect(submitRefusal({ code: 'P0001', hint: 'rate', message: 'too many' })).toEqual({
      message: t('help.error.rate'),
      retryable: false,
    });
  });

  it('tells a signed-out player to sign in', () => {
    expect(submitRefusal({ code: '42501' }).message).toBe(t('help.error.signedout'));
  });

  it('explains a summary the database found too short', () => {
    expect(submitRefusal({ code: '22023', message: 'summary length' }).message).toBe(
      t('help.error.short'),
    );
  });

  it('falls back to a plain line with a retry', () => {
    expect(submitRefusal({ code: 'XX000', message: 'boom' })).toEqual({
      message: t('help.error.generic'),
      retryable: true,
    });
  });
});

describe('draftReady', () => {
  it('matches the database limits on the summary, trimmed', () => {
    expect(draftReady({ ...draft, summary: 'ab' })).toBe(false);
    expect(draftReady({ ...draft, summary: '  ab  ' })).toBe(false);
    expect(draftReady({ ...draft, summary: 'abc' })).toBe(true);
    expect(draftReady({ ...draft, summary: 'a'.repeat(SUPPORT_LIMITS.summaryMax) })).toBe(true);
    expect(draftReady({ ...draft, summary: 'a'.repeat(SUPPORT_LIMITS.summaryMax + 1) })).toBe(
      false,
    );
  });

  it('refuses a detail past the limit', () => {
    expect(draftReady({ ...draft, detail: 'a'.repeat(SUPPORT_LIMITS.detailMax + 1) })).toBe(false);
  });
});

describe('ticketFrom', () => {
  const row = {
    id: 7,
    kind: 'bug' as const,
    summary: 'Door stuck',
    detail: '',
    status: 'in_review' as const,
    created_at: '2026-12-14T10:00:00Z',
    updated_at: '2026-12-14T11:00:00Z',
  };
  const event = (id: number, ticket: number, byStaff: boolean) => ({
    id,
    ticket_id: ticket,
    at: '2026-12-14T10:00:00Z',
    kind: byStaff ? ('reply' as const) : ('opened' as const),
    to_status: null,
    note: '',
    by_staff: byStaff,
  });

  it('keeps only its own events, oldest first', () => {
    const ticket = ticketFrom(row, [event(9, 7, true), event(3, 7, false), event(5, 8, true)]);
    expect(ticket.events.map((e) => e.id)).toEqual([3, 9]);
    expect(ticket.createdAt).toBe(row.created_at);
  });

  it('measures unread by the newest staff event only', () => {
    expect(newestStaffEvent(ticketFrom(row, [event(3, 7, false)]))).toBe(0);
    expect(newestStaffEvent(ticketFrom(row, [event(3, 7, false), event(9, 7, true)]))).toBe(9);
  });
});
