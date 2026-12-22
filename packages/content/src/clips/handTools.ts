/**
 * What a raccoon holds while he plays a chore clip: the broom while he
 * sweeps, the pan and brush at the dustpan, the cloth at the counter. The
 * client draws it on his paws (`scene/HeldTool.tsx`) from this table alone,
 * so any rig playing the clip (the player, a roommate, the caretaker in the
 * square, a film's actor) has the tool in hand with no extra wiring.
 *
 * How a tool is held:
 *
 * - `right` or `left`: in that paw, turned with it.
 * - `line`: along the line from the upper paw (`from`) through the lower one
 *   (`to`), like a broom handle. With `floor`, the line is carried on until
 *   it meets the floor, and the head sits flat there: the bristles are on
 *   the boards whatever the arms are doing.
 * - `between`: halfway between the two paws, facing the way he faces: a
 *   basket, a rug held up by its corners.
 *
 * `from` and `to` are shares of the clip's length: a picked-up thing is in
 * the paw only once the paw has closed on it.
 */

import type { AuthoredClip } from './authored.js';

export const HAND_TOOLS = [
  'broom',
  'dustpan',
  'brush',
  'cloth',
  'spray',
  'basket',
  'watering-can',
  'rug',
  'pot',
  'sponge',
  'sock',
  'letters',
  'mug',
  'bin-bag',
  'plug',
  'remote',
  'log',
] as const;
export type HandTool = (typeof HAND_TOOLS)[number];

export type ToolGrip =
  | { readonly kind: 'right' | 'left' }
  | { readonly kind: 'line'; readonly upper: 'left' | 'right'; readonly floor: boolean }
  | { readonly kind: 'between' };

export interface HeldToolDef {
  readonly tool: HandTool;
  readonly grip: ToolGrip;
  /** Shares of the clip's length it is held for. Left out, the whole clip. */
  readonly from?: number;
  readonly to?: number;
}

const RIGHT: ToolGrip = { kind: 'right' };
const LEFT: ToolGrip = { kind: 'left' };
const BETWEEN: ToolGrip = { kind: 'between' };
const BROOM_ON_FLOOR: ToolGrip = { kind: 'line', upper: 'left', floor: true };

/** Every tool a clip puts in his paws. A clip with nothing in hand is not listed. */
export const CLIP_TOOLS: Readonly<Partial<Record<AuthoredClip, readonly HeldToolDef[]>>> = {
  sweep: [{ tool: 'broom', grip: BROOM_ON_FLOOR }],
  'sweep-floor': [{ tool: 'broom', grip: BROOM_ON_FLOOR }],
  dustpan: [
    { tool: 'dustpan', grip: LEFT },
    { tool: 'brush', grip: RIGHT },
  ],
  'wipe-counter': [
    { tool: 'cloth', grip: RIGHT },
    { tool: 'spray', grip: LEFT },
  ],
  'fold-laundry': [{ tool: 'cloth', grip: RIGHT }],
  'carry-basket': [{ tool: 'basket', grip: BETWEEN }],
  'basket-squat': [{ tool: 'basket', grip: BETWEEN }],
  'water-plant': [{ tool: 'watering-can', grip: RIGHT }],
  'shake-rug': [{ tool: 'rug', grip: BETWEEN }],
  'scrub-pot': [
    { tool: 'pot', grip: LEFT },
    { tool: 'sponge', grip: RIGHT },
  ],
  'broom-guitar': [{ tool: 'broom', grip: { kind: 'line', upper: 'left', floor: false } }],
  'sock-sniff': [{ tool: 'sock', grip: RIGHT }],
  'plug-in': [{ tool: 'plug', grip: RIGHT, from: 0, to: 0.5 }],
  'press-remote': [{ tool: 'remote', grip: RIGHT }],
};

/**
 * The thing a pick-up closes the paw on, by what is being picked up: the
 * pick-up clip is one movement for many things. The paw closes at 0.95 s of
 * 2.4 (`chores.ts`).
 */
export const PICK_UP_FROM = 0.95 / 2.4;

/** Which tools a clip holds at a share of its length. */
export function toolsAt(clip: AuthoredClip, share: number): readonly HeldToolDef[] {
  return (CLIP_TOOLS[clip] ?? []).filter(
    (def) => share >= (def.from ?? 0) && share <= (def.to ?? 1),
  );
}

/**
 * How the tools look: sizes in metres for a raccoon of the model's own
 * height, and the colours, which are the flat's own (`PALETTE`, `PROPS`)
 * so a broom in the kitchen belongs to the kitchen.
 */
export const TOOL_LOOK = {
  broom: { handle: 1.02, handleRadius: 0.013, headWidth: 0.3, headDepth: 0.06, bristle: 0.075 },
  dustpan: { width: 0.26, depth: 0.22, lip: 0.05 },
  brush: { length: 0.2, width: 0.06 },
  basket: { width: 0.44, depth: 0.32, height: 0.26 },
  rug: { width: 0.7, drop: 0.62 },
  /**
   * The tied bin bag, metres: its size from the knot down, its folds, how
   * quickly its weight follows the paw (per second), the most it leans
   * (radians), and how far off the floor it sags to, never lower.
   */
  sack: {
    drop: 0.36,
    radius: 0.145,
    flat: 0.86,
    around: 40,
    folds: 10,
    fold: 0.16,
    lump: 0.09,
    follow: 9,
    mostLean: 0.32,
    clear: 0.012,
    leastTall: 0.6,
    /** It lies against his leg, so it hangs out to his side by this angle, radians, and this far, metres. */
    outBy: 0.34,
    outM: 0.05,
  },
  colours: {
    handle: '#b98a5a',
    broomHead: '#3f6f8f',
    bristle: '#d9b44a',
    dustpan: '#4f8a6a',
    cloth: '#e7c45a',
    spray: '#5aa0c8',
    sprayCap: '#f1efe6',
    basket: '#d8c3a0',
    basketWeave: '#b8956a',
    basketHandle: '#4a3a2a',
    can: '#5f9f7a',
    rug: '#c46a4f',
    rugStripe: '#f0e2c4',
    pot: '#9aa3a8',
    sponge: '#f2c94c',
    sock: '#f3f1ea',
    sockStripe: '#c94f4f',
    letters: '#f6f1e3',
    log: '#4a5d8a',
    pencil: '#e0a83a',
    mug: '#e46e55',
    binBag: '#2f3437',
    plug: '#2f3437',
    remote: '#3a3f44',
  },
} as const;
