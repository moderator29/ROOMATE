/**
 * Half past eight: the file the Landlord keeps. Who lives in 3B, who would
 * like to, and one page with nobody on it yet. His notes are dry, exact and
 * never unkind; the people are the game's own (`characters/profiles.ts`),
 * and what they are called and whether they can be chosen is read from there.
 */

import type { CharacterId } from '@roomate/content';

export interface FilePage {
  readonly id: CharacterId;
  /** Where he has filed them. */
  readonly under: 'tenant' | 'applied';
  readonly rent: string;
  readonly seen: string;
  readonly note: string;
  /** What he stamps on it. */
  readonly stamp: string;
}

export const FILE = {
  title: 'The Landlord keeps a file.',
  lede: 'It has everybody in it. Nearly.',
  label: 'The Landlord’s file, a page for each raccoon. Drag a page, or use the arrows.',
  next: 'Next page',
  previous: 'Page before',
  poke: 'Tap the photograph of',
  under: { tenant: 'Flat 3B', applied: 'Would like 3B' },
  rows: { rent: 'Rent', seen: 'Seen', note: 'Note' },
  moveIn: 'Move in as',
  yours: 'This is you now',
  yoursNote: 'Make an account and they move in with you.',
  taken: 'She lives here already. You cannot be her.',
  all: 'See everybody',
  pages: [
    {
      id: 'freeloader',
      under: 'tenant',
      rent: 'Paid once. By accident. I framed it.',
      seen: 'Going out for eggs. This was Tuesday.',
      note: 'The moth in the jar has a name. He named it.',
      stamp: 'Late',
    },
    {
      id: 'boss',
      under: 'tenant',
      rent: 'Says it is being looked into. By him.',
      seen: 'In the lift, telling it where to go.',
      note: 'Signs as Management. I am Management.',
      stamp: 'Noted',
    },
    {
      id: 'billpayer',
      under: 'tenant',
      rent: 'Early. Every month. I had to sit down.',
      seen: 'Reading the meter to somebody. It was the meter.',
      note: 'Has every receipt since he moved in. Also mine.',
      stamp: 'Paid',
    },
    {
      id: 'bosslady',
      under: 'tenant',
      rent: 'Sent me an invoice instead.',
      seen: 'Inspecting my inspection. She found two faults.',
      note: 'She was right about both.',
      stamp: 'Careful',
    },
    {
      id: 'nightowl',
      under: 'applied',
      rent: 'Asked if nights cost less.',
      seen: 'On the stairs at four. We both apologised.',
      note: 'Knows which stair creaks. Has never woken anybody.',
      stamp: 'Asleep',
    },
    {
      id: 'gymbro',
      under: 'applied',
      rent: 'Offered to carry the building.',
      seen: 'Taking a sofa up. Then down. Then up.',
      note: 'It was not his sofa. They were very pleased.',
      stamp: 'Heavy',
    },
    {
      id: 'cryptodegen',
      under: 'applied',
      rent: 'Rich on Tuesday. Ask again on Wednesday.',
      seen: 'Explaining money to the pigeons.',
      note: 'One of the pigeons nodded.',
      stamp: 'Pending',
    },
  ] satisfies readonly FilePage[],
  /** The last page. He does not stamp this one. */
  blank: {
    name: 'Nobody yet',
    under: 'The room at the end',
    lines: [
      'The window sticks. You have to ask it nicely.',
      'You can hear the whole flat from in there. That is the good part.',
      'I leave the hall light on.',
    ],
    key: 'Put your name on it',
  },
} as const;
