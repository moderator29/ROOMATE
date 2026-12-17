/** Every take the film 1 takes page can play, by id (`/film1takes.html?take=<id>`). */

import { CHORES_LOOK, type MeetSlotTake } from './meetSlots.js';
import { MEET_BEDROOM, MEET_LANDLORD, MEET_LAUNDRY } from './meetSlotsFlat.js';
import { MEET_ROOF, MEET_STAIRWELL, MEET_STREET } from './meetSlotsOut.js';
import {
  MEET_FRIEND,
  MEET_LOBBY,
  MEET_NEXTDOOR,
  MEET_NURSEFLAT,
  MEET_STUDIO,
} from './meetSlotsVisit.js';

export const MEET_SLOT_TAKES: Readonly<Record<string, MeetSlotTake>> = {
  chores: CHORES_LOOK,
  bedroom: MEET_BEDROOM,
  laundry: MEET_LAUNDRY,
  landlord: MEET_LANDLORD,
  nextdoor: MEET_NEXTDOOR,
  nurseflat: MEET_NURSEFLAT,
  stairwell: MEET_STAIRWELL,
  street: MEET_STREET,
  lobby: MEET_LOBBY,
  friend: MEET_FRIEND,
  studio: MEET_STUDIO,
  roof: MEET_ROOF,
};
