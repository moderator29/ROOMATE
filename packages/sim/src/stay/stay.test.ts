import { describe, expect, it } from 'vitest';
import {
  OVERNIGHT_AREAS,
  OVERNIGHT_GUESTS,
  OVERNIGHT_LOBBY,
  OVERNIGHT_PRIVATE_PLACES,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
  OVERNIGHT_STAFF,
  STAY,
  THE_OVERNIGHT,
  coins,
} from '@roomate/content';
import { ledgerBalances, openWallet, type WalletClock } from '../economy/wallet.js';
import { pourAtHotelBar, barOpen } from './bar.js';
import { checkIn, keyOpens, quoteRoom, stayEndsAt, type HotelStay } from './desk.js';
import { areaLoad, fillPlace, withinHours } from './occupancy.js';

const at = (day: number, hour: number, minute = 0): WalletClock => ({
  day,
  minuteOfDay: hour * 60 + minute,
});
const DOUBLE = THE_OVERNIGHT.rooms.find((room) => room.id === 'double');
const NIGHT = DOUBLE?.nightMinor ?? 0;

function base(balance: number, when = at(3, 16)) {
  return {
    wallet: openWallet('scrapper', balance),
    stays: [] as readonly HotelStay[],
    hotelStays: [] as readonly HotelStay[],
    hotelId: 'the-overnight',
    roomType: 'double',
    nights: 1,
    at: when,
    requestId: 'r1',
  };
}

describe('checking in at the Overnight', () => {
  it('charges exactly the night price, and only after the stay is made', () => {
    const done = checkIn(base(coins(1250)));
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.wallet.balanceMinor).toBe(coins(1250) - NIGHT);
    expect(done.stay.paidMinor).toBe(NIGHT);
    expect(done.stay.roomNumber).toBe('904');
    expect(done.stays).toHaveLength(1);
    expect(ledgerBalances(done.wallet)).toBe(true);
  });

  it('changes nothing when the purse is short, and says by how much', () => {
    const input = base(NIGHT - 100);
    const done = checkIn(input);
    expect(done.ok).toBe(false);
    if (done.ok) return;
    expect(done.code).toBe('short');
    expect(done.shortMinor).toBe(100);
    expect(input.wallet.balanceMinor).toBe(NIGHT - 100);
  });

  it('charges a double tap once', () => {
    const first = checkIn(base(coins(1250)));
    if (!first.ok) throw new Error('first check-in refused');
    const again = checkIn({ ...base(coins(1250)), wallet: first.wallet, stays: first.stays });
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.repeat).toBe(true);
    expect(again.wallet.balanceMinor).toBe(first.wallet.balanceMinor);
    expect(again.stays).toHaveLength(1);
  });

  it('adds the early fee before the check-in hour, and none after', () => {
    const early = quoteRoom('the-overnight', 'double', 2, at(3, 12));
    const late = quoteRoom('the-overnight', 'double', 2, at(3, STAY.checkInHour));
    expect(early.ok && early.quote.totalMinor).toBe(NIGHT * 2 + STAY.earlyCheckInMinor);
    expect(late.ok && late.quote.totalMinor).toBe(NIGHT * 2);
  });

  it('refuses nights outside the range, a room with none built, and a second stay', () => {
    expect(checkIn({ ...base(coins(9000)), nights: 0 }).ok).toBe(false);
    expect(checkIn({ ...base(coins(9000)), nights: STAY.maxNights + 1 }).ok).toBe(false);
    const suite = checkIn({ ...base(coins(9000)), roomType: 'corner-suite' });
    expect(!suite.ok && suite.code).toBe('no-rooms');
    const first = checkIn(base(coins(9000)));
    if (!first.ok) throw new Error('refused');
    const second = checkIn({
      ...base(coins(9000)),
      wallet: first.wallet,
      stays: first.stays,
      requestId: 'r2',
    });
    expect(!second.ok && second.code).toBe('already-staying');
  });

  it('never sells a room somebody else is in', () => {
    const someone = checkIn({ ...base(coins(9000)), requestId: 'other' });
    if (!someone.ok) throw new Error('refused');
    const me = checkIn({ ...base(coins(9000)), hotelStays: someone.stays });
    expect(!me.ok && me.code).toBe('no-rooms');
  });
});

describe('the key card', () => {
  const made = checkIn({ ...base(coins(2000)), nights: 2 });
  if (!made.ok) throw new Error('refused');
  const stays = made.stays;

  it('opens its own door during the stay', () => {
    expect(keyOpens(stays, 'the-overnight', '904', at(3, 17))).toBe(true);
    expect(keyOpens(stays, 'the-overnight', '904', at(5, 10, 59))).toBe(true);
  });

  it('opens no other door, and nothing after checkout', () => {
    expect(keyOpens(stays, 'the-overnight', '906', at(3, 17))).toBe(false);
    expect(keyOpens(stays, 'the-overnight', '904', at(5, STAY.checkOutHour))).toBe(false);
    expect(stayEndsAt(made.stay)).toBe(5 * 1440 + STAY.checkOutHour * 60);
  });

  it('opens nothing with no stay at all', () => {
    expect(keyOpens([], 'the-overnight', '904', at(3, 17))).toBe(false);
  });
});

describe('the roof bar', () => {
  const order = (itemId: string, when: WalletClock, served: readonly string[] = []) =>
    pourAtHotelBar({
      wallet: openWallet('scrapper', coins(100)),
      hotelId: 'the-overnight',
      itemId,
      at: when,
      requestId: 'b1',
      served,
    });

  it('charges the menu price exactly', () => {
    const item = THE_OVERNIGHT.bar[0];
    if (item === undefined) throw new Error('no menu');
    const done = order(item.id, at(3, 20));
    expect(done.ok && done.paidMinor).toBe(item.priceMinor);
    expect(done.ok && done.wallet.balanceMinor).toBe(coins(100) - item.priceMinor);
  });

  it('is shut in the morning, open past midnight, and pours a repeat once', () => {
    expect(barOpen(9 * 60)).toBe(false);
    expect(barOpen(23 * 60)).toBe(true);
    expect(barOpen(30)).toBe(true);
    expect(order('the-overnight-room-tea', at(3, 9)).ok).toBe(false);
    const repeat = order('the-overnight-room-tea', at(3, 20), ['b1']);
    expect(repeat.ok && repeat.paidMinor).toBe(0);
    expect(order('nothing-real', at(3, 20)).ok).toBe(false);
  });
});

describe('people in the Overnight', () => {
  const fill = (place: string, hour: number) =>
    fillPlace({
      place,
      hour,
      areas: OVERNIGHT_AREAS,
      staff: OVERNIGHT_STAFF,
      slots: OVERNIGHT_GUESTS,
      privatePlaces: OVERNIGHT_PRIVATE_PLACES,
    });

  it('never puts more guests in an area than its cap, at any hour', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      for (const area of OVERNIGHT_AREAS) {
        const crowd = fill(area.place, hour);
        const here = crowd.guests.filter((guest) => guest.area === area.id).length;
        expect(here, `${area.id} at ${String(hour)}`).toBeLessThanOrEqual(area.cap);
        expect(here).toBe(Math.min(areaLoad(area, hour), here));
      }
    }
  });

  it('puts staff in before any guest, and no guest where nobody is on duty', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      for (const place of [OVERNIGHT_LOBBY, OVERNIGHT_ROOF]) {
        const crowd = fill(place, hour);
        if (crowd.guests.length > 0) expect(crowd.staff.length).toBeGreaterThan(0);
      }
    }
    expect(fill(OVERNIGHT_ROOF, 5).staff).toHaveLength(0);
    expect(fill(OVERNIGHT_ROOF, 5).guests).toHaveLength(0);
  });

  it('seats every guest before standing anybody', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const crowd = fill(OVERNIGHT_LOBBY, hour);
      const firstStanding = crowd.guests.findIndex((guest) => guest.spot.kind === 'stand');
      if (firstStanding === -1) continue;
      const lobbySeats = OVERNIGHT_GUESTS.filter(
        (slot) => slot.area === 'lobby' && slot.spot.kind !== 'stand',
      ).length;
      const seatedLobby = crowd.guests.filter(
        (guest) => guest.area === 'lobby' && guest.spot.kind !== 'stand',
      ).length;
      expect(seatedLobby).toBe(lobbySeats);
    }
  });

  it('fills the pool at two in the afternoon and leaves the room to the player', () => {
    const swimming = fill(OVERNIGHT_ROOF, 14).guests.filter((guest) => guest.spot.kind === 'swim');
    expect(swimming.length).toBeGreaterThanOrEqual(3);
    expect(fill(OVERNIGHT_ROOM_904, 14).guests).toHaveLength(0);
    expect(fill(OVERNIGHT_ROOM_904, 14).staff).toHaveLength(0);
  });

  it('reads hours that run past midnight', () => {
    expect(withinHours(0.5, 11, 25)).toBe(true);
    expect(withinHours(2, 11, 25)).toBe(false);
    expect(withinHours(12, 11, 25)).toBe(true);
  });
});
