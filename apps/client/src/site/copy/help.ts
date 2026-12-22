/**
 * The words on the guide's figures. The numbers beside them are read from
 * the game's own tables, so the help cannot promise what the game does not do.
 */

export const HELP = {
  start: 'Start here',
  copyLink: 'Copy a link to this part',
  copied: 'Link copied',
  fixTry: 'Try this',
  sections: 'Help pages',
  quick: [
    { label: 'My first day', to: 'first-day', icon: 'house' },
    { label: 'Making the rent', to: 'money', icon: 'coins' },
    { label: 'The controls', to: 'controls', icon: 'pad' },
    { label: 'Something is wrong', to: 'trouble', icon: 'help' },
  ],
  tries: ['rent', 'no sound', 'slow', 'password', 'friends'],
  inWords: 'Every control, in words',
  map: {
    label: 'Show the controls for',
    ways: { upright: 'Phone upright', sideways: 'Phone sideways', keys: 'Keyboard' },
    parts: [
      { name: 'Walk', line: 'Thumb down, drag. Push further to run.' },
      { name: 'Use things', line: 'Stand close and the key offers what you can do.' },
      { name: 'How you are', line: 'Your needs, the time and your coins.' },
      { name: 'Ask Nosy, hide the buttons', line: 'Help, or a clear view.' },
    ],
    caption:
      'Left-handed? Settings, Feel, Thumb stick swaps the sides. The room is the game’s own; the keys on it are drawn.',
    keyRows: [
      { keys: ['W', 'A', 'S', 'D'], does: 'Walk. The arrow keys work too.' },
      { keys: ['Shift'], does: 'Hold it to run.' },
      { keys: ['+', '-'], does: 'Zoom. The mouse wheel does it as well.' },
      { keys: ['H'], does: 'Hide the buttons.' },
      { keys: ['/'], does: 'Ask Nosy.' },
      { keys: ['Esc'], does: 'Go back.' },
      { keys: ['Space'], does: 'Brake, when you are driving.' },
    ],
    keysCaption: 'To use something, stand close and click the action key.',
  },
  needs: {
    title: 'From full to complaining',
    need: 'Need',
    lasts: 'Lasts about',
    hours: (hours: number): string => `${String(hours)} hours`,
    caption:
      'Hours in the game, if you do nothing about it. The pale end is where it stops being funny.',
  },
  rent: {
    day: 'Day',
    jar: 'In the jar when you move in',
    find: 'Left to find',
    due: 'Rent, every seventh day',
    late: 'Added if you miss it',
    caption: (least: string, most: string): string =>
      `All in Coins, earned in the game. A chore puts ${least} to ${most} in the jar.`,
  },
  goals: { goal: 'Goal', done: 'Done when', pays: 'Coins' },
} as const;
