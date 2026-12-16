/**
 * Questions and answers, for the FAQ page and the short block on the
 * landing. The founder asked for it back on 16 December. Every answer is
 * something the game does today; where a thing is still being built, the
 * answer says so.
 */

export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: readonly string[];
}

export interface FaqGroup {
  readonly id: string;
  readonly title: string;
  readonly items: readonly FaqItem[];
}

export const FAQ: readonly FaqGroup[] = [
  {
    id: 'game',
    title: 'The game',
    items: [
      {
        id: 'what',
        question: 'What is ROOMATE?',
        answer: [
          'A 3D life sim about raccoons who share a flat. You move into Flat 3B on Market Row, look after your raccoon, work, pay the rent and live with flatmates who have their own plans.',
          'Then you go out: shops, a market hall, a hotel, an airport with real flights, and a city that keeps growing.',
        ],
      },
      {
        id: 'cost',
        question: 'Does it cost anything?',
        answer: [
          'It is free to play in your browser. Coins in the game are earned in the game, by working shifts.',
        ],
      },
      {
        id: 'early',
        question: 'Is it finished?',
        answer: [
          'No. ROOMATE is in early access and new places, characters and things to do arrive often. What is in the game today and what is being built are both on the What’s Coming list.',
        ],
      },
    ],
  },
  {
    id: 'play',
    title: 'Playing',
    items: [
      {
        id: 'devices',
        question: 'What can I play it on?',
        answer: [
          'A phone held sideways, a tablet or a computer, in a modern browser. On a phone, the game asks you to turn it sideways: that is how it is played.',
          'You can also add it to your home screen, and it opens full screen like an app.',
        ],
      },
      {
        id: 'download',
        question: 'Do I need to download anything?',
        answer: ['No. It runs in the browser. Press Play and the flat loads.'],
      },
      {
        id: 'controls',
        question: 'How do I move and do things?',
        answer: [
          'On a touch screen, move with your thumb on the left and use the action keys on the right. On a computer, use the keyboard and the mouse.',
          'The full controls are in How to Play.',
        ],
      },
    ],
  },
  {
    id: 'account',
    title: 'Accounts and saves',
    items: [
      {
        id: 'need-account',
        question: 'Do I need an account?',
        answer: [
          'No. You can play straight away, and your flat is saved on that device.',
          'Make an account with an email and a password and your flat follows you to any device, and you can play with friends.',
        ],
      },
      {
        id: 'lost',
        question: 'I forgot my password.',
        answer: [
          'Choose Sign in, then Forgot password, and we will email you a link to set a new one.',
        ],
      },
      {
        id: 'data',
        question: 'What do you keep about me?',
        answer: [
          'Your email, your display name and your game: the flat, your coins and what you own. The Privacy Policy lists it all.',
        ],
      },
    ],
  },
  {
    id: 'together',
    title: 'Playing with others',
    items: [
      {
        id: 'friends',
        question: 'Can I play with friends?',
        answer: [
          'Yes. With an account you can add friends, invite them into your household to share the flat and the bills, and chat with them.',
        ],
      },
      {
        id: 'safe',
        question: 'How do you keep it friendly?',
        answer: [
          'Everyone agrees to the Community Rules. You can mute or report a player from the game, and reports reach our team.',
        ],
      },
    ],
  },
];

/** The four the landing shows before linking to the rest. */
export const FAQ_ON_LANDING: readonly string[] = ['what', 'devices', 'need-account', 'friends'];
