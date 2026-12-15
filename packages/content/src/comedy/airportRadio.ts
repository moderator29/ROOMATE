/**
 * The airport's radio and announcements (`docs/pitch/VO-airport.md`):
 * ground and tower chatter, a pilot or two, and the terminal's own
 * announcer, voiced in the airport voices of `VOICEOVER_VOICES`.
 *
 * The carriers, airports and flight numbers are the game's own invented ones
 * (`flight/routes.ts`): Bandit Air, Hopscotch and Lumen, flying from
 * Riverside International. Numbers are spoken the way a radio says them.
 *
 * The game plays these near the gate windows, a line at a time with a quiet
 * gap between (`AIRPORT_RADIO_FEEL`); film 3 places the ones it wants.
 */

import type { AirportVoice } from './voiceover.js';

/** Where a line is heard: through a radio's narrow band, or over the hall's speakers. */
export type AirportChannel = 'radio' | 'hall';

export interface AirportRadioLine {
  readonly id: string;
  readonly who: AirportVoice;
  readonly channel: AirportChannel;
  readonly text: string;
  /** A joke rather than routine: the ambient player keeps these rare. */
  readonly comedy: boolean;
}

const radio = (
  id: string,
  who: 'tower' | 'pilot',
  text: string,
  comedy = false,
): AirportRadioLine => ({ id, who, channel: 'radio', text, comedy });

const hall = (id: string, text: string, comedy = false): AirportRadioLine => ({
  id,
  who: 'announcer',
  channel: 'hall',
  text,
  comedy,
});

export const AIRPORT_RADIO: readonly AirportRadioLine[] = [
  /* An exchange: the pilot calls, the tower answers. */
  radio('ATC-01', 'pilot', 'Riverside Ground, Bandit two-one-four, stand twelve, ready to taxi.'),
  radio(
    'ATC-02',
    'tower',
    'Bandit two-one-four, Riverside Ground, taxi to holding point runway two-seven via Alpha.',
  ),
  radio('ATC-03', 'pilot', 'Holding point two-seven via Alpha, Bandit two-one-four.'),
  radio('ATC-04', 'tower', 'Hopscotch five-zero-two, line up and wait, runway two-seven.'),
  radio('ATC-05', 'pilot', 'Line up and wait, two-seven, Hopscotch five-zero-two.'),
  radio(
    'ATC-06',
    'tower',
    'Lumen eight-one-six, wind two-six-zero at eight, runway two-seven, cleared for take-off.',
  ),
  radio('ATC-07', 'pilot', 'Cleared for take-off, two-seven, Lumen eight-one-six.'),
  radio('ATC-08', 'tower', 'Bandit two-one-four, contact Departure, one-two-four decimal seven.'),
  radio('ATC-09', 'pilot', 'One-two-four decimal seven. Good day, Bandit two-one-four.'),
  radio('ATC-10', 'tower', 'Lumen eight-two-two, runway two-seven, cleared to land. Wind calm.'),
  radio('ATC-11', 'pilot', 'Clear of the runway, Lumen eight-two-two, taxiing to gate two.'),
  radio(
    'ATC-12',
    'tower',
    'All stations, Riverside Ground. Snow clearing on taxiway Bravo. Expect delays.',
  ),
  radio('ATC-13', 'tower', 'Hopscotch five-zero-two, hold short. One baggage tug crossing.'),
  /* The jokes. */
  radio(
    'ATC-14',
    'pilot',
    'Ground, Bandit two-one-four. We have a raccoon on the baggage belt.',
    true,
  ),
  radio('ATC-15', 'tower', 'Say again, Bandit two-one-four?', true),
  radio('ATC-16', 'pilot', 'A raccoon. On the belt. He is waving.', true),
  radio('ATC-17', 'tower', 'Hopscotch five-zero-two, there is a sandwich on your left wing.', true),
  radio('ATC-18', 'pilot', 'Copy. It is not ours. We are hungry, though.', true),
  radio(
    'ATC-19',
    'tower',
    'Lumen eight-one-six, your tug driver is wearing sunglasses at night.',
    true,
  ),
  /* The hall. */
  hall('ANN-01', 'Bandit Air flight two-one-four to Saltmere Coast is now boarding at gate one.'),
  hall('ANN-02', 'Now boarding rows twenty to thirty. Please have your boarding pass ready.'),
  hall('ANN-03', 'This is the final call for Hopscotch flight five-zero-two to Whitepine.'),
  hall(
    'ANN-04',
    'Lumen flight eight-one-six is delayed by fifteen minutes. Thank you for your patience.',
  ),
  hall('ANN-05', 'Welcome to Riverside International. Please mind the moving walkway.'),
  hall('ANN-06', 'Please keep your bags with you. Unattended snacks will be eaten.', true),
  hall('ANN-07', 'Would the passenger with a very large sandwich please return to security.', true),
  hall('ANN-08', 'A reminder: the baggage belt is not a ride. Thank you.', true),
  hall('ANN-09', 'Would the owner of a suitcase that is humming please come to gate two.', true),
];

/**
 * Riverside Central's platform announcements, in the same announcer's voice
 * (film 2's station, timed to Lane D's `RAIL_FILM_BEATS`): the approach,
 * the stop, the doors closing, and two jokes for the door gag and the
 * seat-hog. The beat each one plays on is its `beat`.
 */
export interface StationPaLine extends AirportRadioLine {
  readonly beat: 'announce' | 'doorsOpen' | 'doorsClosing' | 'shut';
}

export const STATION_PA: readonly StationPaLine[] = [
  {
    ...hall('STN-01', 'The train now approaching platform three is the Moss Line to Harbour.'),
    beat: 'announce',
  },
  { ...hall('STN-02', 'Please stand back from the platform edge.'), beat: 'announce' },
  { ...hall('STN-03', 'This is Riverside Central. Change here for all lines.'), beat: 'doorsOpen' },
  { ...hall('STN-04', 'Doors closing. Stand clear, please.'), beat: 'doorsClosing' },
  {
    ...hall('STN-05', 'Please do not hold the doors. Or the tail. Thank you.', true),
    beat: 'doorsClosing',
  },
  {
    ...hall('STN-06', 'A reminder: seats are for sitting, not for lying across.', true),
    beat: 'shut',
  },
];

/**
 * The radio keyed to the airfield: when an aircraft starts one of these
 * phases (the sim's `AircraftPhase`), the exchange that goes with it is
 * heard at the gate windows, pilot and tower in turn.
 */
export const AIRPORT_RADIO_EXCHANGES: Readonly<Record<string, readonly string[]>> = {
  pushback: ['ATC-01', 'ATC-02', 'ATC-03'],
  'line-up': ['ATC-04', 'ATC-05'],
  takeoff: ['ATC-06', 'ATC-07'],
  climb: ['ATC-08', 'ATC-09'],
  approach: ['ATC-10'],
  'taxi-in': ['ATC-11'],
};

/** Heard between the airfield's own calls: the routine fillers, then the jokes, in order. */
export const AIRPORT_RADIO_FILL: readonly (readonly string[])[] = [
  ['ANN-05'],
  ['ATC-12'],
  ['ANN-01'],
  ['ATC-13'],
  ['ANN-02'],
  ['ATC-14', 'ATC-15', 'ATC-16'],
  ['ANN-04'],
  ['ANN-06'],
  ['ANN-03'],
  ['ATC-17', 'ATC-18'],
  ['ANN-07'],
  ['ANN-08'],
  ['ATC-19'],
  ['ANN-09'],
];

/** How the game plays the airport's voices near the gate windows. */
export const AIRPORT_RADIO_FEEL = {
  /** The speakers by the gate windows, in the terminal's metres (`RIVERSIDE_INTL`). */
  speakers: [
    { x: 25, z: 15 },
    { x: 41, z: 15 },
  ],
  /** Seconds between one line and the next of an exchange. */
  turnSeconds: 0.45,
  /** Seconds the chime leads a hall announcement by. */
  chimeLeadSeconds: 1.5,
  /** Quiet between lines, seconds: the room breathes between calls. */
  minGapSeconds: 7,
  maxGapSeconds: 16,
  /** Heard within this many metres of a gate window's speaker. */
  hearMetres: 14,
  /** Gain at the speaker, before distance. */
  radioGain: 0.32,
  hallGain: 0.42,
  /** The radio's band, hertz, as baked into the files. */
  radioBand: [320, 3200],
} as const;
