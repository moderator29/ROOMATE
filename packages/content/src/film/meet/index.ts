/** The film Meet the Roommates, shot by shot, in the order of the cut. */

import type { MeetShot } from './shot.js';
import { DO_NOT_TOUCH, FIVE_CHAIRS, MORNING_TABLE, THE_BOX } from './table.js';
import { IN_A_ROW, THE_BILL_PAYER, THE_BOSS, THE_BOSS_LADY, THE_FREELOADER } from './suspects.js';
import {
  GLASSHOUSE_FIRE,
  PROTEIN_BAR,
  TABLE_FOR_SIX,
  THE_FRIDGE,
  THE_KNOCK,
  THE_NIGHT_OWL,
} from './visits.js';
import { BILLS_NIGHT } from './bills.js';
import { THE_ALARM, THE_BATHROOM, THE_QUEUE } from './morning.js';
import { EXHIBIT_A } from './thief.js';
import { EVERYBODY_HIDE, LAUNDRY_DAY, SPARE_LAMPS } from './chaos.js';
import { IN_THE_POST, THE_LANDLORD } from './landlord.js';
import { ALREADY_LAUGHING, HELD_HUG, HOME_WITH_IT, QUICK_HUG, WARM_HUG } from './evening.js';

export { BREAKFAST_LIGHT, SUPPER_LIGHT, THIEF_LIGHT, VISIT_LIGHT } from './light.js';
export { sceneSecond } from './shot.js';
export type { MeetLight, MeetShot, ChairLight, WallPanel } from './shot.js';

export const MEET_SHOTS: readonly MeetShot[] = [
  MORNING_TABLE,
  THE_BOX,
  THE_BOSS,
  THE_BILL_PAYER,
  THE_BOSS_LADY,
  IN_A_ROW,
  THE_FREELOADER,
  EXHIBIT_A,
  THE_ALARM,
  THE_BATHROOM,
  THE_QUEUE,
  LAUNDRY_DAY,
  EVERYBODY_HIDE,
  THE_LANDLORD,
  IN_THE_POST,
  SPARE_LAMPS,
  THE_KNOCK,
  THE_NIGHT_OWL,
  THE_FRIDGE,
  GLASSHOUSE_FIRE,
  PROTEIN_BAR,
  TABLE_FOR_SIX,
  BILLS_NIGHT,
  HOME_WITH_IT,
  ALREADY_LAUGHING,
  QUICK_HUG,
  FIVE_CHAIRS,
  DO_NOT_TOUCH,
  /* New shots go here, at the end: a shot's place on the page is counted from the front. */
  WARM_HUG,
  HELD_HUG,
];
