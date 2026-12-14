import { describe, expect, it } from 'vitest';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  buyTicketIntentSchema,
  clientMessageSchemas,
  ticketBoughtSchema,
  ticketRefusedSchema,
} from './protocol.js';

describe('buying a ticket for a night out', () => {
  it('takes a night id and a request id, and nothing else', () => {
    const parsed = buyTicketIntentSchema.safeParse({ eventId: 'headliner:9', requestId: 't-1' });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).toEqual({ eventId: 'headliner:9', requestId: 't-1' });
  });

  it('drops a price the client put on the wire', () => {
    const parsed = buyTicketIntentSchema.safeParse({
      eventId: 'big-room:1',
      requestId: 't-2',
      priceMinor: 1,
      paidMinor: 1,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(Object.keys(parsed.data).sort()).toEqual(['eventId', 'requestId']);
  });

  it('refuses ids that are not a series and a day', () => {
    for (const eventId of [
      '',
      'headliner',
      'headliner:',
      ':4',
      'Headliner:4',
      'headliner:-4',
      'headliner:1e3',
      'headliner:1234567',
      '../x:1',
      `${'a'.repeat(50)}:1`,
      'head liner:4',
    ]) {
      expect(buyTicketIntentSchema.safeParse({ eventId, requestId: 'r' }).success).toBe(false);
    }
    expect(buyTicketIntentSchema.safeParse({ eventId: 'headliner:9', requestId: '' }).success).toBe(
      false,
    );
    expect(
      buyTicketIntentSchema.safeParse({ eventId: 'headliner:9', requestId: 'r'.repeat(65) })
        .success,
    ).toBe(false);
    expect(buyTicketIntentSchema.safeParse({ eventId: 9, requestId: 'r' }).success).toBe(false);
  });

  it('is registered under its message name, with both answers', () => {
    expect(clientMessageSchemas[CLIENT_MESSAGE.buyTicket]).toBe(buyTicketIntentSchema);
    expect(SERVER_MESSAGE.ticketBought).toBe('ticketBought');
    expect(SERVER_MESSAGE.ticketRefused).toBe('ticketRefused');
  });

  it('answers carry whole, non-negative amounts and a known refusal', () => {
    expect(
      ticketBoughtSchema.safeParse({
        requestId: 'r',
        eventId: 'big-room:1',
        paidMinor: 3200,
        leftMinor: 0,
      }).success,
    ).toBe(true);
    expect(
      ticketBoughtSchema.safeParse({
        requestId: 'r',
        eventId: 'big-room:1',
        paidMinor: 1.5,
        leftMinor: 0,
      }).success,
    ).toBe(false);
    const refused = {
      requestId: 'r',
      eventId: 'x:1',
      code: 'short',
      reason: 'Not enough',
      shortByMinor: 600,
    };
    expect(ticketRefusedSchema.safeParse(refused).success).toBe(true);
    expect(ticketRefusedSchema.safeParse({ ...refused, code: 'free' }).success).toBe(false);
  });
});
