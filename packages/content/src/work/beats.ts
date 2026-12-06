/**
 * The beats of a shift: what a raccoon actually does for the money.
 *
 * A shift that is one button is a button that prints coins. A shift here is
 * three beats, each a small decision with an answer that is better or worse,
 * and the three together set the quality the pay is worked out from. It fits
 * in a phone session on purpose: three taps, a payslip, out.
 *
 * Each trade has its own three beats, so the market hall does not read like
 * the showroom. Nothing here decides anything — `packages/sim/src/work`
 * turns a run of choices into money.
 *
 * Twelve words or fewer on every line. No emoji, no symbols, no country.
 */

import type { WorkKindId } from './jobs.js';

/** How well an answer went. `good` is two points, `fine` one, `poor` none. */
export type BeatGrade = 'good' | 'fine' | 'poor';

/** Points a grade is worth, so the sim never carries its own table. */
export const BEAT_POINTS: Readonly<Record<BeatGrade, number>> = {
  good: 2,
  fine: 1,
  poor: 0,
};

export interface BeatOption {
  readonly id: string;
  /** Eight words at most: it sits on a button. */
  readonly label: string;
  readonly grade: BeatGrade;
  /** What happens, said back in a few words. Twelve words at most. */
  readonly reply: string;
}

export interface BeatDef {
  readonly id: string;
  /** The situation, twelve words at most. */
  readonly prompt: string;
  readonly options: readonly BeatOption[];
}

const HAUL: readonly BeatDef[] = [
  {
    id: 'haul-1',
    prompt: 'Two vans at once, and one trolley between them.',
    options: [
      {
        id: 'nearest-first',
        label: 'Clear the nearest van first',
        grade: 'good',
        reply: 'One van gone before the second even opens.',
      },
      {
        id: 'both-at-once',
        label: 'Work both at once',
        grade: 'fine',
        reply: 'Both move. Neither finishes early.',
      },
      {
        id: 'wait-for-help',
        label: 'Wait for somebody to help',
        grade: 'poor',
        reply: 'Nobody comes. The vans wait with you.',
      },
    ],
  },
  {
    id: 'haul-2',
    prompt: 'A crate of eggs under a crate of bricks.',
    options: [
      {
        id: 'bricks-off',
        label: 'Take the bricks off first',
        grade: 'good',
        reply: 'Slower, and every egg survives.',
      },
      {
        id: 'slide-it',
        label: 'Slide the eggs out sideways',
        grade: 'fine',
        reply: 'Out clean. One crate corner is not.',
      },
      {
        id: 'lift-both',
        label: 'Lift the pair together',
        grade: 'poor',
        reply: 'You hear it before you see it.',
      },
    ],
  },
  {
    id: 'haul-3',
    prompt: 'The hall opens in ten minutes. Half a van left.',
    options: [
      {
        id: 'stack-tight',
        label: 'Stack tight and keep going',
        grade: 'good',
        reply: 'Done on the bell. The keeper notices.',
      },
      {
        id: 'move-aisle',
        label: 'Move the rest to the aisle',
        grade: 'fine',
        reply: 'Out of the van. In somebody way.',
      },
      {
        id: 'leave-it',
        label: 'Leave it for the next shift',
        grade: 'poor',
        reply: 'The next shift has a name for you.',
      },
    ],
  },
];

const SORT: readonly BeatDef[] = [
  {
    id: 'sort-1',
    prompt: 'A crate where three of the twelve have turned.',
    options: [
      {
        id: 'pull-three',
        label: 'Pull the three, sell the nine',
        grade: 'good',
        reply: 'Nine good ones on the shelf, honestly.',
      },
      {
        id: 'bottom-layer',
        label: 'Hide them in the bottom layer',
        grade: 'poor',
        reply: 'Somebody finds them. Somebody always finds them.',
      },
      {
        id: 'whole-crate',
        label: 'Bin the whole crate',
        grade: 'fine',
        reply: 'Safe. The grocer counts the loss out loud.',
      },
    ],
  },
  {
    id: 'sort-2',
    prompt: 'The soft ones go cheap. How cheap is cheap?',
    options: [
      {
        id: 'mark-half',
        label: 'Mark them half and stack them front',
        grade: 'good',
        reply: 'Gone by closing. Nothing thrown away.',
      },
      {
        id: 'mark-tiny',
        label: 'Knock a little off',
        grade: 'fine',
        reply: 'Some sell. Some sit there looking soft.',
      },
      {
        id: 'full-price',
        label: 'Leave them at full price',
        grade: 'poor',
        reply: 'Two customers put them back, slowly.',
      },
    ],
  },
  {
    id: 'sort-3',
    prompt: 'Somebody has mixed the new crates into the old.',
    options: [
      {
        id: 'oldest-front',
        label: 'Oldest to the front, new behind',
        grade: 'good',
        reply: 'The shelf sells in the order it should.',
      },
      {
        id: 'one-pile',
        label: 'Sell them as one pile',
        grade: 'fine',
        reply: 'It moves. Half of it moves too late.',
      },
      {
        id: 'new-front',
        label: 'New to the front, it looks better',
        grade: 'poor',
        reply: 'Pretty shelf. A crate of waste behind it.',
      },
    ],
  },
];

const COUNTER: readonly BeatDef[] = [
  {
    id: 'counter-1',
    prompt: 'A queue of four and the card reader has gone quiet.',
    options: [
      {
        id: 'tally-aloud',
        label: 'Tally by hand and keep the queue moving',
        grade: 'good',
        reply: 'Four served. Nobody leaves the shop.',
      },
      {
        id: 'restart-it',
        label: 'Restart the reader',
        grade: 'fine',
        reply: 'It comes back. Two of them did not wait.',
      },
      {
        id: 'close-till',
        label: 'Close the till and put a note up',
        grade: 'poor',
        reply: 'The queue reads the note and goes elsewhere.',
      },
    ],
  },
  {
    id: 'counter-2',
    prompt: 'Somebody wants the last of the good bread. So does somebody else.',
    options: [
      {
        id: 'halve-it',
        label: 'Offer to halve it',
        grade: 'good',
        reply: 'Both take half. Both come back tomorrow.',
      },
      {
        id: 'first-asked',
        label: 'First one who asked',
        grade: 'fine',
        reply: 'Fair, and the other one remembers.',
      },
      {
        id: 'highest-offer',
        label: 'Let them bid for it',
        grade: 'poor',
        reply: 'You run an auction. Nobody enjoys it.',
      },
    ],
  },
  {
    id: 'counter-3',
    prompt: 'Half past one. Nobody in. The shelves are a state.',
    options: [
      {
        id: 'face-shelves',
        label: 'Face the shelves while it is quiet',
        grade: 'good',
        reply: 'Morning shift walks into a tidy shop.',
      },
      {
        id: 'count-float',
        label: 'Count the float early',
        grade: 'fine',
        reply: 'Counted twice, because somebody came in.',
      },
      {
        id: 'sit-down',
        label: 'Sit on the stool',
        grade: 'poor',
        reply: 'A fine stool. A worse shop at six.',
      },
    ],
  },
];

const REPAIR: readonly BeatDef[] = [
  {
    id: 'repair-1',
    prompt: 'A kettle, a lamp and a chair. One hour.',
    options: [
      {
        id: 'quick-two',
        label: 'The two quick ones first',
        grade: 'good',
        reply: 'Two mended, one honestly explained.',
      },
      {
        id: 'hardest-first',
        label: 'Start with the chair',
        grade: 'fine',
        reply: 'The chair is solid. The kettle is not done.',
      },
      {
        id: 'all-three',
        label: 'All three at once',
        grade: 'poor',
        reply: 'Three half-mended things and a lost screw.',
      },
    ],
  },
  {
    id: 'repair-2',
    prompt: 'The part you need is the wrong size by a hair.',
    options: [
      {
        id: 'file-it',
        label: 'File it down to fit',
        grade: 'good',
        reply: 'Fits. Holds. Nobody will ever know.',
      },
      {
        id: 'force-it',
        label: 'Force it in',
        grade: 'poor',
        reply: 'In, and cracked. It comes back next week.',
      },
      {
        id: 'order-right',
        label: 'Order the right one',
        grade: 'fine',
        reply: 'Correct, and the owner waits three days.',
      },
    ],
  },
  {
    id: 'repair-3',
    prompt: 'It works on the bench. It rattles when you lift it.',
    options: [
      {
        id: 'find-rattle',
        label: 'Find the rattle',
        grade: 'good',
        reply: 'One loose nut. Two minutes. Silent now.',
      },
      {
        id: 'tape-it',
        label: 'Pack it with tape',
        grade: 'fine',
        reply: 'Quiet, for a while, which is not the same.',
      },
      {
        id: 'hand-it-over',
        label: 'Hand it over as it is',
        grade: 'poor',
        reply: 'They rattle it at you across the stall.',
      },
    ],
  },
];

const PRESS: readonly BeatDef[] = [
  {
    id: 'press-1',
    prompt: 'A rail of forty, none of them in a size.',
    options: [
      {
        id: 'size-order',
        label: 'Rehang it in size order',
        grade: 'good',
        reply: 'Customers find things. Customers buy things.',
      },
      {
        id: 'by-colour',
        label: 'Hang it by colour',
        grade: 'fine',
        reply: 'It photographs well. It shops badly.',
      },
      {
        id: 'leave-rail',
        label: 'Leave the rail alone',
        grade: 'poor',
        reply: 'Four people look. Nobody digs.',
      },
    ],
  },
  {
    id: 'press-2',
    prompt: 'The iron is hotter than the label on this shirt likes.',
    options: [
      {
        id: 'cloth-between',
        label: 'Press through a cloth',
        grade: 'good',
        reply: 'Crease gone, shirt intact, label vindicated.',
      },
      {
        id: 'quick-pass',
        label: 'One quick pass',
        grade: 'fine',
        reply: 'Mostly flat. Slightly shiny at the shoulder.',
      },
      {
        id: 'press-hard',
        label: 'Lean on it',
        grade: 'poor',
        reply: 'You have ironed a window into the sleeve.',
      },
    ],
  },
  {
    id: 'press-3',
    prompt: 'A coat with a torn pocket and a good price on it.',
    options: [
      {
        id: 'stitch-it',
        label: 'Stitch the pocket, keep the price',
        grade: 'good',
        reply: 'Sold within the hour, at the full price.',
      },
      {
        id: 'mark-down',
        label: 'Mark it down and say why',
        grade: 'fine',
        reply: 'Honest, and cheaper than it needed to be.',
      },
      {
        id: 'pocket-in',
        label: 'Turn the torn side to the wall',
        grade: 'poor',
        reply: 'Sold, returned, and remembered.',
      },
    ],
  },
];

const FLOOR: readonly BeatDef[] = [
  {
    id: 'floor-1',
    prompt: 'Somebody has been circling the same lamp for ten minutes.',
    options: [
      {
        id: 'ask-room',
        label: 'Ask which room it is for',
        grade: 'good',
        reply: 'They buy the lamp and a shade for it.',
      },
      {
        id: 'quote-price',
        label: 'Tell them the price',
        grade: 'fine',
        reply: 'They knew the price. They wanted a reason.',
      },
      {
        id: 'hover',
        label: 'Stand near them',
        grade: 'poor',
        reply: 'They put the lamp down and leave.',
      },
    ],
  },
  {
    id: 'floor-2',
    prompt: 'The big sofa is sold and the floor looks empty.',
    options: [
      {
        id: 'rebuild-corner',
        label: 'Rebuild the corner round the next one',
        grade: 'good',
        reply: 'The floor reads full again in twenty minutes.',
      },
      {
        id: 'pull-in',
        label: 'Pull everything in a bit',
        grade: 'fine',
        reply: 'Tighter. Still a hole where the sofa was.',
      },
      {
        id: 'wait-delivery',
        label: 'Wait for the delivery',
        grade: 'poor',
        reply: 'The delivery is days away. The hole is now.',
      },
    ],
  },
  {
    id: 'floor-3',
    prompt: 'A customer wants the display pan, not a boxed one.',
    options: [
      {
        id: 'swap-display',
        label: 'Sell it and dress the gap',
        grade: 'good',
        reply: 'Sale made, display intact, everyone pleased.',
      },
      {
        id: 'offer-boxed',
        label: 'Offer the boxed one again',
        grade: 'fine',
        reply: 'They take it, with a face.',
      },
      {
        id: 'refuse',
        label: 'Say the display is not for sale',
        grade: 'poor',
        reply: 'They leave. The pan stays beautifully arranged.',
      },
    ],
  },
];

/** The beats of each trade. Every shift has three. */
export const BEATS: Readonly<Record<WorkKindId, readonly BeatDef[]>> = {
  haul: HAUL,
  sort: SORT,
  counter: COUNTER,
  repair: REPAIR,
  press: PRESS,
  floor: FLOOR,
};

/** How many beats one shift runs. The same for every trade. */
export const BEATS_PER_SHIFT = 3;
