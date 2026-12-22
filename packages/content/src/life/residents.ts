/**
 * The residents of Market Row.
 *
 * Fourteen people, one to each raccoon the street draws, so no resident is
 * ever another's twin (`docs/team/t23/life.md` says why that is the way they
 * are told apart). The jokes are in what they do and when, and the lines
 * only name them; several come from the founder's comedy library
 * (`docs/founder/COMEDY-LIBRARY.md`): the bargain hunter (29), the shopping
 * list (28), the free sample addict (32), the broken slipper (24), the
 * influencer (48).
 *
 * Their hours are checked for the whole week in
 * `packages/world/src/district/residents.test.ts`: every spot open, every
 * walk walkable, every chat with somebody there to talk to.
 */

import type { ResidentDef, ResidentDoing, ResidentStop } from './residentTypes.js';

function stop(at: number, spot: string, doing: ResidentDoing, company?: string): ResidentStop {
  return { at, spot, doing, ...(company === undefined ? {} : { with: company }) };
}

export const RESIDENTS: readonly ResidentDef[] = [
  {
    id: 'basil',
    name: 'Basil',
    job: 'Street sweeper',
    known: 'Has swept the same step since breakfast. It keeps happening.',
    personality: 'bossy',
    model: 'caretaker',
    understudy: 'meterreader',
    lines: {
      hello: [
        'Mind the pile. I have a system.',
        'Morning. Lift your feet, please.',
        'New? Step wide. That bit is clean.',
      ],
      known: [
        'You again. Feet still dirty?',
        'Missed you. The step did not.',
        'I saved you a clean bit.',
      ],
      object: [
        'I just did that bit.',
        'That was a pile. It had a shape.',
        'Right. From the top, then.',
      ],
      wary: ['Here they come. Guard the pile.', 'Walk round. Round. Thank you.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(5.5, 'crate-steps', 'sweep'),
          stop(8, 'fourteen-step', 'sweep'),
          stop(11, 'crate-steps', 'sweep'),
          stop(12.4, 'fourteen-step', 'sweep'),
          stop(15.5, 'late-bench', 'sit'),
          stop(17, 'fourteen-step', 'sweep'),
          stop(19.5, 'in-flats-west', 'home'),
        ],
      },
    ],
  },
  {
    id: 'hetty',
    name: 'Hetty',
    job: 'Chairs the residents',
    known: 'Has a clipboard for everything and a pen for you.',
    personality: 'bossy',
    model: 'billpayer',
    understudy: 'banker',
    lines: {
      hello: [
        'Which flat are you? I will write it down.',
        'There is a meeting. There is always a meeting.',
        'You are new. The bins are Tuesdays.',
      ],
      known: [
        'Your bins were nearly right this week.',
        'I put you down for the meeting.',
        'Good. A witness.',
      ],
      object: [
        'Excuse me. That is going in the minutes.',
        'Running? On a shared pavement?',
        'I have a form for that.',
      ],
      wary: ['Item one. You.', 'I remember. I wrote it down.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4],
        stops: [
          stop(7.5, 'late-counter', 'haggle'),
          stop(9, 'in-fourteen', 'work'),
          stop(12.4, 'fourteen-corner', 'chat', 'barnaby'),
          stop(14.5, 'in-fourteen', 'work'),
          stop(17.5, 'crate-counter', 'haggle'),
          stop(19, 'in-fourteen', 'home'),
        ],
      },
      {
        days: [5, 6],
        stops: [
          stop(9, 'thread-rail', 'haggle'),
          stop(10.5, 'in-fourteen', 'home'),
          stop(12.4, 'fourteen-corner', 'chat', 'barnaby'),
          stop(14.5, 'in-fourteen', 'home'),
        ],
      },
    ],
  },
  {
    id: 'barnaby',
    name: 'Barnaby',
    job: 'Retired, allegedly',
    known: 'Knows everybody. Has not finished a story since spring.',
    personality: 'chill',
    model: 'boss',
    understudy: 'cook',
    lines: {
      hello: [
        'Hello, you. Sit down, it is a long one.',
        'New face! I knew a face like that.',
        'Lovely day for standing about.',
      ],
      known: [
        'There you are! Where was I?',
        'My favourite neighbour. Do not tell Hetty.',
        'Ah, good. You missed the best part.',
      ],
      object: [
        'Oof. I was using that rib.',
        'Steady! I am antique.',
        'In my day we walked into people slowly.',
      ],
      wary: ['Easy now. I bruise like fruit.', 'I will just hold on to this wall.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(7.5, 'corner-bench', 'sit'),
          stop(10, 'late-counter', 'haggle'),
          stop(11.4, 'in-fourteen', 'home'),
          stop(12.4, 'fourteen-corner', 'chat', 'hetty'),
          stop(14.6, 'corner-bench', 'sit'),
          stop(18, 'in-fourteen', 'home'),
        ],
      },
    ],
  },
  {
    id: 'nico',
    name: 'Nico',
    job: 'Student, mostly awake',
    known: 'Revises on benches. The benches are winning.',
    personality: 'nightowl',
    model: 'student',
    understudy: 'techbro',
    lines: {
      hello: [
        'Is it still today?',
        'Shh. I am revising. With my eyes shut.',
        'Do you have a pen? Or an essay?',
      ],
      known: [
        'Wake me at the good part.',
        'Did I miss the exam or the bus?',
        'You are in my dream again.',
      ],
      object: ['I was awake! I was awake!', 'What? Who won?', 'Not the face. I need it Thursday.'],
      wary: ['I am sitting up this time.', 'Awake. Fully. Look at me go.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4],
        stops: [
          stop(8.7, 'at-plaza', 'work'),
          stop(12.6, 'corner-bench', 'nap'),
          stop(14.4, 'in-crate', 'shop'),
          stop(16, 'crate-bench', 'nap'),
          stop(18.5, 'late-window', 'browse'),
          stop(20, 'in-fourteen', 'home'),
        ],
      },
      {
        days: [5, 6],
        stops: [
          stop(12.6, 'corner-bench', 'nap'),
          stop(14.4, 'in-late-shelf', 'shop'),
          stop(16, 'square-bench', 'read-phone'),
          stop(19.5, 'in-fourteen', 'home'),
        ],
      },
    ],
  },
  {
    id: 'dot',
    name: 'Dot',
    job: 'Films her lunch',
    known: 'Nine followers. Two of them are her.',
    personality: 'hustler',
    model: 'influencer',
    understudy: 'musician',
    lines: {
      hello: [
        'You are in shot. Stay. No, leave.',
        'Say hi to nine people!',
        'Is this my good side? Both are.',
      ],
      known: [
        'My viewer! You came back!',
        'Act natural. More natural than that.',
        'You got four likes, by the way.',
      ],
      object: [
        'That was the take! That was THE take.',
        'Nobody saw that. Nine people saw that.',
        'Going again. From the sandwich.',
      ],
      wary: ['Not in the background. Not again.', 'I am filming round you.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(10.5, 'thread-rail', 'haggle'),
          stop(12.4, 'late-window', 'film'),
          stop(14.3, 'square-gate', 'film'),
          stop(17, 'in-late-shelf', 'shop'),
          stop(18.6, 'crate-bench', 'read-phone'),
          stop(20.5, 'in-fourteen', 'home'),
        ],
      },
    ],
  },
  {
    id: 'rufus',
    name: 'Rufus',
    job: 'Courier',
    known: 'Two minutes away. Has been since Monday.',
    personality: 'hustler',
    model: 'rider',
    understudy: 'caretaker',
    lines: {
      hello: [
        'Are you 14? Everybody is 14.',
        'Two minutes. I am always two minutes.',
        'Sign here. Or wave. A wave is fine.',
      ],
      known: [
        'Nothing for you. I checked. I hoped.',
        'Same door, same stairs, same me.',
        'One day it will be for you.',
      ],
      object: [
        'Fragile! It says fragile! On me!',
        'That rattled. It did not rattle before.',
        'Mind the box. Never mind the raccoon.',
      ],
      wary: ['I am holding this higher now.', 'Not you. Not while I am carrying.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4],
        stops: [
          stop(7, 'in-hall', 'work'),
          stop(9.5, 'fourteen-door', 'deliver'),
          stop(11.2, 'in-crate', 'work'),
          stop(12.8, 'fourteen-door', 'deliver'),
          stop(14.6, 'in-late-shelf', 'work'),
          stop(16.6, 'in-long-room', 'work'),
          stop(18.8, 'late-counter', 'browse'),
          stop(21, 'in-flats-east', 'home'),
        ],
      },
      {
        days: [5, 6],
        stops: [
          stop(9.5, 'fourteen-door', 'deliver'),
          stop(11.5, 'in-hall', 'work'),
          stop(14, 'fourteen-door', 'deliver'),
          stop(16, 'crate-bench', 'sit'),
          stop(17.5, 'in-flats-east', 'home'),
        ],
      },
    ],
  },
  {
    id: 'tibbs',
    name: 'Mr Tibbs',
    job: 'Bargain hunter',
    known: 'Spent an hour saving one Coin. Took a cab home.',
    personality: 'chill',
    model: 'banker',
    understudy: 'billpayer',
    lines: {
      hello: [
        'Never pay the first price. Or the second.',
        'Do you know what a bucket costs? I do.',
        'I am close. He is weakening.',
      ],
      known: [
        'Down to a bargain. Three more hours.',
        'Nearly had him yesterday.',
        'I saved one Coin. Ask me how.',
      ],
      object: [
        'I lost count! I was at the last offer!',
        'You have cost me a Coin.',
        'Careful. This suit was reduced.',
      ],
      wary: ['Keep back. I am negotiating.', 'You owe me a Coin. Morally.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4],
        stops: [
          stop(9.5, 'bucket-counter', 'haggle'),
          stop(12, 'hall-produce', 'haggle'),
          stop(14.4, 'bucket-counter', 'haggle'),
          stop(17.2, 'crate-steps', 'wait'),
          stop(19, 'in-flats-east', 'home'),
        ],
      },
      {
        days: [5, 6],
        stops: [
          stop(10, 'bucket-counter', 'haggle'),
          stop(13, 'hall-produce', 'haggle'),
          stop(15, 'long-window', 'browse'),
          stop(17.5, 'in-flats-east', 'home'),
        ],
      },
    ],
  },
  {
    id: 'wilf',
    name: 'Wilf',
    job: 'Between jobs',
    known: 'Here for the free samples. There were never free samples.',
    personality: 'messy',
    model: 'freeloader',
    understudy: 'server',
    lines: {
      hello: [
        'Is anybody giving anything out?',
        'You eating that? Asking for me.',
        'One slider broke. New walking technique.',
      ],
      known: [
        'There is my friend with the snacks.',
        'I said I knew you. They said prove it.',
        'Did you bring the thing? Any thing?',
      ],
      object: [
        'Ow! Now I need a snack.',
        'That was my good slider.',
        'I will accept an apology or a pie.',
      ],
      wary: ['Not the toes. Not again.', 'Coming through slowly. In sliders.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(10, 'hall-produce', 'browse'),
          stop(11.2, 'in-hall', 'shop'),
          stop(13.2, 'late-counter', 'haggle'),
          stop(15, 'crate-counter', 'browse'),
          stop(17.4, 'in-crate', 'shop'),
          stop(19.4, 'in-flats-west', 'home'),
        ],
      },
    ],
  },
  {
    id: 'gil',
    name: 'Gil',
    job: 'Mends the street',
    known: 'Looks at the lamp. The lamp looks back.',
    personality: 'chill',
    model: 'meterreader',
    understudy: 'rider',
    lines: {
      hello: [
        'Do not touch it. I have not touched it.',
        'See that? Neither do I.',
        'It is either the fuse or the lamp.',
      ],
      known: [
        'Still broken. We are close now.',
        'I have narrowed it down to electricity.',
        'Pass me nothing. I need to think.',
      ],
      object: [
        'Whoa. Now I have to start looking again.',
        'Careful. One of us is live.',
        'That was holding something up. Probably.',
      ],
      wary: ['Two steps back. Thank you.', 'I have put a cone out. For you.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4],
        stops: [
          stop(8, 'works-lamp', 'inspect'),
          stop(11.4, 'in-hall', 'eat'),
          stop(13.2, 'works-lamp', 'inspect'),
          stop(15.4, 'fourteen-door', 'inspect'),
          stop(18, 'in-flats-west', 'home'),
        ],
      },
      {
        days: [5, 6],
        stops: [
          stop(10, 'hall-coffee', 'haggle'),
          stop(11.8, 'in-hall', 'eat'),
          stop(14.5, 'in-flats-west', 'home'),
        ],
      },
    ],
  },
  {
    id: 'olive',
    name: 'Olive',
    job: 'Waits tables, nights',
    known: 'Remembers every order. Wishes she did not.',
    personality: 'nightowl',
    model: 'server',
    understudy: 'shopkeeper',
    lines: {
      hello: [
        'Table for one? Sorry. Habit.',
        'I start at five. Until then, coffee.',
        'You look like a soup. Am I right?',
      ],
      known: [
        'The usual? We are outdoors, but the usual?',
        'You again. No onions. I remember.',
        'Sit. I am not carrying anything today.',
      ],
      object: [
        'I have never dropped a tray. Until you.',
        'Behind! You say BEHIND!',
        'That was hot. That was very hot.',
      ],
      wary: ['Say behind when you are behind.', 'I am holding this with both paws.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(11, 'hall-bench', 'sit'),
          stop(13, 'in-crate', 'shop'),
          stop(14.2, 'crate-bench', 'sit'),
          stop(17, 'in-long-night', 'work'),
          stop(23, 'in-flats-west', 'home'),
        ],
      },
    ],
  },
  {
    id: 'ludo',
    name: 'Ludo',
    job: 'Plays outside, loudly',
    known: 'Works nights. Sorry about the nights.',
    personality: 'nightowl',
    model: 'musician',
    understudy: 'influencer',
    lines: {
      hello: [
        'Requests? I know most of one song.',
        'This next one is also the last one.',
        'Tips welcome. Applause also counts.',
      ],
      known: [
        'For you, the chorus. Again.',
        'Biggest fan! Only fan. Biggest, though.',
        'I wrote one about the stairs.',
      ],
      object: [
        'That was the bridge! You broke the bridge!',
        'And THAT is the drum part.',
        'No heckling with elbows.',
      ],
      wary: ['Front row stays in the front row.', 'Soft bit now. Please walk soft.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(13.4, 'square-bench', 'perform'),
          stop(15.4, 'in-late-shelf', 'shop'),
          stop(17.5, 'crate-steps', 'perform'),
          stop(19.8, 'in-long-night', 'work'),
          stop(23.5, 'in-fourteen', 'home'),
        ],
      },
    ],
  },
  {
    id: 'marge',
    name: 'Marge',
    job: 'Sells jam, elsewhere',
    known: 'Went out for five things. Came home with a kite.',
    personality: 'messy',
    model: 'shopkeeper',
    understudy: 'cook',
    lines: {
      hello: [
        'Was it milk? It began with milk.',
        'I had a list. It had a hole.',
        'Do these go with a kite, do you think?',
      ],
      known: [
        'You! Did I tell you what I forgot?',
        'Six bags. Not one of them milk.',
        'Remind me. No, too late.',
      ],
      object: [
        'The eggs! Were there eggs? There were.',
        'Catch that! No, the other that!',
        'And now I have forgotten again.',
      ],
      wary: ['Mind the bags. All of the bags.', 'I am walking wide. I am mostly bags.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(9, 'crate-counter', 'browse'),
          stop(10.4, 'in-crate', 'shop'),
          stop(12.2, 'crate-bench', 'sit'),
          stop(13.8, 'hall-coffee', 'browse'),
          stop(15.4, 'in-long-room', 'shop'),
          stop(17.3, 'hall-bench', 'sit'),
          stop(19, 'in-flats-east', 'home'),
        ],
      },
    ],
  },
  {
    id: 'cosmo',
    name: 'Cosmo',
    job: 'Has an app',
    known: 'The app tells you it is raining. In the rain.',
    personality: 'hustler',
    model: 'techbro',
    understudy: 'student',
    lines: {
      hello: [
        'Quick question. Do you own a door?',
        'It is like a bench, but an app.',
        'We are pre-launch. And pre-app.',
      ],
      known: [
        'You are user number two.',
        'Version nine. It opens now.',
        'I put you on the team page.',
      ],
      object: [
        'Unexpected input! Unexpected input!',
        'That is a bug. You are a bug.',
        'I dropped a whole signal.',
      ],
      wary: ['Rolling back to over there.', 'You are on the block list. Kindly.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4],
        stops: [
          stop(8.6, 'crate-steps', 'wait'),
          stop(10, 'at-plaza', 'work'),
          stop(17.4, 'late-bench', 'read-phone'),
          stop(19.3, 'in-flats-west', 'home'),
        ],
      },
      {
        days: [5, 6],
        stops: [
          stop(10.5, 'late-bench', 'read-phone'),
          stop(12.6, 'at-forkyard', 'eat'),
          stop(16, 'late-counter', 'haggle'),
          stop(17.6, 'in-flats-west', 'home'),
        ],
      },
    ],
  },
  {
    id: 'clem',
    name: 'Clem',
    job: 'Cook on Forkyard',
    known: 'Picks one onion. Rejects forty. Remembers all forty.',
    personality: 'bossy',
    model: 'cook',
    understudy: 'boss',
    lines: {
      hello: [
        'Smell this. No. The other end.',
        'You cook? Good. Do not start.',
        'Never trust a quiet onion.',
      ],
      known: [
        'You look thin. You look like toast.',
        'I found the onion. We do not discuss it.',
        'Come hungry. Leave quietly.',
      ],
      object: [
        'The onion! Protect the onion!',
        'Hot! Not me. The temper.',
        'In my kitchen you would be washing up.',
      ],
      wary: ['Not near the produce.', 'I am watching you and the leeks.'],
    },
    week: [
      {
        days: [0, 1, 2, 3, 4, 5, 6],
        stops: [
          stop(6.5, 'hall-produce', 'haggle'),
          stop(9, 'crate-steps', 'wait'),
          stop(10.4, 'at-forkyard', 'work'),
          stop(21.5, 'in-flats-east', 'home'),
        ],
      },
    ],
  },
];

const BY_ID = new Map(RESIDENTS.map((resident) => [resident.id, resident]));

export function residentById(id: string): ResidentDef | undefined {
  return BY_ID.get(id);
}
