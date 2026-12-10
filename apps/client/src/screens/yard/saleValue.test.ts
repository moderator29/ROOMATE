/**
 * The quote and the sale have to agree, for every vehicle on the ladder.
 *
 * The screen tells a player what the dealer will pay before they say yes.
 * If that number and the one the simulation actually pays ever part company
 * the player is being misled, and the parting would be silent — a share
 * retuned on one side and not the other. So it is checked rather than
 * trusted.
 */

import { describe, expect, it } from 'vitest';
import { VEHICLE_KINDS } from '@roomate/content';
import { emptyInventory, openWallet, sellVehicle, type Garage } from '@roomate/sim';
import { saleValueMinor } from './saleValue.ts';

const AT = { day: 4, minuteOfDay: 9 * 60 };

describe('what the dealer pays to take one back', () => {
  it('pays exactly what the screen quoted, for every kind on the ladder', () => {
    for (const kind of VEHICLE_KINDS.filter((candidate) => candidate.priceMinor > 0)) {
      const garage: Garage = {
        vehicles: [
          {
            id: 'v1',
            kindId: kind.id,
            colour: '#000000',
            boughtOnDay: 1,
            paidMinor: kind.priceMinor,
            keptAt: 'home-kerb',
            requestId: 'press',
          },
        ],
        nextId: 2,
      };
      const done = sellVehicle(
        { wallet: openWallet('player', 0), inventory: emptyInventory() },
        garage,
        'v1',
        AT,
      );
      expect(done.ok, `selling a ${kind.label} was refused`).toBe(true);
      if (!done.ok || !('paidMinor' in done)) continue;
      expect(done.paidMinor, `the quote for a ${kind.label} is wrong`).toBe(
        saleValueMinor(kind.priceMinor),
      );
    }
  });

  it('never quotes nothing for something', () => {
    expect(saleValueMinor(1)).toBeGreaterThan(0);
  });
});
