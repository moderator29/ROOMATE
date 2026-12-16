/** Every take the film 1 takes page can play, by id (`/film1takes.html?take=<id>`). */

import { CHORES_LOOK, type MeetSlotTake } from './meetSlots.js';
import { MEET_BEDROOM, MEET_LANDLORD, MEET_LAUNDRY } from './meetSlotsFlat.js';
import { MEET_ROOF, MEET_STAIRWELL, MEET_STREET } from './meetSlotsOut.js';

export const MEET_SLOT_TAKES: Readonly<Record<string, MeetSlotTake>> = {
  chores: CHORES_LOOK,
  bedroom: MEET_BEDROOM,
  laundry: MEET_LAUNDRY,
  landlord: MEET_LANDLORD,
  stairwell: MEET_STAIRWELL,
  street: MEET_STREET,
  roof: MEET_ROOF,
};
