import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as SupportModule from '../lib/support.ts';
import type { Ticket } from '../lib/support.ts';

const submitTicket = vi.fn();
const fetchMyTickets = vi.fn();

vi.mock('../lib/support.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof SupportModule>();
  return {
    ...actual,
    submitTicket: (...args: unknown[]) => submitTicket(...args) as unknown,
    fetchMyTickets: () => fetchMyTickets() as unknown,
  };
});

const { isUnread, unreadCount, useHelp } = await import('./help.ts');

const shown = {
  version: 'local',
  device: 'phone' as const,
  screen: '844x390',
  place: 'flat',
  lastAction: '',
};

const ticket = (staffEventId: number): Ticket => ({
  id: 4,
  kind: 'bug',
  summary: 'Door stuck',
  detail: '',
  status: 'in_review',
  createdAt: '2026-12-14T10:00:00Z',
  updatedAt: '2026-12-14T10:00:00Z',
  events: [
    {
      id: 1,
      at: '2026-12-14T10:00:00Z',
      kind: 'opened',
      toStatus: 'open',
      note: '',
      byStaff: false,
    },
    ...(staffEventId > 0
      ? [
          {
            id: staffEventId,
            at: '2026-12-14T11:00:00Z',
            kind: 'reply' as const,
            toStatus: null,
            note: 'On it',
            byStaff: true,
          },
        ]
      : []),
  ],
});

describe('useHelp', () => {
  beforeEach(() => {
    submitTicket.mockReset();
    fetchMyTickets.mockReset();
    fetchMyTickets.mockResolvedValue({ ok: true, value: [] });
    useHelp.getState().reset();
    useHelp.getState().edit({ kind: 'bug', summary: 'Door stuck', detail: 'It will not open' });
  });

  it('confirms a send only with the id the database returned, then clears the draft', async () => {
    submitTicket.mockResolvedValue({ ok: true, value: 31 });
    expect(await useHelp.getState().send(shown)).toBe(true);
    expect(useHelp.getState().sentId).toBe(31);
    expect(useHelp.getState().draft.summary).toBe('');
    expect(submitTicket).toHaveBeenCalledWith(expect.objectContaining({ context: shown }));
  });

  it('keeps what was typed when the send fails', async () => {
    submitTicket.mockResolvedValue({ ok: false, refusal: { message: 'x', retryable: true } });
    expect(await useHelp.getState().send(shown)).toBe(false);
    expect(useHelp.getState().sentId).toBeNull();
    expect(useHelp.getState().draft.summary).toBe('Door stuck');
    expect(useHelp.getState().refusal).toEqual({ message: 'x', retryable: true });
  });

  it('sends no context when the player unticks it', async () => {
    submitTicket.mockResolvedValue({ ok: true, value: 2 });
    useHelp.getState().edit({ share: false });
    await useHelp.getState().send(shown);
    expect(submitTicket).toHaveBeenCalledWith(expect.objectContaining({ context: null }));
  });

  it('does not call the server for a draft the database would refuse', async () => {
    useHelp.getState().edit({ summary: 'ab' });
    expect(await useHelp.getState().send(shown)).toBe(false);
    expect(submitTicket).not.toHaveBeenCalled();
  });

  it('marks a staff reply read and counts unread replies', () => {
    const replied = ticket(5);
    const seen0 = useHelp.getState().seen;
    expect(isUnread(replied, seen0)).toBe(true);
    expect(isUnread(ticket(0), seen0)).toBe(false);
    expect(unreadCount({ status: 'ready', list: [replied] }, seen0)).toBe(1);
    useHelp.getState().markRead(replied);
    expect(isUnread(replied, useHelp.getState().seen)).toBe(false);
    expect(isUnread(ticket(8), useHelp.getState().seen)).toBe(true);
  });
});
