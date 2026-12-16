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
  | { readonly kind: 'controls' };

export interface DocSection {
  readonly id: string;
  readonly title: string;
  readonly blocks: readonly DocBlock[];
}

export interface DocContent {
  readonly kicker: string;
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
  play: 'Play now',
  related: 'Read next',
} as const;

const GUIDE: DocContent = {
  kicker: 'How to play',
  title: 'Living with raccoons: a guide.',
  intro:
    'Everything you need for your first week in Flat 3B: how to move, how to stay fed and sane, how to pay the rent and how to get out into the city.',
  updated: '16 December 2026',
  updatedIso: '2026-12-16',
  draft: false,
  sections: [
    {
      id: 'start',
      title: 'Getting started',
      blocks: [
        p('Press Play. The game opens in your browser; there is nothing to download.'),
        p(
          'On a phone, hold it sideways. ROOMATE is played in landscape, and if you hold the phone upright the game asks you to turn it.',
        ),
        p(
          'You are dealt your raccoon, then you dress it. You can play straight away as a guest, and your flat is saved on that device. Make an account to keep your flat on every device and to play with friends.',
        ),
      ],
    },
    {
      id: 'controls',
      title: 'Controls',
      blocks: [
        p(
          'Movement lives bottom left, actions bottom right and your status along the top, so the middle of the screen is always the game.',
        ),
        { kind: 'controls' },
      ],
    },
    {
      id: 'needs',
      title: 'Your raccoon’s needs',
      blocks: [
        p(
          'Your raccoon has five needs: hunger, energy, hygiene, social and sanity. They drop as the day goes on, and the meters along the top show where each one stands.',
        ),
        list(
          'Hunger: eat. Cook in the kitchen, raid the fridge or buy food in the city.',
          'Energy: sleep. A proper night in bed does more than a nap on the sofa.',
          'Hygiene: shower, wash up, brush your teeth.',
          'Social: talk to your flatmates and other raccoons.',
          'Sanity: it sags on its own, and faster when other needs are in trouble.',
        ),
        p(
          'When a need gets low your raccoon complains. Leave it too long and it starts to cost you, so look after the basics before the fun.',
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
          'Chores: dishes, the floor, the bins. Somebody has to; ideally not always you.',
          'Bills: the flat’s bills arrive and are split. Paying your share keeps the peace.',
          'Getting along: greet, give gifts and do favours to warm a flatmate up. Pranks and grudges cool them down.',
        ),
      ],
    },
    {
      id: 'money',
      title: 'Work, coins and rent',
      blocks: [
        p(
          'Coins are earned in the game by working shifts. Spend them on food, clothes, travel and things for the flat.',
        ),
        p(
          'Rent day comes round every week. Pay it, and the landlord goes away almost disappointed. Miss it, and he is at the door.',
        ),
        p('Slow is smooth, smooth is fast: put the rent aside before the shopping.'),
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
        p('Places still being built are marked In development on the landing page.'),
      ],
    },
    {
      id: 'friends',
      title: 'Playing with friends',
      blocks: [
        p(
          'With an account you can add friends, invite them into your household to share the flat and the bills, chat and send coins.',
        ),
        p(
          'You can mute or report any player from the game. Everyone agrees to the Community Rules.',
        ),
      ],
    },
    {
      id: 'help',
      title: 'Getting help',
      blocks: [
        p(
          'Stuck? Ask Nosy, the helper in the game, from the Nosy key top right or the / key on a keyboard. Help and support is also in the game’s menu.',
        ),
      ],
    },
  ],
};

const RULES: DocContent = {
  kicker: 'Community rules',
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
  kicker: 'Privacy policy',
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
          'If you play as a guest, your game is saved in your browser on your device and stays there.',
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
  kicker: 'Terms of service',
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
