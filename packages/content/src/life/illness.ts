/**
 * Falling ill, and the Mend.
 *
 * The first of the two Spells drawn in full, and the involuntary one. It is
 * built to the founder's rule that nothing may happen to a player without
 * warning and without a way to act, so it has three gates before it costs
 * real money:
 *
 * 1. **A cause you can see.** Risk is built out of the needs already on the
 *    HUD and the state of the flat. `packages/sim/src/life/risk.ts` names
 *    every cause it counted, and the screen shows them.
 * 2. **A warning stage.** Off-colour is a day long, costs nothing, and a
 *    remedy or an early night shakes it off for 60 Coins or for free.
 * 3. **A choice when it bites.** Rough can be nursed at home by a roommate
 *    or walked into the Mend for a bill. Only ignoring both ends with being
 *    carried in.
 *
 * The Mend is ours: a small place on the Row with a waiting room and a
 * kettle. No real clinic, hospital, body or service is named here, and the
 * tone stays comic — a raccoon under a blanket, not a medical drama.
 */

import { HOSPITAL } from '../city/places.js';
import { LIFE } from './tuning.js';
import type { SpellDef } from './types.js';

/**
 * The address the Mend has on the map.
 *
 * This was a hook waiting for a place — and the block it named had since
 * been given to the vehicle dealer. The Mend is built now
 * (`packages/content/src/city/hospital.ts`), so the Spell's `placeKey` is
 * the hospital's own id and the chapter's clinic is a door on the Row.
 */
export const THE_MEND_PLACE = HOSPITAL;

export const ILLNESS: SpellDef = {
  id: 'illness',
  kind: 'illness',
  name: 'Off-colour',
  line: 'Something is going round the flat. You may have caught it.',
  drawn: true,
  placeKey: THE_MEND_PLACE,
  onset: {
    how: 'risk',
    warnAt: LIFE.risk.warnAt,
    startAt: LIFE.risk.startAt,
    stageId: 'off-colour',
  },
  stages: [
    {
      id: 'off-colour',
      name: 'Off-colour',
      line: 'A sniffle and a headache. Nothing a day cannot fix.',
      days: 1,
      needRate: { energy: 1.5, sanity: 1.2 },
      awayFromFlat: false,
      careNeeded: 2,
      ifHelped: 'shook-it',
      ifIgnored: 'rough',
    },
    {
      id: 'rough',
      name: 'Properly ill',
      line: 'Now it means it. Standing up is a project.',
      days: 2,
      needRate: { energy: 1.8, hunger: 1.3, hygiene: 1.4, sanity: 1.4 },
      awayFromFlat: false,
      careNeeded: 4,
      ifHelped: 'mending',
      ifIgnored: 'carried-in',
    },
    {
      id: 'at-the-mend',
      name: 'At the Mend',
      line: 'A chair, a blanket, and somebody who knows what it is.',
      days: 1,
      needGain: { energy: 2, hunger: 1 },
      awayFromFlat: true,
      then: 'mending',
    },
    {
      id: 'carried-in',
      name: 'Carried in',
      line: 'You did not walk there. Two of them carried the blanket.',
      days: 2,
      needGain: { energy: 2, hunger: 1 },
      awayFromFlat: true,
      then: 'carried-back',
    },
    {
      id: 'mending',
      name: 'Mending',
      line: 'Home, wrapped up, bossed about. It is working.',
      days: 2,
      needGain: { energy: 1.5, sanity: 0.8 },
      awayFromFlat: false,
      ending: 'mended',
    },
  ],
  actions: [
    {
      id: 'remedy',
      label: 'Take a remedy',
      line: 'A sachet off the shelf. Tastes of warm regret.',
      by: 'self',
      stages: ['off-colour', 'rough'],
      costMinor: LIFE.price.remedy,
      care: 2,
      needDeltas: { sanity: 4 },
      outcome: 'Down in one. Your head stops ringing.',
      once: true,
    },
    {
      id: 'early-night',
      label: 'Go to bed early',
      line: 'Eight hours and no arguments about the telly.',
      by: 'self',
      stages: ['off-colour', 'rough'],
      care: 1,
      needDeltas: { energy: 18, social: -6 },
      outcome: 'Lights out at nine. Nobody mocked you. Much.',
    },
    {
      id: 'go-to-mend',
      label: 'Walk into the Mend',
      line: 'They look you over properly and keep you a day.',
      by: 'self',
      stages: ['rough'],
      costMinor: LIFE.price.clinic,
      jump: 'at-the-mend',
      outcome: 'Seen, treated, kept in. The kettle is always on.',
    },
    {
      id: 'soup',
      label: 'Bring them something hot',
      line: 'A bowl of soup and a spoon that is nearly clean.',
      by: 'other',
      stages: ['off-colour', 'rough', 'mending'],
      costMinor: LIFE.price.soup,
      care: 1,
      bond: LIFE.care.bondPerAct,
      needDeltas: { hunger: 22, social: 8 },
      outcome: 'They ate all of it and pretended not to.',
    },
    {
      id: 'sit-with',
      label: 'Sit with them a while',
      line: 'No telly, no phone. Just somebody in the chair.',
      by: 'other',
      stages: ['rough', 'at-the-mend', 'carried-in'],
      care: 1,
      bond: LIFE.care.bondPerAct,
      needDeltas: { social: 14, sanity: 8 },
      outcome: 'You stayed until they fell asleep mid-sentence.',
    },
    {
      id: 'cover-chores',
      label: 'Cover their chores',
      line: 'Their bins, their mugs, their turn at the sink.',
      by: 'other',
      stages: [],
      care: 1,
      bond: LIFE.care.bondPerAct,
      outcome: 'The flat holds. Nobody will ever mention it.',
    },
  ],
  endings: [
    {
      id: 'shook-it',
      name: 'Shook it off',
      line: 'Caught early, gone by lunch. Smug for a week.',
      needDeltas: { sanity: 6 },
      bondPerHelper: 3,
    },
    {
      id: 'mended',
      name: 'Mended',
      line: 'Back on your feet, and slightly nicer about mugs.',
      needDeltas: { energy: 20, sanity: 10 },
      bondPerHelper: 4,
      bondIfAlone: LIFE.care.bondIfAlone,
    },
    {
      id: 'carried-back',
      name: 'Home again',
      line: 'Home, lighter in the jar, with a story to tell.',
      needDeltas: { energy: 16, sanity: 6 },
      moneyDelta: -LIFE.price.carried,
      bondPerHelper: 4,
      bondIfAlone: LIFE.care.bondIfAlone,
    },
  ],
  burden: {
    rentShare: true,
    choresPerDay: 2,
    line: 'Their chores and their rent share are on you.',
  },
};
