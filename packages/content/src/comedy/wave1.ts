/**
 * Wave 1: the kitchen at three in the morning, and the flat's own week
 * (`docs/design/COMEDY.md` §5). Seventeen bits, from the founder's library
 * (`docs/refs/chat-prompts/2026-12-14-comedy-chaos-scenario-library.md`).
 * Each one needs only the flat, the four flatmates and props built in code.
 *
 * A bit is a want, a catch, a choice and a ripple. The beats are stage
 * directions, staged by World. A `say` with several lines escalates: the
 * second time this culprit does it inside a week, the second line is used.
 *
 * Money moves only through the real purse (`buy`) and the real larder
 * (`cook`). No line here names a figure.
 */

import {
  at,
  catchCam,
  chase,
  does,
  eat,
  enter,
  face,
  fall,
  freeze,
  getUp,
  go,
  hide,
  leave,
  look,
  lookAt,
  mark,
  pause,
  place,
  remove,
  say,
  shout,
  slip,
  sting,
  use,
  withPrev,
} from './beats.js';
import type {
  BitBeat,
  BitDef,
  BondRipple,
  ChoiceDef,
  ChoiceKind,
  NeedRipple,
  OutcomeDef,
  RippleDef,
  RoleDef,
} from './types.js';

const out = (beats: readonly BitBeat[], ripple: RippleDef = {}): OutcomeDef => ({ beats, ripple });
const choice = (
  kind: ChoiceKind,
  label: string,
  landed: OutcomeDef,
  flopped?: OutcomeDef,
): ChoiceDef =>
  flopped === undefined ? { kind, label, landed } : { kind, label, landed, flopped };

/* The usual cast. Fit says who the library wrote it for; anybody can be cast. */
const culprit = (fit: RoleDef['fit'] = {}, state: RoleDef['state'] = 'awake'): RoleDef => ({
  role: 'culprit',
  state,
  fit,
});
const owner = (fit: RoleDef['fit'] = {}, state: RoleDef['state'] = 'awake'): RoleDef => ({
  role: 'owner',
  state,
  fit,
});
const witness: RoleDef = { role: 'witness', state: 'awake', optional: true };
const authority: RoleDef = {
  role: 'authority',
  state: 'awake',
  fit: { bosslady: 6, boss: 3 },
  optional: true,
};

/* Ripples used again and again. */
const sheepish: readonly NeedRipple[] = [{ who: 'culprit', deltas: { sanity: -4, social: 2 } }];
const mended = (warmth: number): readonly BondRipple[] => [
  { who: 'owner', toward: 'culprit', warmth, trust: 3 },
];
const soured = (warmth: number, trust: number): readonly BondRipple[] => [
  { who: 'owner', toward: 'culprit', warmth: -warmth, trust: -trust },
];

/* ------------------------------------------------------------------ #1 + #4 */

const MIDNIGHT_THIEF: BitDef = {
  id: 'midnight-thief',
  title: 'The Midnight Snack',
  family: 'kitchen',
  scenarios: [1, 4],
  moment: 'food-stolen',
  roles: [
    culprit({ freeloader: 5, nightowl: 3, gymbro: 2 }),
    /* Asleep or not: the owner is the one who wakes up and walks in. */
    owner({ billpayer: 3, bosslady: 2, boss: 2 }, 'any'),
    witness,
  ],
  when: {
    hours: { from: 1, to: 5 },
    culpritLow: { need: 'hunger', below: 60 },
    facts: ['labelled-food'],
    withoutScar: 'fridge-lock',
    /* With the lock on, the raid is `the-combination` instead. */
    withoutFacts: ['fridge-locked'],
  },
  setup: [
    go('culprit', at.object('fridge'), 'sneak'),
    use('culprit', 'fridge', 'open'),
    eat('culprit', 'mystery-sandwich'),
    place('sauce-face', at.role('culprit')),
    enter('owner', at.room('corridor')),
    freeze('culprit'),
    withPrev(sting('catch')),
    catchCam('culprit'),
    hide('culprit', 'mystery-sandwich'),
    shout('owner', ['That was mine. It had my name on it.', 'Again? It had a label on it!']),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Say sorry and hand it back',
      out(
        [
          face('culprit', 'guilty'),
          say('culprit', 'Sorry. I will replace it tomorrow.'),
          remove('sauce-face', at.role('culprit')),
        ],
        { needs: sheepish, bonds: mended(2) },
      ),
    ),
    choice(
      'excuse',
      'Make up an excuse',
      out(
        [
          say('culprit', 'I am only testing your food. Safety first.'),
          say('owner', 'At this hour?'),
          say('culprit', "Food poisoning doesn't respect office hours."),
          mark('owner', 'question'),
        ],
        { bonds: [{ who: 'owner', toward: 'culprit', warmth: 1, trust: -2 }] },
      ),
      out(
        [
          say('culprit', 'I am only testing your food. Safety first.'),
          does('owner', 'point', 'culprit'),
          say('owner', 'You have sauce all over your face.'),
          sting('trombone'),
        ],
        { bonds: soured(6, 8), nickname: { who: 'culprit', name: 'The Night Chef' } },
      ),
    ),
    choice(
      'blame',
      'Blame a flatmate',
      out(
        [
          /* The blamed one is in the room before he is blamed (COM-078). */
          enter('witness', at.room('corridor')),
          does('culprit', 'point', 'witness'),
          say('culprit', 'I caught them. I was confiscating it.'),
        ],
        { bonds: [{ who: 'owner', toward: 'witness', trust: -6 }] },
      ),
      out(
        [
          enter('witness', at.room('corridor')),
          does('culprit', 'point', 'witness'),
          say('witness', 'I have been asleep for hours.'),
          does('owner', 'facepalm'),
        ],
        {
          bonds: [...soured(8, 10), { who: 'witness', toward: 'culprit', warmth: -8 }],
          grudge: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
    choice(
      'run',
      'Run for it with the sandwich',
      out(
        [
          go('culprit', at.room('bedroom-b'), 'run'),
          withPrev(chase('owner', 'culprit')),
          slip('owner'),
          fall('owner'),
          withPrev(sting('fall')),
          getUp('owner'),
        ],
        {
          needs: [
            { who: 'culprit', deltas: { hunger: 12 } },
            { who: 'owner', deltas: { sanity: -6 } },
          ],
          grudge: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
    choice(
      'amends',
      'Cook everyone breakfast to make up',
      out([use('culprit', 'cooker', 'cook'), say('culprit', 'Breakfast. For everyone. On me.')], {
        cook: { who: 'culprit', recipeId: 'morning-mash' },
        bonds: mended(8),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [look('owner', 'culprit'), say('owner', 'Morning. Hungry, are we?')],
    },
  ],
  cooldownDays: 3,
  weight: 3,
};

/* ------------------------------------------------------------------ #3 */

const LAST_SLICE: BitDef = {
  id: 'last-slice',
  title: 'The Last Slice',
  family: 'kitchen',
  scenarios: [3, 120],
  moment: 'food-stolen',
  roles: [culprit({ freeloader: 3, boss: 2 }), owner({ gymbro: 2, billpayer: 2 }), witness],
  when: { hours: { from: 18, to: 24 }, facts: ['pizza-in'] },
  setup: [
    place('pizza-box', at.object('table')),
    place('last-slice', at.object('table')),
    go('culprit', at.object('table')),
    withPrev(go('owner', at.object('table'))),
    look('culprit', 'owner'),
    withPrev(look('owner', 'culprit')),
    pause(1600),
    does('culprit', 'phone-call'),
    say('culprit', 'Sorry, I have to take this.'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Split it down the middle',
      out(
        [say('culprit', 'Half each. Like grown-ups.'), remove('last-slice', at.object('table'))],
        {
          bonds: mended(4),
        },
      ),
    ),
    choice(
      'excuse',
      'Keep up the phone call',
      out([say('culprit', 'Yes. Urgent. Pizza related.'), eat('culprit', 'last-slice')], {
        needs: [{ who: 'culprit', deltas: { hunger: 8 } }],
      }),
      out(
        [
          does('owner', 'point', 'culprit'),
          say('owner', 'Your screen is off.'),
          catchCam('culprit'),
          sting('trombone'),
        ],
        { bonds: soured(5, 6), nickname: { who: 'culprit', name: 'Captain Sharing' } },
      ),
    ),
    choice(
      'blame',
      'Say someone already called it',
      out([say('culprit', 'It is reserved. Not by me. Allegedly.')], {
        bonds: [{ who: 'owner', toward: 'witness', trust: -3 }],
      }),
      out([say('witness', 'I never called anything.'), mark('owner', 'anger')], {
        bonds: soured(6, 6),
      }),
    ),
    choice(
      'run',
      'Grab it and run',
      out(
        [
          eat('culprit', 'last-slice'),
          go('culprit', at.room('corridor'), 'run'),
          withPrev(chase('owner', 'culprit')),
        ],
        {
          needs: [{ who: 'culprit', deltas: { hunger: 8 } }],
          grudge: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
    choice(
      'amends',
      'Offer it to them, very nobly',
      out([does('culprit', 'shrug'), say('culprit', 'You have it. I am on a diet.')], {
        needs: [{ who: 'owner', deltas: { hunger: 8 } }],
        bonds: mended(6),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [say('owner', 'I am calling the last slice. Now. In advance.')],
    },
  ],
  cooldownDays: 4,
  weight: 2,
};

/* ------------------------------------------------------------------ #5 + #130 */

const MIDNIGHT_CHEF: BitDef = {
  id: 'midnight-chef',
  title: 'The Smoky Flavour',
  family: 'kitchen',
  scenarios: [5, 130],
  moment: 'noise',
  roles: [
    culprit({ nightowl: 5, freeloader: 3 }),
    owner({ billpayer: 2, bosslady: 2 }, 'asleep'),
    authority,
  ],
  when: { hours: { from: 1, to: 4 }, culpritLow: { need: 'hunger', below: 70 } },
  setup: [
    go('culprit', at.object('cooker')),
    use('culprit', 'cooker', 'cook'),
    place('burnt-toast', at.object('cooker')),
    place('smoke', at.object('cooker')),
    sting('alarm'),
    mark('culprit', 'sweat'),
    enter('owner', at.room('corridor')),
    does('owner', 'waft'),
    shout('owner', ['Why is the alarm going off?', 'Not the alarm again!']),
    catchCam('culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Open a window and apologise',
      out(
        [
          use('culprit', 'glazing', 'open'),
          say('culprit', 'Sorry. I burnt it. Go back to bed.'),
          remove('smoke', at.object('cooker')),
        ],
        { needs: sheepish, bonds: mended(1) },
      ),
    ),
    choice(
      'excuse',
      'It is a new smoky flavour',
      out(
        [
          say('culprit', 'I was trying a new smoky flavour.'),
          eat('owner', 'burnt-toast'),
          face('owner', 'wide'),
        ],
        { bonds: [{ who: 'owner', toward: 'culprit', warmth: 2 }] },
      ),
      out(
        [
          say('culprit', 'I was trying a new smoky flavour.'),
          say('owner', 'It is charcoal.'),
          sting('trombone'),
        ],
        {
          bonds: soured(5, 4),
          nickname: { who: 'culprit', name: 'Smoky Flavour' },
          scar: 'smoke-stain',
          cleanliness: -4,
        },
      ),
    ),
    choice(
      'blame',
      'Blame the toaster',
      out([does('culprit', 'point'), say('culprit', 'The toaster has been acting strange.')], {
        bonds: [{ who: 'owner', toward: 'culprit', trust: -2 }],
      }),
      out([say('owner', 'We do not own a toaster.'), does('owner', 'facepalm')], {
        bonds: soured(5, 6),
      }),
    ),
    choice(
      'run',
      'Leave the toast and go to bed',
      out([leave('culprit', at.room('bedroom-a'), true), say('owner', 'Unbelievable.')], {
        cleanliness: -6,
        scar: 'smoke-stain',
        grudge: { who: 'owner', about: 'culprit' },
      }),
    ),
    choice(
      'amends',
      'Make proper breakfast for everyone',
      out(
        [
          use('culprit', 'cooker', 'cook'),
          say('culprit', 'Second attempt. Breakfast. For the flat.'),
        ],
        {
          cook: { who: 'culprit', recipeId: 'morning-mash' },
          bonds: mended(6),
          fond: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [does('owner', 'sniff'), say('owner', 'The flat still smells smoky. Thanks, chef.')],
    },
  ],
  cooldownDays: 4,
  weight: 2,
};

/* ------------------------------------------------------------------ #6 */

const MISSING_MILK: BitDef = {
  id: 'missing-milk',
  title: 'The Milk Situation',
  family: 'kitchen',
  scenarios: [6],
  moment: 'mystery',
  roles: [culprit({ freeloader: 3, gymbro: 3 }), owner({ billpayer: 3, bosslady: 2 }), witness],
  when: { hours: { from: 7, to: 11 }, facts: ['milk-in'] },
  setup: [
    go('owner', at.object('fridge')),
    use('owner', 'fridge', 'open'),
    place('milk-carton', at.object('fridge')),
    face('owner', 'shock'),
    shout('owner', ['Who finished the milk?', 'The milk. Again.']),
    look('owner', 'witness'),
    say('witness', 'Do not look at me.'),
    look('owner', 'culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Admit it and buy more',
      out([say('culprit', 'It was me. I will get more.')], {
        buy: { who: 'culprit', buyableId: 'fresh-milk' },
        bonds: mended(3),
      }),
    ),
    choice(
      'excuse',
      'Say the milk went off',
      out([say('culprit', 'It had gone off. I saved you.'), mark('owner', 'question')], {
        bonds: [{ who: 'owner', toward: 'culprit', trust: -1 }],
      }),
      out(
        [
          say('culprit', 'It had gone off. I saved you.'),
          place('milk-carton', at.role('culprit')),
          say('owner', 'Then why is there a moustache on you?'),
          sting('reveal'),
        ],
        { bonds: soured(5, 8), nickname: { who: 'culprit', name: 'The Milkman' } },
      ),
    ),
    choice(
      'blame',
      'Blame the witness',
      out([does('culprit', 'point', 'witness'), say('culprit', 'They have a cereal problem.')], {
        bonds: [{ who: 'owner', toward: 'witness', trust: -6 }],
      }),
      out([say('witness', 'I am lactose intolerant.'), does('owner', 'facepalm')], {
        bonds: soured(6, 8),
        grudge: { who: 'witness', about: 'culprit' },
      }),
    ),
    choice(
      'run',
      'Slip away to the bathroom',
      out([leave('culprit', at.room('bathroom'), true)], {
        grudge: { who: 'owner', about: 'culprit' },
      }),
    ),
    choice(
      'amends',
      'Make everyone a drink without milk',
      out([use('culprit', 'kettle', 'switch'), say('culprit', 'Black tea. Very fashionable.')], {
        bonds: mended(4),
        needs: [{ who: 'owner', deltas: { sanity: 3 } }],
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'culprit',
      beats: [
        go('culprit', at.object('fridge'), 'sneak'),
        eat('culprit', 'milk-carton'),
        sting('reveal'),
      ],
    },
  ],
  cooldownDays: 4,
  weight: 2,
};

/* ------------------------------------------------------------------ #34 */

const INVISIBLE_CLEANER: BitDef = {
  id: 'invisible-cleaner',
  title: 'The Invisible Cleaner',
  family: 'chores',
  scenarios: [34],
  moment: 'mess',
  roles: [
    culprit({ freeloader: 4, cryptodegen: 2, boss: 2 }),
    owner({ bosslady: 4, billpayer: 3 }),
  ],
  when: { hours: { from: 10, to: 20 }, facts: ['chores-due'], cleanlinessBelow: 70 },
  setup: [
    place('bin-bag', at.room('living')),
    go('culprit', at.room('living')),
    does('culprit', 'stretch'),
    go('culprit', at.object('sofa')),
    place('bin-bag', at.object('sofa')),
    say('culprit', ['Done. The room is clean.', 'Done again. Spotless. Do not check.']),
    enter('owner', at.room('corridor')),
    lookAt('owner', at.object('sofa')),
    freeze('owner'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Admit it and clean properly',
      out([say('culprit', 'Fine. Properly this time.'), remove('bin-bag', at.object('sofa'))], {
        cleanliness: 8,
        needs: [{ who: 'culprit', deltas: { energy: -6 } }],
        bonds: mended(3),
      }),
    ),
    choice(
      'excuse',
      'Call it a new layout',
      out([say('culprit', 'It is a new layout. Very minimal.'), mark('owner', 'question')], {}),
      out(
        [
          say('culprit', 'It is a new layout.'),
          say('owner', 'It is a bin bag on the sofa.'),
          sting('trombone'),
        ],
        {
          bonds: soured(4, 6),
          nickname: { who: 'culprit', name: 'The Invisible Cleaner' },
        },
      ),
    ),
    choice(
      'blame',
      'Say the dog moved it',
      out([say('culprit', 'The dog keeps moving it back.')], {}),
      out([say('owner', 'The dog was out with me.'), does('owner', 'cross-arms')], {
        bonds: soured(5, 6),
      }),
    ),
    choice(
      'run',
      'Remember an urgent errand',
      out([leave('culprit', at.door, true)], { grudge: { who: 'owner', about: 'culprit' } }),
    ),
    choice(
      'amends',
      'Clean the whole flat',
      out(
        [say('culprit', 'Everything. Even under things.'), remove('bin-bag', at.object('sofa'))],
        {
          cleanliness: 14,
          needs: [{ who: 'culprit', deltas: { energy: -12 } }],
          bonds: mended(7),
          fond: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [
        lookAt('owner', at.object('sofa')),
        say('owner', 'Checking under the cushions. Just in case.'),
      ],
    },
  ],
  cooldownDays: 3,
  weight: 2,
};

/* ------------------------------------------------------------------ #37 */

const BATHROOM_OCCUPATION: BitDef = {
  id: 'bathroom-occupation',
  title: 'The Bathroom Siege',
  family: 'chores',
  scenarios: [37],
  moment: 'occupation',
  roles: [culprit({ influencer: 4, boss: 2, gymbro: 2 }), owner({ billpayer: 3 }), witness],
  when: { hours: { from: 6, to: 10 } },
  setup: [
    go('culprit', at.room('bathroom')),
    use('culprit', 'shower', 'switch'),
    go('owner', at.room('corridor')),
    use('owner', 'door', 'knock'),
    go('witness', at.room('corridor')),
    does('owner', 'tap-foot'),
    withPrev(does('witness', 'tap-foot')),
    shout('owner', ['Some of us have jobs!', 'Two hours. Again. Come out.']),
    enter('culprit', at.room('bathroom')),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Apologise and let them in',
      out([say('culprit', 'Sorry. All yours. Mind the steam.')], { bonds: mended(2) }),
    ),
    choice(
      'excuse',
      'I was just getting ready',
      out([say('culprit', 'I was just getting ready.'), does('owner', 'shrug')], {}),
      out(
        [
          say('culprit', 'I was just getting ready.'),
          say('owner', 'For what? A wedding?'),
          sting('trombone'),
        ],
        {
          bonds: soured(4, 4),
          scar: 'bathroom-timer',
          nickname: { who: 'culprit', name: 'The Siege' },
        },
      ),
    ),
    choice(
      'blame',
      'Blame the hot water',
      out([say('culprit', 'The water takes ages to warm up.')], {}),
      out([say('witness', 'It is boiling. I can see the steam.')], { bonds: soured(4, 6) }),
    ),
    choice(
      'run',
      'Lock the door again',
      out([leave('culprit', at.room('bathroom'), true), shout('owner', 'Unbelievable!')], {
        needs: [{ who: 'owner', deltas: { hygiene: -8, sanity: -6 } }],
        grudge: { who: 'owner', about: 'culprit' },
        scar: 'bathroom-timer',
      }),
    ),
    choice(
      'amends',
      'Make them a coffee for the wait',
      out([use('culprit', 'kettle', 'switch'), say('culprit', 'Coffee. For the queue.')], {
        bonds: mended(5),
        needs: [{ who: 'owner', deltas: { energy: 6 } }],
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [go('owner', at.room('bathroom'), 'run'), say('owner', 'First. For once. First!')],
    },
  ],
  cooldownDays: 3,
  weight: 2,
};

/* ------------------------------------------------------------------ #38 */

const FAKE_CHORE: BitDef = {
  id: 'fake-chore',
  title: 'The Tick Box',
  family: 'chores',
  scenarios: [38],
  moment: 'lie',
  roles: [culprit({ freeloader: 4, boss: 3 }), owner({ bosslady: 5, billpayer: 3 })],
  when: { hours: { from: 9, to: 21 }, facts: ['chores-due'] },
  setup: [
    place('rota', at.object('pinboard')),
    go('culprit', at.object('pinboard'), 'sneak'),
    does('culprit', 'clipboard'),
    say('culprit', 'Done, done and done.', 'whisper'),
    go('owner', at.object('pinboard')),
    lookAt('owner', at.object('sink')),
    look('owner', 'culprit'),
    catchCam('culprit'),
    say('owner', ['The dishes are still in the sink.', 'Ticked again. Washed again? No.']),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Untick it and do the dishes',
      out([use('culprit', 'sink', 'open'), say('culprit', 'Doing them now. Watch me.')], {
        cleanliness: 6,
        needs: [{ who: 'culprit', deltas: { energy: -4 } }],
        bonds: mended(2),
      }),
    ),
    choice(
      'excuse',
      'Say you ticked it in advance',
      out([say('culprit', 'I tick in advance. It is motivating.')], {}),
      out(
        [
          say('culprit', 'I tick in advance. It is motivating.'),
          say('owner', 'That is called lying.'),
          sting('trombone'),
        ],
        { bonds: soured(5, 8), scar: 'rota-on-wall' },
      ),
    ),
    choice(
      'blame',
      'Say someone ticked it for you',
      out([say('culprit', 'That is not my handwriting.')], {}),
      out([say('owner', 'It is your handwriting. And your pen.')], { bonds: soured(6, 8) }),
    ),
    choice(
      'run',
      'Pretend to hear the doorbell',
      out([leave('culprit', at.door, true)], {
        grudge: { who: 'owner', about: 'culprit' },
        scar: 'rota-on-wall',
      }),
    ),
    choice(
      'amends',
      'Do your chores and theirs',
      out([use('culprit', 'sink', 'open'), say('culprit', 'Yours too. Consider it interest.')], {
        cleanliness: 10,
        needs: [{ who: 'culprit', deltas: { energy: -8 } }],
        bonds: mended(7),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [
        lookAt('owner', at.object('pinboard')),
        say('owner', 'I check the sink before the rota now.'),
      ],
    },
  ],
  cooldownDays: 3,
  weight: 2,
};

/* ------------------------------------------------------------------ #39 */

const RUBBISH_ARGUMENT: BitDef = {
  id: 'rubbish-argument',
  title: 'The Bin Debate',
  family: 'chores',
  scenarios: [39],
  moment: 'argument',
  roles: [culprit({ boss: 3, freeloader: 3 }), owner({ bosslady: 3, billpayer: 2 }), witness],
  when: { hours: { from: 8, to: 22 }, facts: ['bin-full'] },
  setup: [
    place('bin-bag', at.object('bin-bag')),
    go('culprit', at.object('bin-bag')),
    withPrev(go('owner', at.object('bin-bag'))),
    does('owner', 'point', 'culprit'),
    say('owner', 'Your turn.'),
    does('culprit', 'argue', 'owner'),
    say('culprit', ['I did it last week.', 'I did it last week. Both weeks.']),
    say('owner', 'You did it last month.'),
    pause(1200),
    say('witness', 'You could have done it twice by now.'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Take it out',
      out([go('culprit', at.door), say('culprit', 'Fine. Under protest.')], {
        cleanliness: 5,
        bonds: mended(2),
      }),
    ),
    choice(
      'excuse',
      'Say you have a bad back',
      out([does('culprit', 'stretch'), say('culprit', 'My back. Doctor said no bins.')], {}),
      out([say('witness', 'You carried the sofa yesterday.'), sting('trombone')], {
        bonds: soured(4, 5),
      }),
    ),
    choice(
      'blame',
      'Insist it is the witness',
      out([does('culprit', 'point', 'witness'), say('culprit', 'It is their turn, actually.')], {
        bonds: [{ who: 'witness', toward: 'culprit', warmth: -3 }],
      }),
      out([say('witness', 'I am not even in this.'), mark('witness', 'anger')], {
        bonds: [{ who: 'witness', toward: 'culprit', warmth: -8 }],
        grudge: { who: 'witness', about: 'culprit' },
      }),
    ),
    choice(
      'run',
      'Walk off mid-sentence',
      out([leave('culprit', at.room('bedroom-a'), true), shout('owner', 'We are not finished!')], {
        grudge: { who: 'owner', about: 'culprit' },
      }),
    ),
    choice(
      'amends',
      'Take it out and clean the bin',
      out([go('culprit', at.door), say('culprit', 'And I washed the bin. You are welcome.')], {
        cleanliness: 10,
        bonds: mended(6),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [say('owner', 'Bin. Your turn. I wrote it down.')],
    },
  ],
  cooldownDays: 3,
  weight: 2,
};

/* ------------------------------------------------------------------ #42 + #44 */

const INSPECTION: BitDef = {
  id: 'inspection',
  title: 'The Inspection',
  family: 'clash',
  scenarios: [42, 44],
  moment: 'meeting',
  roles: [
    { role: 'authority', state: 'awake', fit: { bosslady: 8, boss: 2 } },
    culprit({ freeloader: 3, boss: 3, nightowl: 2 }),
    witness,
  ],
  when: { hours: { from: 9, to: 20 }, cleanlinessBelow: 85 },
  setup: [
    does('authority', 'clipboard'),
    go('authority', at.object('coffee-table')),
    lookAt('authority', at.object('coffee-table')),
    freeze('authority'),
    mark('authority', 'exclaim'),
    does('authority', 'blow-whistle'),
    shout('authority', ['Emergency house meeting. One stain.', 'Another stain. Another meeting.']),
    go('culprit', at.room('living')),
    withPrev(go('witness', at.room('living'))),
    say('authority', 'This stain. Whose is it?'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Admit it and scrub it',
      out([say('culprit', 'Mine. Scrubbing it now.')], {
        cleanliness: 4,
        bonds: [{ who: 'authority', toward: 'culprit', warmth: 3, trust: 3 }],
      }),
    ),
    choice(
      'excuse',
      'Call it a design feature',
      out([say('culprit', 'It is a design feature. Rustic.')], {}),
      out([say('authority', 'Rustic. Rota. Your name. Every day.'), sting('trombone')], {
        scar: 'rota-on-wall',
        bonds: [{ who: 'authority', toward: 'culprit', trust: -6 }],
      }),
    ),
    choice(
      'blame',
      'Ask who appointed her',
      out(
        [
          does('culprit', 'argue', 'authority'),
          say('culprit', 'Excuse me. Who appointed you?'),
          say('witness', 'You appointed yourself!'),
          mark('authority', 'anger'),
        ],
        {
          bonds: [{ who: 'witness', toward: 'culprit', warmth: 5 }],
          needs: [{ who: 'authority', deltas: { sanity: -4 } }],
        },
      ),
      out(
        [
          say('culprit', 'Who appointed you?'),
          say('authority', 'The rota did. Which you have not read.'),
          sting('trombone'),
        ],
        { scar: 'rota-on-wall', bonds: [{ who: 'authority', toward: 'culprit', warmth: -8 }] },
      ),
    ),
    choice(
      'run',
      'Leave the meeting',
      out([leave('culprit', at.door, true), shout('authority', 'Minutes will be taken!')], {
        grudge: { who: 'authority', about: 'culprit' },
      }),
    ),
    choice(
      'amends',
      'Volunteer to clean the whole flat',
      out([say('culprit', 'I will do the lot. Today.')], {
        cleanliness: 12,
        needs: [{ who: 'culprit', deltas: { energy: -10 } }],
        bonds: [{ who: 'authority', toward: 'culprit', warmth: 8, trust: 4 }],
        fond: { who: 'authority', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'authority',
      beats: [
        does('authority', 'clipboard'),
        say('authority', 'Follow-up inspection. Nobody move.'),
      ],
    },
  ],
  cooldownDays: 4,
  weight: 3,
};

/* ------------------------------------------------------------------ #57 */

const THERMOSTAT_WAR: BitDef = {
  id: 'thermostat-war',
  title: 'The Thermostat War',
  family: 'weather',
  scenarios: [57],
  moment: 'bill',
  roles: [culprit({ nightowl: 3, freeloader: 3 }), owner({ billpayer: 6 })],
  when: { facts: ['cold-out'], withoutScar: 'thermostat-sign' },
  setup: [
    go('culprit', at.room('corridor'), 'sneak'),
    look('culprit', 'owner'),
    does('culprit', 'whistle'),
    mark('culprit', 'smoke'),
    go('owner', at.room('corridor'), 'sneak'),
    does('owner', 'whistle'),
    pause(1200),
    enter('culprit', at.room('corridor')),
    freeze('culprit'),
    withPrev(freeze('owner')),
    catchCam('culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Agree on a temperature',
      out([say('culprit', 'Middle setting. Shake on it.'), does('owner', 'shrug')], {
        bonds: mended(4),
      }),
    ),
    choice(
      'excuse',
      'Say you were checking it works',
      out([say('culprit', 'Just testing it. Works great.')], {}),
      out([say('owner', 'You have been testing it all week.'), sting('trombone')], {
        scar: 'thermostat-sign',
        bonds: soured(4, 6),
      }),
    ),
    choice(
      'blame',
      'Blame the weather',
      out([say('culprit', 'It is the weather. Not me.')], {}),
      out([say('owner', 'The weather does not have paws.')], { bonds: soured(4, 6) }),
    ),
    choice(
      'run',
      'Turn it up and run',
      out(
        [go('culprit', at.room('bedroom-b'), 'run'), place('thermostat-sign', at.room('corridor'))],
        {
          scar: 'thermostat-sign',
          needs: [
            { who: 'culprit', deltas: { sanity: 4 } },
            { who: 'owner', deltas: { sanity: -6 } },
          ],
          grudge: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
    choice(
      'amends',
      'Put on a jumper instead',
      out([does('culprit', 'shrug'), say('culprit', 'Jumper on. Thermostat down. Happy?')], {
        needs: [{ who: 'owner', deltas: { sanity: 6 } }],
        bonds: mended(5),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [
        lookAt('owner', at.room('corridor')),
        say('owner', 'Who touched the dial? Do not answer.'),
      ],
    },
  ],
  cooldownDays: 2,
  weight: 2,
};

/* ------------------------------------------------------------------ #70 */

const GOSSIP_LEAK: BitDef = {
  id: 'gossip-leak',
  title: 'The Leak',
  family: 'social',
  scenarios: [70],
  moment: 'gossip',
  roles: [
    culprit({ influencer: 4, freeloader: 3, boss: 2 }),
    owner({ billpayer: 2, nightowl: 2 }),
    witness,
  ],
  when: { hours: { from: 17, to: 23 } },
  setup: [
    go('owner', at.role('culprit')),
    say('owner', 'Promise not to tell anyone.', 'whisper'),
    say('culprit', 'I would never.'),
    pause(900),
    go('culprit', at.role('witness')),
    say('culprit', 'Do not tell anyone, but.', 'whisper'),
    mark('witness', 'exclaim'),
    enter('owner', at.room('living')),
    say('witness', ['Is it true about you?', 'Is it true? Again?']),
    look('owner', 'culprit'),
    catchCam('culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Admit you told',
      out([say('culprit', 'I told. I am weak. I am sorry.')], {
        bonds: [{ who: 'owner', toward: 'culprit', warmth: 1, trust: -3 }],
      }),
    ),
    choice(
      'excuse',
      'Say it was public knowledge',
      out([say('culprit', 'Everyone already knew. Honestly.')], {}),
      out([say('owner', 'I told you an hour ago.'), sting('trombone')], {
        bonds: soured(6, 10),
        nickname: { who: 'culprit', name: 'The Group Chat' },
      }),
    ),
    choice(
      'blame',
      'Say the witness overheard',
      out(
        [does('culprit', 'point', 'witness'), say('culprit', 'They were listening at the door.')],
        {
          bonds: [{ who: 'owner', toward: 'witness', trust: -6 }],
        },
      ),
      out([say('witness', 'You told me. Just now. Out loud.')], {
        bonds: soured(8, 10),
        grudge: { who: 'owner', about: 'culprit' },
      }),
    ),
    choice(
      'run',
      'Change the subject and leave',
      out([say('culprit', 'Anyway. Lovely weather.'), leave('culprit', at.room('kitchen'), true)], {
        grudge: { who: 'owner', about: 'culprit' },
      }),
    ),
    choice(
      'amends',
      'Tell them a secret of yours',
      out([say('culprit', 'Fair is fair. I cry at cooking shows.', 'whisper')], {
        bonds: mended(5),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [look('owner', 'culprit'), say('owner', 'I have news. Not for you.', 'whisper')],
    },
  ],
  cooldownDays: 4,
  weight: 2,
};

/* ------------------------------------------------------------------ #117 */

const WRONG_BEDROOM: BitDef = {
  id: 'wrong-bedroom',
  title: 'The Wrong Bed',
  family: 'random',
  scenarios: [117],
  moment: 'caught',
  roles: [culprit({ nightowl: 3, freeloader: 3, gymbro: 2 }), owner({}, 'asleep')],
  when: { hours: { from: 0, to: 5 }, culpritLow: { need: 'energy', below: 50 } },
  setup: [
    does('culprit', 'yawn'),
    face('culprit', 'sleepy'),
    go('culprit', at.role('owner'), 'sneak'),
    use('culprit', 'bed', 'lie'),
    mark('culprit', 'zzz'),
    pause(1400),
    mark('owner', 'question'),
    face('owner', 'wide'),
    shout('owner', ['Why are you in my bed?', 'Not again. Out!']),
    catchCam('culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Apologise and stumble out',
      out([say('culprit', 'Wrong room. Sorry. Night.'), leave('culprit', at.room('corridor'))], {
        bonds: mended(1),
        needs: [{ who: 'owner', deltas: { energy: -4 } }],
      }),
    ),
    choice(
      'excuse',
      'Claim you were sleepwalking',
      out([say('culprit', 'Sleepwalking. Medical. Very serious.'), does('owner', 'shrug')], {}),
      out(
        [
          say('owner', 'You brought your own pillow.'),
          place('pillow', at.role('culprit')),
          sting('trombone'),
        ],
        {
          bonds: soured(3, 5),
          nickname: { who: 'culprit', name: 'The Sleepwalker' },
        },
      ),
    ),
    choice(
      'blame',
      'Say this is your bed',
      out([say('culprit', 'This is my bed. You are in the wrong room.')], {
        bonds: [{ who: 'owner', toward: 'culprit', trust: -2 }],
      }),
      out([say('owner', 'My photo is on the wall.'), sting('trombone')], { bonds: soured(4, 6) }),
    ),
    choice(
      'run',
      'Roll off and crawl away',
      out([fall('culprit'), withPrev(sting('fall')), go('culprit', at.room('corridor'), 'sneak')], {
        needs: [{ who: 'culprit', deltas: { energy: -4 } }],
      }),
    ),
    choice(
      'amends',
      'Offer them breakfast in bed',
      out([say('culprit', 'Breakfast in bed. Your bed. Obviously.')], {
        cook: { who: 'culprit', recipeId: 'morning-mash' },
        bonds: mended(5),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [use('owner', 'door', 'close'), say('owner', 'I am locking my door tonight.')],
    },
  ],
  cooldownDays: 5,
  weight: 1,
};

/* ------------------------------------------------------------------ #118 */

const REMOTE_IN_FRIDGE: BitDef = {
  id: 'remote-in-fridge',
  title: 'The Cold Remote',
  family: 'random',
  scenarios: [118],
  moment: 'mystery',
  roles: [culprit({ freeloader: 3, nightowl: 3 }), owner({ bosslady: 3, boss: 3 }), witness],
  when: { hours: { from: 18, to: 23 }, withoutScar: 'remote-on-a-string' },
  setup: [
    go('owner', at.object('sofa')),
    use('owner', 'sofa', 'search'),
    shout('owner', ['Who has the remote?', 'The remote is gone. Again.']),
    does('owner', 'point', 'witness'),
    say('witness', 'I do not even watch television.'),
    does('witness', 'point', 'culprit'),
    go('culprit', at.object('fridge')),
    use('culprit', 'fridge', 'open'),
    place('remote', at.object('fridge')),
    sting('reveal'),
    freeze('culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Admit you put it there',
      out([say('culprit', 'I was holding it when I got a snack.')], { bonds: mended(2) }),
    ),
    choice(
      'excuse',
      'Say you were keeping it fresh',
      out(
        [say('culprit', 'Keeping it fresh. Batteries last longer.'), mark('owner', 'question')],
        {},
      ),
      out([say('owner', 'That is not how batteries work.'), sting('trombone')], {
        bonds: soured(3, 4),
        scar: 'remote-on-a-string',
        nickname: { who: 'culprit', name: 'The Remote Chiller' },
      }),
    ),
    choice(
      'blame',
      'Say the witness hid it',
      out([does('culprit', 'point', 'witness'), say('culprit', 'Classic prank. Not mine.')], {
        bonds: [{ who: 'owner', toward: 'witness', trust: -4 }],
      }),
      out([say('witness', 'It smells of your cheese.')], { bonds: soured(4, 6) }),
    ),
    choice(
      'run',
      'Throw it to them and run',
      out([go('culprit', at.room('corridor'), 'run'), say('owner', 'It is frozen!')], {
        scar: 'remote-on-a-string',
      }),
    ),
    choice(
      'amends',
      'Let them pick what to watch',
      out([say('culprit', 'Your choice tonight. Any show.')], {
        bonds: mended(5),
        needs: [{ who: 'owner', deltas: { sanity: 5 } }],
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [
        go('owner', at.object('fridge')),
        use('owner', 'fridge', 'open'),
        say('owner', 'Just checking.'),
      ],
    },
  ],
  cooldownDays: 5,
  weight: 2,
};

/* ------------------------------------------------------------------ #120 */

const FAKE_PHONE_CALL: BitDef = {
  id: 'fake-phone-call',
  title: 'The Important Call',
  family: 'chores',
  scenarios: [120],
  moment: 'lie',
  roles: [
    culprit({ cryptodegen: 4, boss: 4, freeloader: 2 }),
    owner({ bosslady: 3, billpayer: 3 }),
  ],
  when: { hours: { from: 18, to: 22 }, facts: ['chores-due'] },
  setup: [
    go('owner', at.object('sink')),
    say('owner', 'Your turn for the dishes.'),
    does('culprit', 'phone-call'),
    say('culprit', ['Sorry. Important call. Very important.', 'Another important call. Huge.']),
    go('culprit', at.room('corridor')),
    look('owner', 'culprit'),
    place('phone', at.role('culprit')),
    catchCam('culprit'),
    say('owner', 'Your phone is not even on.'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Hang up on nobody and wash up',
      out([say('culprit', 'Fine. The call can wait.'), use('culprit', 'sink', 'open')], {
        cleanliness: 6,
        bonds: mended(2),
      }),
    ),
    choice(
      'excuse',
      'Say it is a silent call',
      out([say('culprit', 'It is a silent call. Very exclusive.')], {}),
      out([say('owner', 'A silent call. With a dead phone.'), sting('trombone')], {
        bonds: soured(5, 7),
        nickname: { who: 'culprit', name: 'Mister Important' },
      }),
    ),
    choice(
      'blame',
      'Say the landlord is on the line',
      out([say('culprit', 'It is the landlord. Rent stuff.')], {}),
      out([say('owner', 'He does not have your number.')], { bonds: soured(5, 7) }),
    ),
    choice(
      'run',
      'Keep talking and walk out',
      out([leave('culprit', at.door, true)], { grudge: { who: 'owner', about: 'culprit' } }),
    ),
    choice(
      'amends',
      'Wash up and dry up',
      out([use('culprit', 'sink', 'open'), say('culprit', 'Washed. Dried. Stacked. Admire it.')], {
        cleanliness: 10,
        bonds: mended(6),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [does('owner', 'phone-call'), say('owner', 'Hello? Yes. It is for the dishes.')],
    },
  ],
  cooldownDays: 3,
  weight: 2,
};

/* ------------------------------------------------------------------ #122 */

const SNORER: BitDef = {
  id: 'snorer',
  title: 'The Snorer',
  family: 'random',
  scenarios: [122],
  moment: 'noise',
  roles: [
    culprit({ boss: 4, gymbro: 3, freeloader: 2 }, 'asleep'),
    owner({ billpayer: 3, bosslady: 3 }),
    witness,
  ],
  when: { hours: { from: 23, to: 5 } },
  setup: [
    mark('culprit', 'zzz'),
    sting('alarm'),
    face('owner', 'cross'),
    go('owner', at.room('corridor')),
    withPrev(go('witness', at.room('corridor'))),
    look('owner', 'witness'),
    say('owner', ['Is that a snore or a lorry?', 'Night two. The lorry is back.']),
  ],
  chooser: 'owner',
  choices: [
    choice(
      'confront',
      'Wake them up',
      out(
        [
          use('owner', 'door', 'knock'),
          shout('owner', 'You are snoring!'),
          say('culprit', 'I do not snore.'),
        ],
        {
          needs: [{ who: 'culprit', deltas: { energy: -6 } }],
          bonds: [{ who: 'culprit', toward: 'owner', warmth: -3 }],
        },
      ),
    ),
    choice(
      'film',
      'Record it as evidence',
      out([does('owner', 'film'), say('owner', 'Evidence. For breakfast.', 'whisper')], {
        nickname: { who: 'culprit', name: 'The Lorry' },
      }),
    ),
    choice(
      'snitch',
      'Tell the whole flat',
      out([say('owner', 'Group chat. Everyone. Listen to this.')], {
        bonds: [{ who: 'culprit', toward: 'owner', warmth: -5 }],
        nickname: { who: 'culprit', name: 'The Lorry' },
      }),
    ),
    choice(
      'join-in',
      'Sleep on the sofa',
      out([go('owner', at.object('sofa')), use('owner', 'sofa', 'lie'), mark('owner', 'zzz')], {
        needs: [{ who: 'owner', deltas: { energy: -4, sanity: -2 } }],
      }),
    ),
    choice(
      'let-go',
      'Put a pillow over your head',
      out([place('pillow', at.role('owner')), mark('owner', 'zzz')], {
        needs: [{ who: 'owner', deltas: { energy: -6 } }],
        fond: { who: 'culprit', about: 'owner' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [does('owner', 'yawn'), say('owner', 'I slept in the bath. Thanks.')],
    },
  ],
  cooldownDays: 3,
  weight: 1,
};

/* ------------------------------------------------------------------ #127 */

const MYSTERIOUS_SMELL: BitDef = {
  id: 'mysterious-smell',
  title: 'The Smell',
  family: 'chores',
  scenarios: [127],
  moment: 'mystery',
  roles: [culprit({ freeloader: 5, gymbro: 3 }), owner({ bosslady: 3, billpayer: 3 }), witness],
  when: { hours: { from: 10, to: 21 }, cleanlinessBelow: 55 },
  setup: [
    does('owner', 'sniff'),
    mark('owner', 'question'),
    does('owner', 'point', 'witness'),
    say('witness', 'It is not me. Smell me.'),
    does('witness', 'point', 'culprit'),
    go('owner', at.role('culprit')),
    use('owner', 'bed', 'search'),
    place('mystery-sandwich', at.role('culprit')),
    sting('reveal'),
    say('owner', ['Under your bed. Since when?', 'Another one. Under your bed!']),
    catchCam('culprit'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Bin it and air the room',
      out([remove('mystery-sandwich', at.role('culprit')), use('culprit', 'glazing', 'open')], {
        cleanliness: 8,
        bonds: mended(2),
      }),
    ),
    choice(
      'excuse',
      'Call it a science project',
      out([say('culprit', 'It is a science project. Day nine.')], {}),
      out([say('owner', 'It has its own weather.'), sting('trombone')], {
        bonds: soured(5, 5),
        nickname: { who: 'culprit', name: 'The Scientist' },
      }),
    ),
    choice(
      'blame',
      'Say it belongs to the witness',
      out([does('culprit', 'point', 'witness'), say('culprit', 'They put it there. Framed.')], {
        bonds: [{ who: 'owner', toward: 'witness', trust: -4 }],
      }),
      out([say('witness', 'It has your name on the wrapper.')], {
        bonds: soured(6, 6),
        grudge: { who: 'witness', about: 'culprit' },
      }),
    ),
    choice(
      'run',
      'Grab it and run outside',
      out([hide('culprit', 'mystery-sandwich'), leave('culprit', at.door, true)], {
        cleanliness: 4,
      }),
    ),
    choice(
      'amends',
      'Deep clean your room',
      out([say('culprit', 'Deep clean. Everything. Even the mystery.')], {
        cleanliness: 14,
        needs: [{ who: 'culprit', deltas: { energy: -10, hygiene: -4 } }],
        bonds: mended(6),
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [does('owner', 'sniff'), say('owner', 'Just sniffing. Routine check.')],
    },
  ],
  cooldownDays: 5,
  weight: 2,
};

/* ------------------------------------------------------------------ #129 */

const DELIVERY_ARGUMENT: BitDef = {
  id: 'delivery-argument',
  title: 'The Delivery',
  family: 'kitchen',
  scenarios: [129],
  moment: 'bill',
  roles: [culprit({ freeloader: 4, boss: 3 }), owner({ billpayer: 4 }), witness],
  when: { hours: { from: 18, to: 23 }, facts: ['delivery-due'] },
  setup: [
    use('owner', 'door', 'open'),
    place('delivery-bag', at.door),
    say('owner', 'Who ordered this?'),
    go('culprit', at.door, 'run'),
    withPrev(go('witness', at.door, 'run')),
    say('culprit', 'Me.'),
    withPrev(say('witness', 'Me.')),
    say('owner', 'Great. Who is paying?'),
    pause(1500),
    mark('culprit', 'sweat'),
  ],
  chooser: 'culprit',
  choices: [
    choice(
      'own-it',
      'Pay for it',
      out([say('culprit', 'I ordered it. I will pay.')], {
        buy: { who: 'culprit', buyableId: 'doughwheel-night-in' },
        bonds: mended(4),
      }),
    ),
    choice(
      'excuse',
      'Say your card is at the bank',
      out([say('culprit', 'My card is resting. At the bank.')], {
        buy: { who: 'owner', buyableId: 'doughwheel-night-in' },
        bonds: [{ who: 'owner', toward: 'culprit', trust: -3 }],
      }),
      out([say('owner', 'Your card is in your paw.'), sting('trombone')], {
        buy: { who: 'culprit', buyableId: 'doughwheel-night-in' },
        bonds: soured(4, 6),
        nickname: { who: 'culprit', name: 'Lost Wallet' },
      }),
    ),
    choice(
      'blame',
      'Say the witness ordered',
      out([does('culprit', 'point', 'witness'), say('culprit', 'They ordered. I only answered.')], {
        buy: { who: 'witness', buyableId: 'doughwheel-night-in' },
        bonds: [{ who: 'witness', toward: 'culprit', warmth: -4 }],
      }),
      out([say('witness', 'The order is in your name.')], {
        buy: { who: 'culprit', buyableId: 'doughwheel-night-in' },
        bonds: soured(5, 7),
      }),
    ),
    choice(
      'run',
      'Grab the bag and run',
      out(
        [
          hide('culprit', 'delivery-bag'),
          go('culprit', at.room('bedroom-b'), 'run'),
          withPrev(chase('owner', 'culprit')),
        ],
        {
          buy: { who: 'owner', buyableId: 'doughwheel-night-in' },
          grudge: { who: 'owner', about: 'culprit' },
        },
      ),
    ),
    choice(
      'amends',
      'Pay and share it out',
      out([say('culprit', 'My treat. Plates, everyone.')], {
        buy: { who: 'culprit', buyableId: 'doughwheel-night-in' },
        bonds: mended(7),
        needs: [
          { who: 'owner', deltas: { hunger: 10 } },
          { who: 'witness', deltas: { hunger: 10 } },
        ],
        fond: { who: 'owner', about: 'culprit' },
      }),
    ),
  ],
  callbacks: [
    {
      afterDays: 1,
      who: 'owner',
      beats: [say('owner', 'New rule. Whoever answers the door pays.')],
    },
  ],
  cooldownDays: 4,
  weight: 2,
};

export const WAVE_1: readonly BitDef[] = [
  MIDNIGHT_THIEF,
  LAST_SLICE,
  MIDNIGHT_CHEF,
  MISSING_MILK,
  INVISIBLE_CLEANER,
  BATHROOM_OCCUPATION,
  FAKE_CHORE,
  RUBBISH_ARGUMENT,
  INSPECTION,
  THERMOSTAT_WAR,
  GOSSIP_LEAK,
  WRONG_BEDROOM,
  REMOTE_IN_FRIDGE,
  FAKE_PHONE_CALL,
  SNORER,
  MYSTERIOUS_SMELL,
  DELIVERY_ARGUMENT,
];
