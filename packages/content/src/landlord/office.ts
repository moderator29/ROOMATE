/**
 * Keyhole Lettings, on Market Row: the Landlord's office, where he works
 * Monday to Saturday, nine to five (`atwork/workers.ts`).
 *
 * A letting agent's front office: a desk he stands behind, two chairs for
 * whoever has come about a flat, listings on the wall, a key cabinet, a
 * bench and a water cooler for the wait. Behind a partition, the back
 * office: his own desk, the files, a kettle. He stands at his posts
 * (`staff` spots), so nobody is ever drawn standing on a chair.
 */

import { DOORWAY_M } from '../interior/ways.js';
import type { InteriorDef } from '../apartment/types.js';
import { ceilingLights } from '../homes/fittings.js';
import { shopInterior, type Piece } from '../city/shopfit.js';
import type { InteriorRoomDef } from '../apartment/types.js';
import { cutToSize } from '../furniture/cutToSize.js';

const WIDTH = 9;
const DEPTH = 7;
/** Where the back office ends and the front office begins. */
const SPLIT = 2.8;

const ROOMS: readonly InteriorRoomDef[] = [
  { id: 'keyhole-front', name: 'Front office', x: [0, WIDTH], z: [SPLIT, DEPTH], floor: 'board' },
  {
    id: 'keyhole-back',
    name: 'Back office',
    x: [0, WIDTH],
    z: [0, SPLIT],
    floor: 'tile',
    warmth: 'cool',
  },
];

/** His spot behind the front desk, facing the door. */
export const KEYHOLE_DESK_SPOT = 'keyhole-landlord-desk';
/** His spot in the back office, at the kettle, for lunch. */
export const KEYHOLE_BACK_SPOT = 'keyhole-landlord-back';

const FRONT: readonly Piece[] = [
  {
    id: 'keyhole-desk',
    kind: 'reception-desk',
    x: 5.2,
    z: 4.3,
    w: 2.0,
    d: 0.8,
    h: 1.05,
    solid: true,
  },
  { id: 'keyhole-laptop', kind: 'laptop', x: 5.0, z: 4.2, w: 0.34, d: 0.24, h: 0.02, el: 1.05 },
  { id: 'keyhole-ledger', kind: 'books', x: 5.8, z: 4.2, w: 0.3, d: 0.22, h: 0.06, el: 1.05 },
  { id: KEYHOLE_DESK_SPOT, kind: 'staff', x: 5.2, z: 3.45, w: 0.6, d: 0.6, h: 1.3 },
  { kind: 'chair', x: 4.6, z: 5.35, w: 0.5, d: 0.5, h: 0.9, rot: 180, solid: true },
  { kind: 'chair', x: 5.8, z: 5.35, w: 0.5, d: 0.5, h: 0.9, rot: 180, solid: true },
  /* The listings: flats to let, on the wall the door faces. */
  {
    id: 'keyhole-listings',
    kind: 'pinboard',
    x: 0.12,
    z: 4.9,
    w: 1.6,
    d: 0.04,
    h: 0.9,
    rot: 90,
    el: 1.2,
  },
  {
    id: 'keyhole-keys',
    kind: 'cupboard',
    x: 0.45,
    z: 3.5,
    w: 0.9,
    d: 0.35,
    h: 1.2,
    rot: 90,
    solid: true,
  },
  {
    id: 'keyhole-bench',
    kind: 'waiting-bench',
    x: 8.45,
    z: 5.2,
    w: 1.6,
    d: 0.5,
    h: 0.45,
    rot: 270,
    solid: true,
  },
  {
    id: 'keyhole-cooler',
    kind: 'water-cooler',
    x: 8.5,
    z: 3.4,
    w: 0.4,
    d: 0.4,
    h: 1.2,
    solid: true,
  },
  { id: 'keyhole-plant', kind: 'plant', x: 8.4, z: 6.5, w: 0.5, d: 0.5, h: 1.2, solid: true },
  {
    id: 'keyhole-clock',
    kind: 'clock',
    x: 2.6,
    z: SPLIT + 0.1,
    w: 0.35,
    d: 0.04,
    h: 0.35,
    el: 1.8,
  },
  {
    id: 'keyhole-picture',
    kind: 'picture',
    x: 6.5,
    z: SPLIT + 0.1,
    w: 0.9,
    d: 0.04,
    h: 0.6,
    el: 1.35,
  },
];

const BACK: readonly Piece[] = [
  {
    id: 'keyhole-back-desk',
    kind: 'desk',
    x: 2.0,
    z: 0.55,
    w: 1.4,
    d: 0.7,
    h: 0.75,
    solid: true,
    room: 'keyhole-back',
  },
  {
    id: 'keyhole-back-chair',
    kind: 'office-chair',
    x: 2.0,
    z: 1.3,
    w: 0.55,
    d: 0.55,
    h: 1.0,
    rot: 180,
    solid: true,
    room: 'keyhole-back',
  },
  {
    id: 'keyhole-files',
    kind: 'shelf',
    x: 4.6,
    z: 0.3,
    w: 1.6,
    d: 0.4,
    h: 1.9,
    solid: true,
    room: 'keyhole-back',
  },
  {
    id: 'keyhole-counter',
    kind: 'counter',
    x: 7.6,
    z: 0.4,
    w: 1.8,
    d: 0.6,
    h: 0.92,
    solid: true,
    room: 'keyhole-back',
  },
  {
    id: 'keyhole-kettle',
    kind: 'kettle',
    x: 7.9,
    z: 0.35,
    w: 0.2,
    d: 0.2,
    h: 0.25,
    el: 0.92,
    room: 'keyhole-back',
  },
  {
    id: 'keyhole-mug',
    kind: 'mug',
    x: 7.4,
    z: 0.35,
    w: 0.1,
    d: 0.1,
    h: 0.1,
    el: 0.92,
    room: 'keyhole-back',
  },
  {
    id: KEYHOLE_BACK_SPOT,
    kind: 'staff',
    x: 7.6,
    z: 1.2,
    w: 0.6,
    d: 0.6,
    h: 1.3,
    rot: 180,
    room: 'keyhole-back',
  },
];

const SHOP = shopInterior({
  id: 'keyhole-lettings',
  name: 'Keyhole Lettings',
  prefix: 'keyhole',
  width: WIDTH,
  depth: DEPTH,
  doorAt: 2.0,
  doorWidth: DOORWAY_M.front,
  inner: [
    {
      id: 'keyhole-partition',
      from: [0, SPLIT],
      to: [WIDTH, SPLIT],
      kind: 'partition',
      thickness: 0.12,
      openings: [{ at: 7.6, width: DOORWAY_M.inner }],
    },
  ],
  rooms: ROOMS,
  pieces: [...FRONT, ...BACK],
});

export const KEYHOLE_LETTINGS: InteriorDef = {
  ...SHOP,
  /* Sage and oak: an agent who read that green sells. */
  style: 'grocer',
  objects: cutToSize([...SHOP.objects, ...ceilingLights(ROOMS)]),
};

/** Just inside the street door, looking in at the desk. */
export const KEYHOLE_DOOR = { x: 2.0, z: DEPTH - 1.4 } as const;
