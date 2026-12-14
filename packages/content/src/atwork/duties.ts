/**
 * What each duty looks like: the gesture the body plays and what it holds.
 *
 * A duty is what a post is *for*. The gesture is the clip the animation lane
 * plays; the props are what is in the paws. Two posts with the same duty
 * look the same at work, which is the point: every till in the city is
 * worked the same way.
 */

import type { DutyDef, DutyId } from './types.js';

export const DUTIES: Readonly<Record<DutyId, DutyDef>> = {
  'desk-front': { id: 'desk-front', gesture: 'type', holds: ['pen torch'] },
  dispense: { id: 'dispense', gesture: 'serve', holds: ['pill bottle', 'paper bag'] },
  'ward-round': { id: 'ward-round', gesture: 'rounds', holds: ['clipboard'] },
  'floor-round': { id: 'floor-round', gesture: 'rounds', holds: ['tablet'] },
  'doctor-round': { id: 'doctor-round', gesture: 'inspect', holds: ['clipboard', 'stethoscope'] },
  counter: { id: 'counter', gesture: 'serve', holds: ['receipt'] },
  stall: { id: 'stall', gesture: 'serve', holds: ['paper bag'] },
  'office-desk': { id: 'office-desk', gesture: 'type', holds: [] },
  plans: { id: 'plans', gesture: 'inspect', holds: ['rolled plans', 'radio'] },
  trading: { id: 'trading', gesture: 'trade', holds: ['energy drink'] },
  gate: { id: 'gate', gesture: 'guard', holds: ['sign-in board'] },
  crane: { id: 'crane', gesture: 'operate', holds: [] },
  mixer: { id: 'mixer', gesture: 'shovel', holds: ['shovel'] },
  scaffold: { id: 'scaffold', gesture: 'carry', holds: ['brick', 'spirit level'] },
  barrow: { id: 'barrow', gesture: 'carry', holds: ['wheelbarrow'] },
  patrol: { id: 'patrol', gesture: 'rounds', holds: ['torch'] },
  bench: { id: 'bench', gesture: 'write', holds: ['pen', 'case file'] },
  clerk: { id: 'clerk', gesture: 'type', holds: ['file'] },
  filing: { id: 'filing', gesture: 'serve', holds: ['claim form', 'stamp'] },
  usher: { id: 'usher', gesture: 'call', holds: ['list'] },
  counsel: { id: 'counsel', gesture: 'present', holds: ['document case'] },
  door: { id: 'door', gesture: 'guard', holds: ['list tablet'] },
  broadcast: { id: 'broadcast', gesture: 'broadcast', holds: ['mug'] },
  coach: { id: 'coach', gesture: 'coach', holds: ['clipboard', 'whistle'] },
  dispatch: { id: 'dispatch', gesture: 'carry', holds: ['delivery box'] },
  kitchen: { id: 'kitchen', gesture: 'cook', holds: ['ladle'] },
  tables: { id: 'tables', gesture: 'serve', holds: ['round tray', 'notepad'] },
  caretaking: { id: 'caretaking', gesture: 'inspect', holds: ['toolbox', 'torch'] },
  meters: { id: 'meters', gesture: 'read-meter', holds: ['meter reader'] },
  class: { id: 'class', gesture: 'study', holds: ['notebook'] },
  shelves: { id: 'shelves', gesture: 'stack', holds: ['crate'] },
  shoot: { id: 'shoot', gesture: 'film', holds: ['phone on a stick'] },
  stage: { id: 'stage', gesture: 'perform', holds: ['guitar'] },
  busk: { id: 'busk', gesture: 'perform', holds: ['guitar'] },
  'odd-jobs': { id: 'odd-jobs', gesture: 'carry', holds: ['crate'] },
  flyers: { id: 'flyers', gesture: 'hand-out', holds: ['flyers'] },
  collect: { id: 'collect', gesture: 'inspect', holds: ['cash tin'] },
  'sweep-square': { id: 'sweep-square', gesture: 'sweep', holds: ['broom'] },
  break: { id: 'break', gesture: 'rest', holds: ['mug'] },
};
