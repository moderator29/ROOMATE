/**
 * A night out at the Tin Lantern.
 *
 * The second Spell drawn in full, and the chosen one. Where illness arrives
 * because nobody washed up, this is walked into on purpose — so the rule it
 * keeps is the other half of the founder's: it states what it will cost
 * before anybody commits. `quoteNight` in `packages/sim/src/life/night.ts`
 * adds up the door, a round for everybody who came and the ride home, and
 * the screen shows that figure on the button.
 *
 * It runs the same framework as illness, which is the point: a stage that
 * bends the needs, a stage the next morning that a roommate can soften, and
 * an ending that depends on whether anybody bothered. Going out together is
 * what moves a bond fastest in the whole game, and that is deliberate.
 *
 * The Tin Lantern is ours: a room over a shop with a sticky floor and one
 * good song. No real club, brand, drink or place is named, and nothing here
 * reads as anything but a cartoon raccoon dancing badly.
 */

import { LIFE } from './tuning.js';
import type { SpellDef } from './types.js';

/**
 * The address the Tin Lantern wants on the map.
 *
 * The city lane owns `places.ts`, so this is the hook, not the place. The
 * chapter runs today from the Life screen; the day a venue exists at this
 * key, the same Spell is what walking through the door starts.
 */
export const TIN_LANTERN_PLACE = 'mainland/riverside/market-row/block-h/tin-lantern';

export const NIGHT_OUT: SpellDef = {
  id: 'night-out',
  kind: 'night',
  name: 'A night out',
  line: 'The Tin Lantern. Sticky floor, one good song, late.',
  drawn: true,
  placeKey: TIN_LANTERN_PLACE,
  onset: { how: 'chosen', stageId: 'out' },
  stages: [
    {
      id: 'out',
      name: 'Out',
      line: 'Loud, warm, and nobody here knows about the washing up.',
      days: 0.25,
      needRate: { energy: 2.2, hygiene: 1.8 },
      needGain: { social: 9, sanity: 4 },
      awayFromFlat: true,
      then: 'morning-after',
    },
    {
      id: 'morning-after',
      name: 'The morning after',
      line: 'The flat is too bright and the kettle is too loud.',
      days: 0.5,
      needRate: { energy: 1.6, hygiene: 1.2, sanity: 1.3 },
      awayFromFlat: false,
      careNeeded: 1,
      ifHelped: 'worth-it',
      ifIgnored: 'rough-morning',
    },
  ],
  actions: [
    {
      id: 'dance',
      label: 'Get on the floor',
      line: 'Your one move. Everybody has seen it. Nobody minds.',
      by: 'self',
      stages: ['out'],
      needDeltas: { social: 12, sanity: 8, energy: -12, hygiene: -8 },
      outcome: 'Three songs. Your knees will send an invoice.',
      once: true,
    },
    {
      id: 'one-more',
      label: 'Stay for one more',
      line: 'A last round for everybody. It is never a last round.',
      by: 'self',
      stages: ['out'],
      costMinor: LIFE.night.round,
      needDeltas: { social: 10, sanity: 6, energy: -10 },
      outcome: 'One more, then. The jar noticed.',
      once: true,
    },
    {
      id: 'call-it',
      label: 'Call it a night',
      line: 'Coat, door, home. While you still can.',
      by: 'self',
      stages: ['out'],
      jump: 'morning-after',
      needDeltas: { energy: 8 },
      outcome: 'In bed before midnight. A personal best.',
    },
    {
      id: 'fry-up',
      label: 'Make something greasy',
      line: 'Whatever is in the pan, in whatever order.',
      by: 'self',
      stages: ['morning-after'],
      care: 1,
      needDeltas: { hunger: 26, energy: 8, hygiene: -4 },
      outcome: 'Eaten standing up. Immediately better.',
    },
    {
      id: 'water-and-bread',
      label: 'Leave them water and bread',
      line: 'By the bed, where they will find it eventually.',
      by: 'other',
      stages: ['morning-after'],
      care: 1,
      bond: LIFE.care.bondPerAct,
      needDeltas: { hunger: 14, energy: 6, social: 6 },
      outcome: 'They drank all of it and said nothing. That is thanks.',
    },
  ],
  endings: [
    {
      id: 'worth-it',
      name: 'Worth it',
      line: 'A good night, a soft morning, and nobody fell out.',
      needDeltas: { social: 10, sanity: 8 },
      bondPerHelper: 3,
    },
    {
      id: 'rough-morning',
      name: 'Rough morning',
      line: 'Worth it last night. Debatable this morning.',
      needDeltas: { energy: -10, sanity: -6 },
    },
  ],
  burden: {
    rentShare: false,
    choresPerDay: 1,
    line: 'Their washing up is waiting. It is very patient.',
  },
};
