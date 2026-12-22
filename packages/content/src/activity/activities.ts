/**
 * Every venue and every activity, as data. `docs/design/ACTIVITIES.md` is the
 * design; this file is the truth for every number in it.
 *
 * Priced against the economy that exists (rent 1,200 a week, a worked day
 * about 264). The Green and the beach are free on purpose: free things to do
 * when the jar is empty. Lengths are sim minutes, one every 1.5 real seconds,
 * so a 40-minute workout is a minute of play. A parachute session's beats
 * match the jump's own phases at that rate.
 *
 * Activities never build their place. Each venue points at a place by
 * `placeRef` (proposed ids until the destination registry holds them), and
 * each beat names an anchor the place must provide: a spot with its prop.
 * Where a prop already exists its registry name is the anchor's name
 * (`outdoor-gym`, `drinking-fountain`, `park-bench`, `picnic-table`,
 * `foosball`, `arcade-cabinet`, `shower`). `venueAnchors` lists what each
 * place owes. Clips are Lane 3's, listed in the design's §8.
 */

import { coins } from '../money.js';
import type {
  ActivityDef,
  ActivityId,
  ActivityVenueDef,
  ActivityVenueId,
  SkillId,
} from './types.js';

const HOUR = 60;

export const ACTIVITY_VENUES: readonly ActivityVenueDef[] = [
  {
    id: 'sports-centre',
    placeRef: 'tower-quay/sports-centre',
    name: 'Tower Quay Sports Centre',
    line: 'Gym upstairs, pool downstairs, chlorine everywhere.',
    hours: { opens: 6 * HOUR, closes: 22 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'green-courts',
    placeRef: 'the-green/courts',
    name: 'The Green Courts',
    line: 'Basketball and tennis, floodlit until ten.',
    hours: { opens: 6 * HOUR, closes: 22 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'green-pitch',
    placeRef: 'the-green/pitch',
    name: 'The Green Pitch',
    line: 'Five-a-side on the good grass. The fake good grass.',
    hours: { opens: 7 * HOUR, closes: 22 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'drop-zone',
    placeRef: 'airport/drop-zone',
    name: 'Soft Landing Drop Zone',
    line: 'Up in a small plane, down without it.',
    hours: { opens: 8 * HOUR, closes: 18 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'bowl',
    placeRef: 'tower-quay/plaza/bowl',
    name: 'Ten Down Lanes',
    line: 'Bowling, borrowed shoes and a snack bar.',
    hours: { opens: 11 * HOUR, closes: 24 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'arcade-hall',
    placeRef: 'tower-quay/plaza/arcade',
    name: 'High Score Hall',
    line: 'Cabinets, tables and a counter full of prizes.',
    hours: { opens: 10 * HOUR, closes: 24 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'saltmere-sands',
    placeRef: 'saltmere/beach',
    name: 'Saltmere Sands',
    line: 'Sand, sea and a lifeguard who has seen everything.',
    hours: { opens: 7 * HOUR, closes: 21 * HOUR },
    access: { kind: 'street' },
  },
  {
    id: 'quay-roofs',
    placeRef: 'tower-quay/roof-terrace',
    name: 'Tower Quay Roofs',
    line: 'Evenings on a roof with the whole city below.',
    hours: { opens: 17 * HOUR, closes: 23 * HOUR },
    access: { kind: 'lift', floor: 24, stopLabel: 'Roof' },
  },
] as const satisfies readonly ActivityVenueDef[];

/*
 * Not here, on purpose (22 December): jogging the lake, a picnic, a day on
 * the beach and the cinema. They are places to be, not games: nothing in
 * them can be done badly, so a price, a timer and a grade made them worse.
 * The lanes that own The Green, Gull Point and the mall give them something
 * small to do where they are. The sky gym and the sky pool are gone too:
 * they were the gym and the lane swim again at another price. Do not bring
 * any of the six back as an activity.
 */

/** The jump's beats, shared by the tandem and the solo: the jump's phases at sim-minute rate. */
const JUMP_BEATS = [
  { id: 'briefing', label: 'Briefing', minutes: 8, anchor: 'briefing-bench', clip: 'sit-listen' },
  { id: 'kit-up', label: 'Kit up', minutes: 6, anchor: 'kit-rack', clip: 'kit-up' },
  { id: 'board', label: 'Board', minutes: 4, anchor: 'jump-plane', clip: 'sit-plane-bench' },
  { id: 'climb', label: 'The climb', minutes: 14, anchor: 'jump-plane', clip: 'sit-plane-bench' },
  { id: 'freefall', label: 'Freefall', minutes: 20, anchor: 'sky', clip: 'freefall-arch' },
  { id: 'canopy', label: 'Under canopy', minutes: 56, anchor: 'canopy', clip: 'hang-canopy' },
  { id: 'landing', label: 'Landing', minutes: 4, anchor: 'landing-target', clip: 'land-run-out' },
  { id: 'pack', label: 'Pack up', minutes: 8, anchor: 'packing-mat', clip: 'gather-canopy' },
] as const;

export const ACTIVITIES: readonly ActivityDef[] = [
  {
    id: 'gym-workout',
    name: 'Gym workout',
    line: 'Tiring now, good for the head later.',
    venue: 'sports-centre',
    outdoor: false,
    priceMinor: coins(18),
    slot: { kind: 'walk-up' },
    seats: 12,
    beats: [
      { id: 'locker', label: 'Locker', minutes: 4, anchor: 'locker', clip: 'open-locker' },
      { id: 'warm-up', label: 'Warm up', minutes: 16, anchor: 'treadmill', clip: 'treadmill-run' },
      { id: 'bike', label: 'Bike', minutes: 12, anchor: 'exercise-bike', clip: 'bike-pedal' },
      {
        id: 'bench',
        label: 'Bench press',
        minutes: 14,
        anchor: 'weight-bench',
        clip: 'bench-press',
      },
      {
        id: 'squats',
        label: 'Barbell squats',
        minutes: 14,
        anchor: 'squat-rack',
        clip: 'squat-bar',
      },
      { id: 'cable', label: 'Cable rows', minutes: 10, anchor: 'cable-machine', clip: 'cable-row' },
      { id: 'stretch', label: 'Stretch', minutes: 10, anchor: 'gym-mat', clip: 'stretch-mat' },
    ],
    needs: { energy: -16, hygiene: -14, hunger: -6, sanity: 12 },
    finishBonus: { sanity: 4 },
    skill: 'fitness',
    practice: 30,
    minEnergy: 20,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: ['The rack is free. Nobody trusts it.', 'Leg day. Your legs disagree.'],
  },
  {
    id: 'lane-swim',
    name: 'Lane swim',
    line: 'Lengths in the pool. Calm head, clean fur.',
    venue: 'sports-centre',
    outdoor: false,
    priceMinor: coins(14),
    slot: { kind: 'walk-up' },
    seats: 16,
    beats: [
      {
        id: 'change',
        label: 'Change',
        minutes: 4,
        anchor: 'changing-cubicle',
        clip: 'change-clothes',
      },
      { id: 'shower', label: 'Shower', minutes: 3, anchor: 'shower', clip: 'shower' },
      { id: 'in', label: 'In you go', minutes: 2, anchor: 'pool-steps', clip: 'walk-down-steps' },
      { id: 'lengths', label: 'Lengths', minutes: 15, anchor: 'pool-lane', clip: 'front-crawl' },
      { id: 'out', label: 'Out', minutes: 2, anchor: 'pool-ladder', clip: 'climb-out' },
      { id: 'towel', label: 'Towel off', minutes: 4, anchor: 'locker', clip: 'towel-off' },
    ],
    needs: { energy: -12, hunger: -6, sanity: 10 },
    finishBonus: { hygiene: 10 },
    skill: 'fitness',
    practice: 25,
    minEnergy: 15,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: ["Walk, don't run. You know who you are.", 'The deep end is for the brave.'],
  },
  {
    id: 'basketball',
    name: 'Shoot hoops',
    line: 'Free court, a ball from the rack, whoever turns up.',
    venue: 'green-courts',
    outdoor: true,
    priceMinor: 0,
    slot: { kind: 'walk-up' },
    seats: 10,
    beats: [
      { id: 'ball', label: 'Grab a ball', minutes: 2, anchor: 'ball-rack', clip: 'pick-up-ball' },
      { id: 'dribble', label: 'Dribble', minutes: 6, anchor: 'basketball-court', clip: 'dribble' },
      {
        id: 'shoot',
        label: 'Shoot around',
        minutes: 14,
        anchor: 'basketball-hoop',
        clip: 'jump-shot',
      },
      {
        id: 'pickup',
        label: 'Pickup game',
        minutes: 8,
        anchor: 'basketball-court',
        clip: 'pass-catch',
      },
    ],
    needs: { energy: -10, hunger: -4, social: 8, sanity: 6 },
    finishBonus: { social: 2, sanity: 2 },
    skill: 'ball',
    practice: 25,
    minEnergy: 15,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: ['Nothing but net. And a bit of fence.', 'Called it. Missed it. Still called it.'],
  },
  {
    id: 'football',
    name: 'Five-a-side',
    line: 'Booked pitch, two halves, a share of the hire.',
    venue: 'green-pitch',
    outdoor: true,
    priceMinor: coins(6),
    slot: { kind: 'every', minutes: HOUR, from: 8 * HOUR, until: 21 * HOUR },
    seats: 10,
    beats: [
      { id: 'bibs', label: 'Bibs on', minutes: 3, anchor: 'bib-basket', clip: 'pull-on-bib' },
      { id: 'warm-up', label: 'Warm up', minutes: 5, anchor: 'football-pitch', clip: 'jog' },
      { id: 'first-half', label: 'First half', minutes: 14, anchor: 'football-goal', clip: 'kick' },
      { id: 'break', label: 'Half time', minutes: 3, anchor: 'dugout-bench', clip: 'drink-bottle' },
      {
        id: 'second-half',
        label: 'Second half',
        minutes: 12,
        anchor: 'football-goal',
        clip: 'kick',
      },
      {
        id: 'handshakes',
        label: 'Handshakes',
        minutes: 3,
        anchor: 'football-pitch',
        clip: 'high-five',
      },
    ],
    needs: { energy: -14, hunger: -6, social: 12, sanity: 6 },
    finishBonus: { social: 4 },
    skill: 'ball',
    practice: 35,
    minEnergy: 25,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: [
      'Last one to the ball fetches it from the lake.',
      'That was offside. There is no offside.',
    ],
  },
  {
    id: 'tennis',
    name: 'Tennis',
    line: 'A court for half an hour, two to four players.',
    venue: 'green-courts',
    outdoor: true,
    priceMinor: coins(10),
    slot: { kind: 'every', minutes: 30, from: 7 * HOUR, until: 21 * HOUR + 30 },
    seats: 4,
    beats: [
      { id: 'rackets', label: 'Rackets', minutes: 2, anchor: 'court-hut', clip: 'pick-up-racket' },
      { id: 'knock-up', label: 'Knock-up', minutes: 6, anchor: 'tennis-court', clip: 'forehand' },
      { id: 'set', label: 'A short set', minutes: 19, anchor: 'tennis-net', clip: 'serve' },
      {
        id: 'balls',
        label: 'Collect balls',
        minutes: 3,
        anchor: 'ball-basket',
        clip: 'gather-balls',
      },
    ],
    needs: { energy: -12, social: 8, sanity: 8 },
    finishBonus: { sanity: 3 },
    skill: 'ball',
    practice: 25,
    minEnergy: 20,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: ['Love means nothing here. Neither does that serve.', 'In. Definitely in. Probably in.'],
  },
  {
    id: 'parachute-tandem',
    name: 'Tandem jump',
    line: 'Strapped to an instructor, out of a plane, all the way down.',
    venue: 'drop-zone',
    outdoor: true,
    priceMinor: coins(380),
    slot: { kind: 'every', minutes: HOUR, from: 9 * HOUR, until: 16 * HOUR },
    seats: 4,
    beats: JUMP_BEATS,
    needs: { energy: -8, social: 6, sanity: 20 },
    finishBonus: { sanity: 6 },
    skill: 'sky',
    practice: 40,
    minEnergy: 20,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'parachute',
    jokes: [
      'Arch, pull, steer, flare. In that order, ideally.',
      'The ground is undefeated. Today was a draw.',
    ],
  },
  {
    id: 'parachute-solo',
    name: 'Solo jump',
    line: 'Your own canopy. Your own pull. Your own landing.',
    venue: 'drop-zone',
    outdoor: true,
    priceMinor: coins(220),
    slot: { kind: 'every', minutes: HOUR, from: 9 * HOUR, until: 16 * HOUR },
    seats: 4,
    beats: JUMP_BEATS,
    needs: { energy: -10, social: 6, sanity: 22 },
    finishBonus: { sanity: 8 },
    skill: 'sky',
    practice: 50,
    minEnergy: 25,
    refundBeforeStart: true,
    prize: null,
    requires: { skill: 'sky', level: 1 },
    experience: 'parachute',
    jokes: [
      'Arch, pull, steer, flare. In that order, ideally.',
      'Big field. Small target. Good luck.',
    ],
  },
  {
    id: 'bowling',
    name: 'Bowling',
    line: 'A lane for one game. Shoes come with it.',
    venue: 'bowl',
    outdoor: false,
    priceMinor: coins(32),
    slot: { kind: 'every', minutes: 45, from: 11 * HOUR, until: 23 * HOUR },
    seats: 6,
    beats: [
      { id: 'shoes', label: 'Shoes on', minutes: 3, anchor: 'shoe-counter', clip: 'swap-shoes' },
      { id: 'ball', label: 'Pick a ball', minutes: 2, anchor: 'ball-rack', clip: 'pick-up-ball' },
      {
        id: 'front-five',
        label: 'Frames 1 to 5',
        minutes: 15,
        anchor: 'bowling-lane',
        clip: 'bowl-release',
      },
      {
        id: 'back-five',
        label: 'Frames 6 to 10',
        minutes: 15,
        anchor: 'bowling-lane',
        clip: 'bowl-release',
      },
      {
        id: 'shoes-back',
        label: 'Shoes back',
        minutes: 5,
        anchor: 'shoe-counter',
        clip: 'swap-shoes',
      },
    ],
    needs: { energy: -4, social: 10, sanity: 8 },
    finishBonus: { social: 2, sanity: 2 },
    skill: 'bowling',
    practice: 30,
    minEnergy: 10,
    refundBeforeStart: true,
    prize: { minor: coins(20), on: 'great' },
    requires: null,
    experience: 'timed',
    jokes: ['Gutter ball. The gutter thanks you for your support.'],
  },
  {
    id: 'arcade',
    name: 'Arcade',
    line: 'A card of credits, cabinets and a table game.',
    venue: 'arcade-hall',
    outdoor: false,
    priceMinor: coins(10),
    slot: { kind: 'walk-up' },
    seats: 20,
    beats: [
      { id: 'card', label: 'Load a card', minutes: 2, anchor: 'card-kiosk', clip: 'tap-card' },
      {
        id: 'cabinets',
        label: 'Cabinets',
        minutes: 10,
        anchor: 'arcade-cabinet',
        clip: 'play-cabinet',
      },
      { id: 'table', label: 'Table game', minutes: 6, anchor: 'foosball', clip: 'play-foosball' },
      {
        id: 'counter',
        label: 'Prize counter',
        minutes: 2,
        anchor: 'prize-counter',
        clip: 'hand-over',
      },
    ],
    needs: { energy: -2, social: 4, sanity: 8 },
    finishBonus: { sanity: 2 },
    skill: 'reflex',
    practice: 25,
    minEnergy: 5,
    refundBeforeStart: true,
    prize: { minor: coins(8), on: 'great' },
    requires: null,
    experience: 'timed',
    jokes: ['High score. Your thumbs would like a word.'],
  },
  {
    id: 'paddleboard',
    name: 'Paddleboard',
    line: 'A board for an hour along the shore.',
    venue: 'saltmere-sands',
    outdoor: true,
    priceMinor: coins(25),
    slot: { kind: 'walk-up' },
    seats: 10,
    beats: [
      { id: 'hire', label: 'Hire a board', minutes: 4, anchor: 'hire-hut', clip: 'hand-over' },
      {
        id: 'carry',
        label: 'Carry it down',
        minutes: 4,
        anchor: 'paddleboard',
        clip: 'carry-board',
      },
      {
        id: 'paddle',
        label: 'Paddle',
        minutes: 46,
        anchor: 'paddleboard',
        clip: 'paddle-standing',
      },
      { id: 'return', label: 'Bring it back', minutes: 6, anchor: 'hire-hut', clip: 'hand-over' },
    ],
    needs: { energy: -12, hunger: -6, sanity: 12 },
    finishBonus: { sanity: 4 },
    skill: 'fitness',
    practice: 30,
    minEnergy: 20,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: ['Standing up is the hard part. Also the rest.'],
  },
  {
    id: 'rooftop-event',
    name: 'Rooftop evening',
    line: 'A ticket for tonight on the roof. Bring a jumper.',
    venue: 'quay-roofs',
    outdoor: true,
    priceMinor: coins(30),
    slot: { kind: 'every', minutes: 2 * HOUR, from: 18 * HOUR, until: 20 * HOUR },
    seats: 40,
    beats: [
      { id: 'arrive', label: 'Find a spot', minutes: 10, anchor: 'roof-terrace', clip: 'wave' },
      {
        id: 'event',
        label: 'The evening',
        minutes: 70,
        anchor: 'amphitheatre-step',
        clip: 'sit-step',
      },
      { id: 'mingle', label: 'Mingle', minutes: 10, anchor: 'roof-terrace', clip: 'talk-standing' },
    ],
    needs: { social: 16, sanity: 10 },
    finishBonus: { social: 4 },
    skill: null,
    practice: 0,
    minEnergy: 0,
    refundBeforeStart: true,
    prize: null,
    requires: null,
    experience: 'timed',
    jokes: ['Higher than the pigeons. They are not pleased.'],
  },
] as const satisfies readonly ActivityDef[];

export function activityById(id: string): ActivityDef | undefined {
  return ACTIVITIES.find((activity) => activity.id === id);
}

export function activityVenue(id: ActivityVenueId): ActivityVenueDef | undefined {
  return ACTIVITY_VENUES.find((venue) => venue.id === id);
}

/** An activity's whole length in sim minutes: its beats, end to end. */
export function activityMinutes(activity: ActivityDef): number {
  return activity.beats.reduce((sum, beat) => sum + beat.minutes, 0);
}

export const ACTIVITY_IDS: readonly ActivityId[] = ACTIVITIES.map((activity) => activity.id);

/** Whether a string from a save or a message names an activity. */
export function isActivityId(id: string): id is ActivityId {
  return ACTIVITY_IDS.some((known) => known === id);
}

/** Every skill, in the order the interface lists them. */
export const SKILL_IDS: readonly SkillId[] = ['fitness', 'ball', 'bowling', 'reflex', 'sky'];

/**
 * Every anchor a venue's activities perform at, once each, in beat order:
 * the list the place's owner must provide for the activities to run there.
 */
export function venueAnchors(venue: ActivityVenueId): readonly string[] {
  const out: string[] = [];
  for (const activity of ACTIVITIES) {
    if (activity.venue !== venue) continue;
    for (const beat of activity.beats) if (!out.includes(beat.anchor)) out.push(beat.anchor);
  }
  return out;
}
