/**
 * What the Tailway sounds like (TRAIN.md §9, Lane 14 places it).
 *
 * Lane 14 says where a train is and what it is doing; this says what each
 * thing sounds like. A moving train is an emitter whose rate and level
 * follow its speed (`engineVoice` with `RAIL_ENGINES`); its doors, the
 * board, the machines and the gates are one-shots played where they are
 * (`playAt`). The ticket printing is an event: a world thing, not the
 * button that asked for it, which stays silent. All files are ours.
 */

import type { AudioLevelName } from '../audio.js';
import type { EngineSound } from './vehicles.js';

/** How each kind of train moves, as an engine the sound engine can rev. */
export const RAIL_ENGINES = {
  /** Metro and intercity: wheels on rail and the joints. */
  train: {
    sound: 'trainRun',
    idleRate: 0.5,
    topRate: 1.5,
    idleGain: 0.15,
    fullGain: 1,
    topMps: 25,
  },
  /** The Glide, the elevated automated line: an electric whirr, no wheels. */
  glide: {
    sound: 'glideWhirr',
    idleRate: 0.6,
    topRate: 1.8,
    idleGain: 0.2,
    fullGain: 0.9,
    topMps: 20,
  },
  /** A bus moving off: the diesel. */
  bus: {
    sound: 'engineDiesel',
    idleRate: 0.75,
    topRate: 1.5,
    idleGain: 0.45,
    fullGain: 1,
    topMps: 13,
  },
  /** A ferry: the same diesel, slow and heavy. */
  ferry: {
    sound: 'engineDiesel',
    idleRate: 0.45,
    topRate: 0.8,
    idleGain: 0.5,
    fullGain: 1,
    topMps: 8,
  },
} as const satisfies Readonly<Record<string, EngineSound>>;

/** The moments of a journey, each a one-shot at the thing that made it. */
export const RAIL_SOUND = {
  arrives: 'trainBrakes',
  doorChime: 'trainDoorChime',
  doorsOpen: 'slideOpen',
  doorsClosing: 'trainWarning',
  doorsShut: 'slideClose',
  boardChanges: 'boardFlap',
  ticketPrinted: 'ticketPrint',
  gateOpens: 'gatePaddle',
  busKneels: 'busKneel',
  stopBell: 'busBell',
  ferryHorn: 'ferryHorn',
} as const satisfies Readonly<Record<string, AudioLevelName>>;
