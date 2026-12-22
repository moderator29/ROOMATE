/**
 * Life beyond the flat: the Spell framework and every chapter written for it.
 *
 * One system, six chapters. Two are drawn end to end — illness and the Mend,
 * and a night out at the Tin Lantern. Four are laid in as data and marked
 * `drawn: false`, so nothing offers a player a button with nothing behind it.
 */

export * from './types.js';
export * from './tuning.js';
export { ILLNESS, THE_MEND_PLACE } from './illness.js';
export { NIGHT_OUT, TIN_LANTERN_PLACE } from './nightlife.js';
export { AWAY_A_WHILE, NEIGHBOUR_ROW, NIGHT_CLASS, THE_WATCHHOUSE } from './laid-in.js';
export * from './spells.js';
export * from './copy.js';
export * from './placement.js';
export * from './residentTypes.js';
export * from './residentSpots.js';
export * from './residents.js';
export * from './residentFeel.js';
