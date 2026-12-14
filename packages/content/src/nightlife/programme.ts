/**
 * The week in Lampside: who plays where, and what it costs to get in.
 *
 * One programme, read by the phone, the map, the poster wall, the event
 * screen on the gable, the door and the marquee, so nothing on any of them
 * is typed twice (`docs/design/NIGHTLIFE.md` §3). Every act is invented: no
 * real artist, band, label or festival is named or played, ever.
 */

import { coins } from '../money.js';
import type { EventSeries, NightAct } from './types.js';
import { DEEP_END, HALF_MEASURES, LOUD_NEIGHBOURS, SMALL_HOURS, THIN_AIR } from './venues.js';

const at = (hour: number, minute = 0): number => hour * 60 + minute;

export const NIGHT_ACTS: readonly NightAct[] = [
  {
    id: 'low-tide',
    name: 'Low Tide',
    genre: 'House',
    line: 'The resident. Starts slow, ends with everyone in the pool.',
  },
  {
    id: 'pool-party',
    name: 'Pool Party Collective',
    genre: 'Disco',
    line: 'Four selectors, one rule: nothing after 1985 before midnight.',
  },
  { id: 'ninefold', name: 'Ninefold', genre: 'Bass', line: 'Heavy, patient, worth the queue.' },
  {
    id: 'marrowbone',
    name: 'Marrowbone',
    genre: 'Techno',
    line: 'No lights on the booth. Only the kick.',
  },
  {
    id: 'glass-cat',
    name: 'Glass Cat',
    genre: 'Electro',
    line: 'Plays in sunglasses. Indoors. At night.',
  },
  {
    id: 'spare-keys',
    name: 'The Spare Keys',
    genre: 'Indie',
    line: 'Four flatmates who never paid rent on time.',
  },
  {
    id: 'brass-tacks',
    name: 'Brass Tacks Revival',
    genre: 'Funk',
    line: 'Nine players, two drummers, no mercy.',
  },
  {
    id: 'paper-lanterns',
    name: 'Paper Lanterns',
    genre: 'Dream pop',
    line: 'Reverb you could sleep in.',
  },
  {
    id: 'late-choir',
    name: 'The Late Choir',
    genre: 'Choir',
    line: 'Forty voices, one song you know by the end.',
  },
  {
    id: 'dial-tone',
    name: 'Dial Tone',
    genre: 'Synth',
    line: 'Two keyboards, one laptop, a lot of fog.',
  },
  {
    id: 'selector-ota',
    name: 'Selector Ota',
    genre: 'Soul',
    line: 'Pulls the next record before this one ends.',
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour Sound',
    genre: 'Downtempo',
    line: 'Plays the sun down, then plays the city up.',
  },
  {
    id: 'grill-radio',
    name: 'The Kitchen Radio',
    genre: 'Radio',
    line: 'Whatever the grill cook likes. Do not argue.',
  },
];

export function nightActById(id: string): NightAct | undefined {
  return NIGHT_ACTS.find((act) => act.id === id);
}

/** The sim week. Global day names; no calendar a country owns. */
export const NIGHT_WEEK = {
  names: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  /**
   * Which weekday move-in day (sim day 1) falls on. Friday, so a new flat's
   * first night out is the biggest of the week.
   */
  firstWeekday: 4,
} as const;

export const EVENT_SERIES: readonly EventSeries[] = [
  {
    id: 'shallow-end',
    venueId: DEEP_END,
    name: 'Shallow End',
    line: 'Cheap, early, and the floor fills by eleven.',
    weekday: 3,
    starts: at(22),
    ends: at(2),
    genre: 'Disco',
    entry: { kind: 'door', priceMinor: coins(20) },
    acts: ['pool-party'],
    headline: false,
  },
  {
    id: 'deep-night',
    venueId: DEEP_END,
    name: 'Deep Night',
    line: 'The resident, all night, the pool full.',
    weekday: 4,
    starts: at(22),
    ends: at(4),
    genre: 'House',
    entry: { kind: 'door', priceMinor: coins(40) },
    acts: ['low-tide'],
    headline: false,
  },
  {
    id: 'headliner',
    venueId: DEEP_END,
    name: 'Headliner',
    line: 'A guest at the high board. Tickets only.',
    weekday: 5,
    starts: at(23),
    ends: at(4),
    genre: 'Bass',
    entry: { kind: 'ticket', priceMinor: coins(45), allocation: 380 },
    acts: ['ninefold', 'marrowbone', 'glass-cat'],
    headline: true,
  },
  {
    id: 'golden-hour',
    venueId: THIN_AIR,
    name: 'Golden Hour',
    line: 'A sunset set nine floors up.',
    weekday: 4,
    starts: at(18),
    ends: at(22),
    genre: 'Downtempo',
    entry: { kind: 'door', priceMinor: 0 },
    acts: ['golden-hour'],
    headline: false,
  },
  {
    id: 'slow-sunday',
    venueId: THIN_AIR,
    name: 'Slow Sunday',
    line: 'Acoustic, blankets on the sofas, the city quiet below.',
    weekday: 6,
    starts: at(17),
    ends: at(21),
    genre: 'Acoustic',
    entry: { kind: 'door', priceMinor: 0 },
    acts: ['paper-lanterns'],
    headline: false,
  },
  {
    id: 'new-noise',
    venueId: LOUD_NEIGHBOURS,
    name: 'New Noise',
    line: 'Three new bands, one cheap ticket.',
    weekday: 2,
    starts: at(19, 30),
    ends: at(23),
    genre: 'Indie',
    entry: { kind: 'ticket', priceMinor: coins(16), allocation: 400 },
    acts: ['spare-keys', 'dial-tone', 'paper-lanterns'],
    headline: false,
  },
  {
    id: 'big-room',
    venueId: LOUD_NEIGHBOURS,
    name: 'Big Room',
    line: 'The week’s biggest show. The balcony shakes.',
    weekday: 4,
    starts: at(20),
    ends: at(23, 30),
    genre: 'Indie',
    entry: { kind: 'ticket', priceMinor: coins(32), allocation: 560 },
    acts: ['spare-keys', 'dial-tone'],
    headline: true,
  },
  {
    id: 'brass-night',
    venueId: LOUD_NEIGHBOURS,
    name: 'Brass Night',
    line: 'Funk with nine players. Wear something you can dance in.',
    weekday: 5,
    starts: at(20),
    ends: at(23, 30),
    genre: 'Funk',
    entry: { kind: 'ticket', priceMinor: coins(28), allocation: 560 },
    acts: ['brass-tacks'],
    headline: false,
  },
  {
    id: 'choir-night',
    venueId: LOUD_NEIGHBOURS,
    name: 'Choir Night',
    line: 'Forty voices. Bring tissues.',
    weekday: 6,
    starts: at(19, 30),
    ends: at(22),
    genre: 'Choir',
    entry: { kind: 'ticket', priceMinor: coins(18), allocation: 500 },
    acts: ['late-choir'],
    headline: false,
  },
  {
    id: 'bring-a-record',
    venueId: HALF_MEASURES,
    name: 'Bring a Record',
    line: 'Ask the booth for a track. It plays next.',
    weekday: 2,
    starts: at(19),
    ends: at(1),
    genre: 'Soul',
    entry: { kind: 'door', priceMinor: 0 },
    acts: ['selector-ota'],
    headline: false,
  },
  {
    id: 'late-grill',
    venueId: SMALL_HOURS,
    name: 'Late Grill',
    line: 'The grill stays on until the first bus.',
    weekday: 5,
    starts: at(23),
    ends: at(5),
    genre: 'Radio',
    entry: { kind: 'door', priceMinor: 0 },
    acts: ['grill-radio'],
    headline: false,
  },
];
