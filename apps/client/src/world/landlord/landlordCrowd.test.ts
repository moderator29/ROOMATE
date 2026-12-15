import { describe, expect, it } from 'vitest';
import {
  KEYHOLE_DESK_SPOT,
  KEYHOLE_PLACE,
  LANDLORD_HOME_PLACE,
  LANDLORD_HOME_SPOTS,
} from '@roomate/content';
import { isLandlordPlace, landlordCrowd } from './landlordCrowd.ts';

describe('the Landlord in his own places', () => {
  it('stands him at his desk when he is at the office', () => {
    const crowd = landlordCrowd(KEYHOLE_PLACE, {
      at: 'office',
      place: KEYHOLE_PLACE,
      spot: KEYHOLE_DESK_SPOT,
    });
    expect(crowd?.posted).toHaveLength(1);
    expect(crowd?.posted[0]).toMatchObject({ model: 'landlord', busy: true });
  });

  it('leaves the office empty while he is at home, at the door or on his way', () => {
    const home = {
      at: 'home',
      place: LANDLORD_HOME_PLACE,
      spot: LANDLORD_HOME_SPOTS.ledger,
    } as const;
    expect(landlordCrowd(KEYHOLE_PLACE, home)?.posted).toEqual([]);
    expect(landlordCrowd(KEYHOLE_PLACE, { at: 'door', reason: 'rent' })?.posted).toEqual([]);
    expect(landlordCrowd(KEYHOLE_PLACE, { at: 'away' })?.posted).toEqual([]);
    expect(landlordCrowd(LANDLORD_HOME_PLACE, home)?.posted).toHaveLength(1);
  });

  it('draws nothing anywhere else', () => {
    expect(isLandlordPlace('mainland/riverside/market-row')).toBe(false);
    expect(landlordCrowd('mainland/riverside/market-row', { at: 'away' })).toBeNull();
  });
});
