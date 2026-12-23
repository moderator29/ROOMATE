/**
 * What there is to look at and read in every public room, and what he makes
 * of it: the gold key outside his own flat (`apps/client/src/world/room/`).
 *
 * Looking and reading only: no needs, no chores, no coins. One short line
 * each, twelve words or fewer, never the same line in two rooms. Seats are
 * not listed: every seat in a public room can be sat on.
 */

import { SEASON } from '../season.js';

export interface RoomNotice {
  /** The object in the room it is about. */
  readonly objectId: string;
  readonly does: 'look' | 'read';
  readonly line: string;
}

const look = (objectId: string, line: string): RoomNotice => ({ objectId, does: 'look', line });
const read = (objectId: string, line: string): RoomNotice => ({ objectId, does: 'read', line });

/** By interior id. `sim/src/interact/roomThings.test.ts` holds every public room to it. */
export const ROOM_NOTICES: Readonly<Record<string, readonly RoomNotice[]>> = {
  'number-14-ground': [
    read('noticeboard', 'Lost: one chore rota. Nobody is looking for it.'),
    look('postboxes', 'Ours is the one that flinches.'),
  ],
  'number-14-third': [
    look('parcels-3a', 'Signed for by somebody in a hurry.'),
    look('clock-third', 'Right twice a day. Ahead of the household.'),
  ],
  'number-14-fifth': [
    look('rack-fifth', 'Nine socks. No two have met.'),
    look('plant-fifth', 'Best view in the building, and never a thank you.'),
  ],
  'tern-house-lobby': [
    look('postboxes', 'Engraved names. Ours at home is tape.'),
    read('parcels', 'Every label says urgent. Every parcel looks relaxed.'),
  ],
  'tern-house-12': [
    read('fire-sign', 'In a fire, use the stairs. Not the group chat.'),
    look('plant-lift-12', 'Watered by staff. Envied by everyone.'),
  ],
  'larkhill-duplex-upper': [
    read('book-bed', 'A bookmark at page four. Since spring.'),
    look('mirror-bath', 'Good lighting. Suspiciously good lighting.'),
  ],
  'landlord-home': [
    read('landlord-ledger', 'Three columns: late, later, and us.'),
    look('landlord-picture', 'A photograph of a building. It is framed twice.'),
  ],
  'green-crate': [
    look('shelf-north-0', 'Everything here is fresh except the shopper.'),
    read('grocer-prices', 'Prices in chalk. They knew they would be back.'),
    look('grocer-plant', 'The only leaf in here not for sale. I asked.'),
  ],
  'market-hall': [
    look('market-stall-cheese', 'It is looking back.'),
    look('market-stall-west-back-south', 'They were told it was a swimming trip.'),
  ],
  'the-long-night': [
    read('venue-jukebox-32', 'Forty songs. Thirty-nine are the same one.'),
    look('venue-dart-cabinet-31', 'The wall has more points than the board.'),
  ],
  'the-deep-end': [read('deep-end-pool', 'No diving. No running. Plenty of dancing.')],
  'the-mend': [
    read('mend-pinboard', 'Please do not diagnose each other.'),
    read('mend-magazines', 'The newest one predicts last winter.'),
  ],
  'overnight-lobby': [
    read('overnight-brochures', 'Ten day trips. All of them end at the gift shop.'),
    look('overnight-sculpture', 'Nobody ordered it. Nobody dares move it.'),
  ],
  'overnight-floor-9': [
    look('overnight-tray-908', 'Half a sandwich. Somebody gave up bravely.'),
    read('overnight-hanger-902', 'Do not disturb. Underlined twice.'),
  ],
  'overnight-room-904': [
    look('overnight-904-window', 'From up here our problems look parked.'),
    look('overnight-904-mirror', 'Hotel lighting. I could live in this mirror.'),
  ],
  'overnight-roof': [
    read('overnight-bar-menu', 'The names took longer than the drinks.'),
    look('overnight-roof-sculpture', 'It makes less sense the second time.'),
  ],
  'riverside-intl': [
    read('air-board-landside', 'Everything is on time except the people.'),
    look('air-tree-door-west', 'It has never flown either.'),
  ],
  'glasswharf-plaza': [
    ...(SEASON === 'winter'
      ? [look('gw-snow-raccoon', 'He has been saving since November. It keeps melting.')]
      : []),
    read('gw-pillar-1', 'You are here. No further explanation is given.'),
    look('gw-bikes', 'Locked to each other. Nobody knows which.'),
    look('gw-sculpture', 'It is called Untitled. So is the invoice.'),
    read('gw-mic', 'Requests taken. None played.'),
  ],
  forkyard: [
    read('fy-tray-return', 'Return your tray. It has been worried.'),
    look('fy-drinks', 'Mostly ice, with a rumour of drink.'),
  ],
  'keyturn-showroom': [
    read('keyturn-showroom-brochures', 'Every car in it is driving away from something.'),
    look('keyturn-showroom-plant-1', 'It has been here longer than the cars.'),
  ],
  'short-lease-showroom': [
    read('short-lease-showroom-brochures', 'Page one, a sunset. Page two, conditions.'),
    look('short-lease-showroom-plant-1', 'Real. I checked by apologising to it.'),
  ],
  'keyhole-lettings': [
    read('keyhole-listings', 'Cosy means small. Charming means the door sticks.'),
    look('keyhole-keys', 'Forty keys. One label. It says "misc".'),
  ],
};
