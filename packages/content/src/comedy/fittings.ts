/**
 * Bits that only exist because an earlier bit changed the flat.
 *
 * The Bill-Payer's answer to a stolen sandwich is a lock, bought through the
 * real purse and fitted to the fridge (`FITTING_OF_BUY`). From then on the
 * midnight raid is a different bit: the same hungry raccoon at the same
 * hour, meeting a combination. The flat remembers what it paid for.
 */

import {
  at,
  catchCam,
  does,
  enter,
  face,
  freeze,
  go,
  mark,
  say,
  shout,
  sting,
  use,
} from './beats.js';
import type { BitBeat, BitDef, ChoiceDef, ChoiceKind, OutcomeDef, RippleDef } from './types.js';

const out = (beats: readonly BitBeat[], ripple: RippleDef = {}): OutcomeDef => ({ beats, ripple });
const choice = (
  kind: ChoiceKind,
  label: string,
  landed: OutcomeDef,
  flopped?: OutcomeDef,
): ChoiceDef =>
  flopped === undefined ? { kind, label, landed } : { kind, label, landed, flopped };

const THE_COMBINATION: BitDef = {
  id: 'the-combination',
  title: 'The Combination',
  family: 'kitchen',
  scenarios: [1, 4],
  moment: 'caught',
  roles: [
    { role: 'culprit', state: 'awake', fit: { freeloader: 5, nightowl: 3, gymbro: 2 } },
    { role: 'owner', state: 'any', fit: { billpayer: 4, bosslady: 2 } },
    { role: 'witness', state: 'awake', optional: true },
  ],
  when: {
    hours: { from: 1, to: 5 },
    culpritLow: { need: 'hunger', below: 60 },
    facts: ['fridge-locked'],
  },
  setup: [
    go('culprit', at.object('fridge'), 'sneak'),
    use('culprit', 'fridge', 'search'),
    say('culprit', ['One, two, three, four?', 'Birthday? Whose birthday?']),
    mark('culprit', 'sweat'),
    enter('owner', at.room('corridor')),
    freeze('culprit'),
    sting('catch'),
    catchCam('culprit'),
    shout('owner', ['That lock is not a puzzle.', 'Still trying? It is a lock.']),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Admit you were hungry',
      out([face('culprit', 'guilty'), say('culprit', 'I was hungry. I am still hungry.')], {
        needs: [{ who: 'culprit', deltas: { sanity: -3 } }],
        bonds: [{ who: 'owner', toward: 'culprit', warmth: 2, trust: 2 }],
      }),
    ),
    choice(
      'excuse',
      'Say you were checking it works',
      out(
        [
          say('culprit', 'Security check. It passed. Well done.'),
          does('owner', 'cross-arms'),
          say('owner', 'Thank you, I suppose.'),
        ],
        { bonds: [{ who: 'owner', toward: 'culprit', warmth: 1, trust: -1 }] },
      ),
      out(
        [
          say('culprit', 'Security check. It passed. Well done.'),
          does('owner', 'point', 'culprit'),
          say('owner', 'You licked the handle.'),
          sting('trombone'),
        ],
        {
          bonds: [{ who: 'owner', toward: 'culprit', warmth: -5, trust: -6 }],
          nickname: { who: 'culprit', name: 'The Safecracker' },
        },
      ),
    ),
    choice(
      'blame',
      'Say the lock was already open',
      out([say('culprit', 'It was open. I was closing it.'), mark('owner', 'question')], {
        bonds: [{ who: 'owner', toward: 'culprit', trust: -2 }],
      }),
      out(
        [
          say('culprit', 'It was open. I was closing it.'),
          does('owner', 'facepalm'),
          say('owner', 'It is still locked.'),
        ],
        {
          bonds: [{ who: 'owner', toward: 'culprit', warmth: -6, trust: -8 }],
          grudge: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
    choice(
      'run',
      'Run back to bed',
      out([go('culprit', at.room('bedroom-b'), 'run'), does('owner', 'slow-clap')], {
        needs: [{ who: 'owner', deltas: { sanity: -4 } }],
        grudge: { who: 'owner', about: 'culprit' },
      }),
    ),
    choice(
      'amends',
      'Offer to cook everyone breakfast',
      out([use('culprit', 'cooker', 'cook'), say('culprit', 'Unlock it. I will feed everyone.')], {
        cook: { who: 'culprit', recipeId: 'morning-mash' },
        bonds: [{ who: 'owner', toward: 'culprit', warmth: 6, trust: 3 }],
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [does('owner', 'tap-foot'), say('owner', 'Changed the code. Do not bother.')],
    },
  ],
  cooldownDays: 2,
  weight: 3,
};

/** Bits that a fitting on the flat makes possible. */
export const FITTING_BITS: readonly BitDef[] = [THE_COMBINATION];
