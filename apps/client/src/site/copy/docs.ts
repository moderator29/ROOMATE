/**
 * The words on the reading pages: How to Play, the Community Rules, the
 * Privacy Policy and the Terms of Service. The FAQ page reads `faq.ts`.
 *
 * The guide describes the game as it is. The legal pages were written from
 * what the code actually does (accounts, saves, chat, the Nosy helper, no
 * analytics) and are drafts: every one carries a review notice, and the
 * places a lawyer must settle are marked `review`. Nothing here invents a
 * contact address, a company number or a compliance claim.
 */

export type DocBlock =
  | { readonly kind: 'p'; readonly text: string }
  | { readonly kind: 'list'; readonly items: readonly string[] }
  | { readonly kind: 'review'; readonly text: string }
  /** A job in order, one thing at a time. */
  | {
      readonly kind: 'steps';
      readonly items: readonly { readonly do: string; readonly why: string }[];
    }
  /** Something wrong, and what to try. */
  | {
      readonly kind: 'fix';
      readonly id: string;
      readonly problem: string;
      readonly tries: readonly string[];
    }
  /** Drawn from the game's own numbers (`pages/figures`). */
  | { readonly kind: 'controls' | 'needs' | 'rent' | 'goals' };

export interface DocSection {
  readonly id: string;
  readonly title: string;
  readonly blocks: readonly DocBlock[];
}

export interface DocContent {
  readonly title: string;
  readonly intro: string;
  /** Shown as "Last updated"; the date this text was last changed. */
  readonly updated: string;
  readonly updatedIso: string;
  /** A draft waiting for legal review: shows the notice at the top. */
  readonly draft: boolean;
  readonly sections: readonly DocSection[];
}

const p = (text: string): DocBlock => ({ kind: 'p', text });
const list = (...items: string[]): DocBlock => ({ kind: 'list', items });
const steps = (...items: (readonly [string, string])[]): DocBlock => ({
  kind: 'steps',
  items: items.map(([one, why]) => ({ do: one, why })),
});
const fix = (id: string, problem: string, ...tries: string[]): DocBlock => ({
  kind: 'fix',
  id,
  problem,
  tries,
});
const review = (text: string): DocBlock => ({ kind: 'review', text });

export const DOC_TEXT = {
  updated: 'Last updated',
  contents: 'On this page',
  draftTitle: 'Draft for legal review',
  draftLine:
    'This page describes what ROOMATE does today in plain words. It has not yet been reviewed by a lawyer and may change before it is final.',
  reviewLabel: 'For legal review',
  controlsAction: 'Action',
  controlsTouch: 'Touch',
  controlsKeys: 'Keyboard and mouse',
  back: 'Back to the landing',
  play: 'Play ROOMATE',
  related: 'Read next',
  ask: 'Ask it something',
  askHint: 'rent, shower, friends',
  askNothing: 'Nothing on that. Try one word.',
} as const;

const GUIDE: DocContent = {
  title: 'Living with raccoons: a guide.',
  intro:
    'How to move, how to stay fed and sane, how to pay the rent and what to do when something goes wrong.',
  updated: '22 December 2026',
  updatedIso: '2026-12-22',
  draft: false,
  sections: [
    {
      id: 'start',
      title: 'Getting started',
      blocks: [
        p(
          'Press Play. The game opens in your browser: there is nothing to install, and it is free to play.',
        ),
        list(
          'On a phone, hold it whichever way you like. Upright is the usual way to play; sideways shows more of the city.',
          'If the game asks you to make an account first, it takes an email, a password and a four-digit code we send you.',
          'An account keeps your flat on every device and lets you play with friends. A flat without one is saved on that device only.',
        ),
      ],
    },
    {
      id: 'first-day',
      title: 'Your first day',
      blocks: [
        steps(
          ['Meet your raccoon', 'You are dealt one, then you dress it.'],
          [
            'Walk round the flat',
            'Stand close to a thing and a key offers what you can do with it.',
          ],
          ['Say hello to everyone', 'It is one of your first goals, and they remember manners.'],
          ['Eat something', 'Food runs out first. The fridge is a start.'],
          ['Do one chore', 'The washing up is the usual suspect. It puts Coins in the jar.'],
          ['Sleep in a bed', 'A night in bed does more than a nap on the sofa.'],
        ),
        p('These are the goals for your first week, as the game lists them.'),
        { kind: 'goals' },
      ],
    },
    {
      id: 'controls',
      title: 'Controls',
      blocks: [
        p(
          'Moving is on one side, doing things is on the other and how you are is along the top, so the middle of the screen is always the game.',
        ),
        { kind: 'controls' },
      ],
    },
    {
      id: 'needs',
      title: 'Your raccoon’s needs',
      blocks: [
        p('There are five, and they drop as the day goes on.'),
        { kind: 'needs' },
        list(
          'Food: cook in the kitchen, raid the fridge or buy something in the city.',
          'Energy: sleep, properly, in a bed.',
          'Clean: shower, wash up, brush your teeth.',
          'Social: talk to your flatmates and other raccoons.',
          'Sanity: it sags on its own, and faster when another need is nearly empty.',
        ),
      ],
    },
    {
      id: 'flat',
      title: 'Life in the flat',
      blocks: [
        p(
          'Flat 3B is shared. Your flatmates keep their own hours, want the bathroom when you do and remember what you did to them.',
        ),
        list(
          'Chores: dishes, surfaces, laundry, the bins. Somebody has to; ideally not always you.',
          'Bills: they arrive and are split. Paying your share keeps the peace.',
          'Getting along: greet, give gifts and do favours to warm a flatmate up. Pranks and grudges cool them down.',
          'Mess: the more of you at home, the faster it goes. A filthy flat wears everybody’s sanity down.',
        ),
      ],
    },
    {
      id: 'money',
      title: 'Making the rent',
      blocks: [
        p(
          'Rent day comes round every week. Pay it, and the landlord goes away almost disappointed. Miss it, and he is at the door.',
        ),
        { kind: 'rent' },
        steps(
          ['Work shifts', 'This is where most of it comes from.'],
          ['Do the chores', 'Little and often. They pay into the jar.'],
          ['Put the rent aside first', 'Food, clothes and travel come out of what is left.'],
        ),
      ],
    },
    {
      id: 'city',
      title: 'Going out',
      blocks: [
        p(
          'Step out of Number 14 and you are on Market Row: the market hall, the grocer, the corner shop, clothes and hardware stalls, and The Overnight hotel.',
        ),
        list(
          'Shopping: buy food and a new look; what you buy can be worn.',
          'Travel: walk, drive, take the train, or check in at the airport and fly.',
          'Weather: it snows in winter, and sometimes sleets. Dress for it.',
        ),
        p('Places still being built are marked “In the works” on the landing page.'),
      ],
    },
    {
      id: 'friends',
      title: 'Playing with friends',
      blocks: [
        steps(
          ['Make an account', 'You and your friend both need one to add each other.'],
          ['Share your room code', 'Four letters. They choose Join by code and walk in.'],
          ['Split the bills', 'Invite them into your household and the rent is theirs too.'],
        ),
        p(
          'A flat holds four. You can mute or report any player from the game, and everyone agrees to the Community Rules.',
        ),
      ],
    },
    {
      id: 'trouble',
      title: 'When something is wrong',
      blocks: [
        fix(
          'fix-slow',
          'It is slow or jerky',
          'Open Settings, Display, Graphics quality and choose Low.',
          'Close other tabs and apps, then load the game again.',
          'Take the phone off battery saver.',
        ),
        fix(
          'fix-sound',
          'There is no sound',
          'Tap the screen once. Phones keep a page silent until you do.',
          'Check the phone’s own volume and its silent switch.',
          'Open Settings, Sound and see that Mute everything is off.',
        ),
        fix(
          'fix-load',
          'It does not load',
          'Check your connection, then reload the page.',
          'Update your browser, or try another one.',
          'Try it without extensions that block parts of a page.',
        ),
        fix(
          'fix-gone',
          'My flat is gone',
          'If you had an account, sign in. Your flat is kept with it.',
          'If you played without one, use the same device and the same browser as before.',
          'Clearing the browser’s data clears a flat without an account, and we cannot bring it back.',
        ),
        fix(
          'fix-password',
          'I forgot my password',
          'Choose Sign in, then Forgot password.',
          'We email you a four-digit code. Look in your junk mail if it does not come.',
        ),
        fix(
          'fix-buttons',
          'The buttons have gone',
          'They are hidden. Tap the eye key top right, or press H.',
          'On the wrong side for your hand? Settings, Feel, Thumb stick swaps them.',
        ),
        fix(
          'fix-read',
          'The words are too small',
          'Open Settings, Text size and choose Large or Larger.',
          'High contrast and Reduced motion are in Settings too.',
        ),
      ],
    },
    {
      id: 'help',
      title: 'Asking us',
      blocks: [
        p(
          'Ask Nosy first, the helper in the game: the Nosy key top right, or the / key on a keyboard.',
        ),
        p(
          'To reach the team, open Help and report in the game’s menu. Pick what it is about, say it in one line and send it. You need to be signed in, so that we can answer you there.',
        ),
      ],
    },
  ],
};

const RULES: DocContent = {
  title: 'Be a good roommate.',
  intro:
    'ROOMATE is a game about living with other people. These rules keep it funny for everyone, including the person on the other side of the screen.',
  updated: '16 December 2026',
  updatedIso: '2026-12-16',
  draft: true,
  sections: [
    {
      id: 'kind',
      title: 'Be decent',
      blocks: [
        list(
          'No harassment, threats or hate, of anyone, for any reason.',
          'No sexual content, and nothing sexual involving anyone under 18, ever.',
          'Pranks in the game are fine. Making someone feel unsafe is not.',
        ),
      ],
    },
    {
      id: 'private',
      title: 'Keep private things private',
      blocks: [
        list(
          'Do not share anyone’s personal details, including your own address or phone number.',
          'Do not ask other players for their passwords or account details.',
        ),
      ],
    },
    {
      id: 'fair',
      title: 'Play fair',
      blocks: [
        list(
          'No cheating, exploiting bugs on purpose or using tools to automate play.',
          'No spam, scams or advertising in chat.',
          'One person, one account, and do not pretend to be someone else, including our team.',
        ),
      ],
    },
    {
      id: 'report',
      title: 'If something is wrong',
      blocks: [
        p(
          'Mute or report a player from their panel in the game. A report mutes them for you straight away and reaches our team.',
        ),
        p(
          'We may warn, mute, suspend or close accounts that break these rules, depending on what happened.',
        ),
        review('How reports are reviewed, how long it takes and how to appeal.'),
      ],
    },
  ],
};

const PRIVACY: DocContent = {
  title: 'What we keep, and why.',
  intro:
    'A plain account of the information ROOMATE handles, written from what the game actually does.',
  updated: '16 December 2026',
  updatedIso: '2026-12-16',
  draft: true,
  sections: [
    {
      id: 'who',
      title: 'Who we are',
      blocks: [
        p('ROOMATE is made by EBEN STUDIO.'),
        review('The legal entity, its address and a contact for privacy requests.'),
      ],
    },
    {
      id: 'collect',
      title: 'What we collect',
      blocks: [
        p(
          'If you play without an account, your game is saved in your browser on your device and stays there.',
        ),
        p('If you make an account, we keep:'),
        list(
          'Your email address and password, handled by our sign-in provider; we never see your password.',
          'Your display name.',
          'Your game: your flat, your coins and what you earn and spend, what you own and wear, your progress and achievements.',
          'Your friends, household and the invites you send or accept.',
          'Messages you send in the game’s chat, and reports you make or that are made about you.',
          'Help requests you send us.',
        ),
        p(
          'If you join early access on the website, we keep your email address, when you joined and whether you confirmed it. We send the confirmation through an email delivery service, and use the address only to tell you about early access.',
        ),
        review('Name the email delivery service and its data location before launch.'),
      ],
    },
    {
      id: 'nosy',
      title: 'Nosy, the helper',
      blocks: [
        p(
          'When you ask Nosy a question, it is sent to an AI service to write the answer. We keep a count of how often Nosy is used, to keep it running fairly.',
        ),
        review('The AI provider, what it receives and keeps, and where it is processed.'),
      ],
    },
    {
      id: 'use',
      title: 'How we use it',
      blocks: [
        list(
          'To run the game: save your flat, sync it between devices and let you play with friends.',
          'To keep the community safe: handle reports and enforce the Community Rules.',
          'To answer you when you ask for help.',
        ),
        p('We do not sell your information, and we do not run advertising in the game.'),
        review('The lawful basis for each use.'),
      ],
    },
    {
      id: 'device',
      title: 'On your device',
      blocks: [
        p(
          'The game stores your save, your sign-in session and your settings in your browser’s storage so it can open where you left off. It also keeps files so it can load quickly and run as an installed app. We use no advertising or tracking cookies.',
        ),
      ],
    },
    {
      id: 'share',
      title: 'Who else handles it',
      blocks: [
        p(
          'We use service providers to host the game, its database and sign-in, and to run Nosy. They handle information only to provide those services to us.',
        ),
        review('The list of processors, their locations and transfer safeguards.'),
      ],
    },
    {
      id: 'rights',
      title: 'Your choices',
      blocks: [
        p(
          'You can ask us for a copy of your information, or to delete your account and what goes with it.',
        ),
        review(
          'How to make a request, response times, retention periods and the rights that apply where you live.',
        ),
      ],
    },
    {
      id: 'children',
      title: 'Children',
      blocks: [review('The minimum age to make an account, and parental consent rules by region.')],
    },
    {
      id: 'changes',
      title: 'Changes',
      blocks: [p('If this policy changes, the date at the top changes with it.')],
    },
  ],
};

const TERMS: DocContent = {
  title: 'The tenancy agreement.',
  intro: 'The terms for playing ROOMATE. Shorter than a real lease, and with fewer raccoons in it.',
  updated: '16 December 2026',
  updatedIso: '2026-12-16',
  draft: true,
  sections: [
    {
      id: 'agree',
      title: 'Agreeing to these terms',
      blocks: [
        p(
          'By playing ROOMATE or making an account, you agree to these terms and to the Community Rules.',
        ),
        review('Who the agreement is with, the governing law and the age of eligibility.'),
      ],
    },
    {
      id: 'account',
      title: 'Your account',
      blocks: [
        list(
          'Keep your sign-in details to yourself. You are responsible for what happens on your account.',
          'Use a display name that follows the Community Rules.',
          'You can stop playing at any time and ask us to delete your account.',
        ),
      ],
    },
    {
      id: 'early',
      title: 'Early access',
      blocks: [
        p(
          'ROOMATE is in early access. Things will change: places, prices in the game, balance and features. Some places are shown as In development and are not playable yet.',
        ),
        p('We may reset or adjust saves when the game changes, though we try hard not to.'),
      ],
    },
    {
      id: 'coins',
      title: 'Coins and items',
      blocks: [
        p(
          'Coins and items in the game are earned in the game, have no money value and cannot be exchanged for real money. They are part of the game, not your property.',
        ),
      ],
    },
    {
      id: 'conduct',
      title: 'Playing fairly',
      blocks: [
        p(
          'Follow the Community Rules. Do not cheat, attack the service, or try to get into accounts or systems that are not yours. We may suspend or close accounts that do.',
        ),
      ],
    },
    {
      id: 'content',
      title: 'What you write',
      blocks: [
        p(
          'You keep what you write in chat, and you give us permission to store and show it in the game so chat works, and to review it when it is reported.',
        ),
      ],
    },
    {
      id: 'ours',
      title: 'Our game',
      blocks: [
        p(
          'The game, its raccoons, its world, its art and its name belong to EBEN STUDIO. You may play it; you may not copy or resell it.',
        ),
      ],
    },
    {
      id: 'liability',
      title: 'The small print',
      blocks: [
        p(
          'The game is provided as it is. We work to keep it running, but it may sometimes be down or have bugs.',
        ),
        review('Warranty disclaimers, limits of liability and consumer rights by region.'),
      ],
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      blocks: [p('If these terms change, the date at the top changes with them.')],
    },
  ],
};

export const DOCS = {
  guide: GUIDE,
  rules: RULES,
  privacy: PRIVACY,
  terms: TERMS,
} as const;
