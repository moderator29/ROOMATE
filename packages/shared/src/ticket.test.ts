import { describe, expect, it } from 'vitest';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  buyTicketIntentSchema,
  clientMessageSchemas,
  drinkRefusedSchema,
  drinkServedSchema,
  enterVenueIntentSchema,
  orderDrinkIntentSchema,
  ticketBoughtSchema,
  venueEnteredSchema,
  venueRefusedSchema,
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

describe('the door and the bar on the wire', () => {
  it('takes names, a request id and what is worn, and drops a price', () => {
    const door = enterVenueIntentSchema.safeParse({
      venueId: 'deep-end',
      requestId: 'd1',
      wearing: ['denim-shirt'],
      priceMinor: 0,
    });
    expect(door.success).toBe(true);
    if (door.success)
      expect(Object.keys(door.data).sort()).toEqual(['requestId', 'venueId', 'wearing']);
    const drink = orderDrinkIntentSchema.safeParse({
      venueId: 'deep-end',
      lineId: 'deep-end-cooler',
      requestId: 'b1',
      priceMinor: 1,
    });
    expect(drink.success).toBe(true);
    if (drink.success)
      expect(Object.keys(drink.data).sort()).toEqual(['lineId', 'requestId', 'venueId']);
  });

  it('refuses malformed names, too many garments and odd ids', () => {
    for (const venueId of ['', 'Deep End', '../x', 'a'.repeat(40)]) {
      expect(
        enterVenueIntentSchema.safeParse({ venueId, requestId: 'r', wearing: [] }).success,
      ).toBe(false);
    }
    expect(
      enterVenueIntentSchema.safeParse({
        venueId: 'deep-end',
        requestId: 'r',
        wearing: Array.from({ length: 17 }, () => 'hat'),
      }).success,
    ).toBe(false);
    expect(
      enterVenueIntentSchema.safeParse({ venueId: 'deep-end', requestId: 'r', wearing: ['<b>'] })
        .success,
    ).toBe(false);
    expect(
      orderDrinkIntentSchema.safeParse({ venueId: 'deep-end', lineId: 'X', requestId: 'r' })
        .success,
    ).toBe(false);
  });

  it('is registered, with known refusal codes on the answers', () => {
    expect(clientMessageSchemas[CLIENT_MESSAGE.enterVenue]).toBe(enterVenueIntentSchema);
    expect(clientMessageSchemas[CLIENT_MESSAGE.orderDrink]).toBe(orderDrinkIntentSchema);
    expect(
      venueRefusedSchema.safeParse({
        requestId: 'r',
        venueId: 'v',
        code: 'sleepwear',
        line: 'x',
        shortByMinor: 0,
      }).success,
    ).toBe(true);
    expect(
      drinkRefusedSchema.safeParse({
        requestId: 'r',
        venueId: 'v',
        lineId: 'l',
        code: 'free',
        reason: 'x',
        shortByMinor: 0,
      }).success,
    ).toBe(false);
    expect(
      drinkServedSchema.safeParse({
        requestId: 'r',
        venueId: 'v',
        lineId: 'l',
        paidMinor: 1.5,
        leftMinor: 0,
      }).success,
    ).toBe(false);
    expect(
      venueEnteredSchema.safeParse({
        requestId: 'r',
        venueId: 'v',
        line: 'x',
        paidMinor: 4000,
        leftMinor: 0,
      }).success,
    ).toBe(true);
  });
});
