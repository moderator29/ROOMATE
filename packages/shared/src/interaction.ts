/**
 * What the player is standing near, and what they may do with it.
 *
 * The shape agreed in `docs/INTERACTION-CONTRACT.md` §3, and §9 as the
 * coordinator settled it. It lives here rather than in `packages/sim`
 * because the Colyseus room has to be able to fill exactly what the local
 * game fills today — one shape, one panel, whether the answer came from the
 * tab or from the server.
 *
 * Three rules travel with it, and each is here because of something already
 * shipped and fixed:
 *
 * 1. **An action that cannot be taken is still drawn, with its reason.** A
 *    verb that vanishes when the shop shuts teaches a player nothing.
 * 2. **`line` is written on the simulation's side, in the game's voice,
 *    twelve words or fewer.** The panel does not compose sentences about
 *    the world.
 * 3. **No price, no balance and no money travels on an intent.** "You are
 *    40 Coin short" is a line written after a decision, never a number the
 *    panel decided with.
 */

import { z } from 'zod';

/** What a thing is, so the panel can pick an icon and a heading. */
export const interactionKindSchema = z.enum([
  'object',
  'character',
  'portal',
  'venue',
  'vehicle',
]);
export type InteractionKind = z.infer<typeof interactionKindSchema>;

/** In arm's reach, or a few steps off. A step away is still offered. */
export const interactionReachSchema = z.enum(['now', 'walk']);
export type InteractionReach = z.infer<typeof interactionReachSchema>;

/** How an action ranks against the others on the same thing. */
export const actionRankSchema = z.enum(['primary', 'secondary', 'extra']);
export type ActionRank = z.infer<typeof actionRankSchema>;

/** One short written line. Twelve words is the house limit; this is the wire's. */
const lineSchema = z.string().min(1).max(90);

/**
 * Whether an action can be taken right now, and if not, why.
 *
 * `shut` and `cannot` both carry a sentence, because a dimmed control with
 * no explanation is the thing the founder has objected to twice.
 */
export const actionStateSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ready') }),
  z.object({ kind: z.literal('shut'), line: lineSchema }),
  z.object({ kind: z.literal('cannot'), line: lineSchema }),
  z.object({ kind: z.literal('running'), progress: z.number().min(0).max(1) }),
]);
export type ActionState =
  | { readonly kind: 'ready' }
  | { readonly kind: 'shut'; readonly line: string }
  | { readonly kind: 'cannot'; readonly line: string }
  | { readonly kind: 'running'; readonly progress: number };

export const interactionActionSchema = z.object({
  id: z.string().min(1).max(64),
  /** The verb as a player reads it: "Wash a plate", "Say hello". */
  label: z.string().min(1).max(40),
  /** Flavour, where there is any. Never an instruction. */
  note: lineSchema.nullable(),
  rank: actionRankSchema,
  state: actionStateSchema,
  /** Roughly how long it takes, in sim seconds, or null for one beat. */
  seconds: z.number().min(0).max(36_000).nullable(),
});
/**
 * The TypeScript shape is written out rather than inferred, because an
 * inferred one has a mutable `actions` array and everything in this repo is
 * read-only. `interaction.test.ts` parses a value of this type through the
 * schema, so the two cannot drift apart in silence.
 */
export interface InteractionAction {
  readonly id: string;
  readonly label: string;
  readonly note: string | null;
  readonly rank: ActionRank;
  readonly state: ActionState;
  readonly seconds: number | null;
}

export const interactionTargetSchema = z.object({
  id: z.string().min(1).max(80),
  kind: interactionKindSchema,
  /** Its own name: "The fridge", "Nel", "the front door". */
  name: z.string().min(1).max(48),
  /** One short line under it, or null. "Number 14, Market Row". */
  line: lineSchema.nullable(),
  /** Metres. The panel sorts on it and says nothing else about it. */
  distance: z.number().min(0).max(1_000),
  reach: interactionReachSchema,
  /** Never offered first: the rug underfoot, the picture on the wall. */
  incidental: z.boolean(),
  actions: z.array(interactionActionSchema).min(1).max(12),
});
export interface InteractionTarget {
  readonly id: string;
  readonly kind: InteractionKind;
  readonly name: string;
  readonly line: string | null;
  readonly distance: number;
  readonly reach: InteractionReach;
  readonly incidental: boolean;
  readonly actions: readonly InteractionAction[];
}

/**
 * The one call the panel makes. The simulation does the rest.
 *
 * Nothing else travels: anything that seems to need a third argument is two
 * actions wearing one name, and the thing it would name is already the
 * target. `docs/INTERACTION-CONTRACT.md` §9.3.
 */
export const actIntentSchema = z.object({
  targetId: z.string().min(1).max(80),
  actionId: z.string().min(1).max(64),
});
export type ActIntent = z.infer<typeof actIntentSchema>;
