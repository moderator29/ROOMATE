/**
 * What the contextual panel shows, and in what order.
 *
 * Lane F's half of `docs/INTERACTION-CONTRACT.md` §5: the simulation hands
 * over everything near the player with every verb already judged, and this
 * decides what a 390 pixel screen gets to see, which row is the one gold,
 * and what goes behind **More**.
 *
 * Pure on purpose. The panel it feeds is a React component and cannot be
 * unit tested in this repository — there is no renderer in the test setup —
 * so every decision worth testing lives here and the component only draws
 * what comes out. The same split as `screens/yard/previews.ts`.
 *
 * It never asks whether an action may be taken. `state` arrives decided,
 * with the sentence already written; if this file ever has to know what time
 * the bar shuts, the contract has failed.
 */

import type { ActionState, InteractionKind, InteractionTarget } from '@roomate/shared';

/** One line in the panel: a verb, the thing it acts on, and its state. */
export interface PanelRow {
  /** Unique across the panel: a target can offer two verbs, never one twice. */
  readonly key: string;
  readonly targetId: string;
  readonly actionId: string;
  readonly kind: InteractionKind;
  /** The thing: "The fridge", "Nel". */
  readonly targetName: string;
  /** The verb as a player reads it: "Wash a plate". */
  readonly label: string;
  /** Flavour under the verb, where there is any. */
  readonly note: string | null;
  readonly state: ActionState;
  /** True when the raccoon would walk over first. One tap, not a refusal. */
  readonly walk: boolean;
  /** Roughly how long it takes, in sim seconds, or null for one beat. */
  readonly seconds: number | null;
}

/** Everything the panel draws, worked out once per change in what is near. */
export interface PanelPlan {
  /** The rows on the face of the panel, in the order they are read. */
  readonly rows: readonly PanelRow[];
  /**
   * The key of the row that gets the gold, or null when nothing on the face
   * can be pressed.
   *
   * One gold per screen (§5). It is the running action while one runs — the
   * thing the player is already doing outranks anything they could start —
   * and otherwise the first ready row. The rows keep their own order either
   * way: the gold marks one of them, it does not move it.
   */
  readonly leadKey: string | null;
  /** Everything that did not fit, plus every `extra`. Behind More. */
  readonly more: readonly PanelRow[];
  /** True when there is nothing near at all: the panel says so in one line. */
  readonly empty: boolean;
}

/**
 * Rows a short screen shows before More, the lead included.
 *
 * §5 budgeted three. The right edge was then measured at 844x390 with the
 * panel on it, and three does not exist: the band between the pause button
 * and the bottom of the screen is 272 pixels, and the wheel, the ways out
 * and this want 344 of it. So a phone held sideways gets the row a thumb
 * would land on, with More beside it on the same rung — one tap from the
 * whole list, nothing covering the room, and the ladder untouched. The
 * measurement is written into `docs/INTERACTION-CONTRACT.md` §5.
 */
export const SHORT_ROWS = 1;
/**
 * Rows a taller screen shows before More, the lead included.
 *
 * Four rather than §5's five, for the same measured reason: with More under
 * them, five rows put the panel through the actions wheel at 1180x820.
 */
export const TALL_ROWS = 4;

const RANK_ORDER = { primary: 0, secondary: 1, extra: 2 } as const;

/** A row and the numbers it sorts on, kept apart from what the panel draws. */
interface Candidate {
  readonly row: PanelRow;
  readonly rank: number;
  readonly incidental: boolean;
  readonly distance: number;
  readonly running: boolean;
  /** The order it arrived in, so the sort is stable on every engine. */
  readonly index: number;
}

function candidatesOf(targets: readonly InteractionTarget[]): readonly Candidate[] {
  const out: Candidate[] = [];
  for (const target of targets) {
    for (const action of target.actions) {
      out.push({
        row: {
          key: `${target.id}:${action.id}`,
          targetId: target.id,
          actionId: action.id,
          kind: target.kind,
          targetName: target.name,
          label: action.label,
          note: action.note,
          state: action.state,
          walk: target.reach === 'walk',
          seconds: action.seconds,
        },
        rank: RANK_ORDER[action.rank],
        incidental: target.incidental,
        distance: target.distance,
        running: action.state.kind === 'running',
        index: out.length,
      });
    }
  }
  return out;
}

/**
 * Rank, then what you are standing at, then distance.
 *
 * Incidental before reach is deliberate and it is the bug the simulation's
 * own sort already fixed: the rug the raccoon stands in the middle of
 * measures nearer than the fridge he is standing at, so the whole room used
 * to point at the carpet. A rug loses to anything that is not a rug at the
 * same rank, however close it is.
 */
function compare(a: Candidate, b: Candidate): number {
  if (a.running !== b.running) return a.running ? -1 : 1;
  if (a.rank !== b.rank) return a.rank - b.rank;
  if (a.incidental !== b.incidental) return a.incidental ? 1 : -1;
  if (a.row.walk !== b.row.walk) return a.row.walk ? 1 : -1;
  if (a.distance !== b.distance) return a.distance - b.distance;
  return a.index - b.index;
}

/**
 * The same verb on two of the same thing, said once.
 *
 * The flat has two plants and two pairs of slippers, and the panel drew
 * "Water Plant — the plant" twice, word for word, one above the other. Two
 * identical rows read as a bug however true they are, and a player who taps
 * one means "water a plant" rather than that plant. The list is already
 * sorted, so the one kept is the nearest, which is the one they would have
 * got anyway.
 */
function dedupe(sorted: readonly Candidate[]): readonly Candidate[] {
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const candidate of sorted) {
    const said = `${candidate.row.label}|${candidate.row.targetName}`;
    if (seen.has(said)) continue;
    seen.add(said);
    out.push(candidate);
  }
  return out;
}

/**
 * Everything near the player, as the panel will draw it.
 *
 * `budget` counts the rows on the face of the panel, the lead included.
 * Everything past it, and every `extra` whatever the room is like, goes
 * behind More — a verb ranked `extra` by the simulation is never promoted
 * by a quiet corner.
 */
export function planPanel(
  targets: readonly InteractionTarget[],
  budget: number = SHORT_ROWS,
): PanelPlan {
  const sorted = dedupe([...candidatesOf(targets)].sort(compare));
  if (sorted.length === 0) {
    return { rows: [], leadKey: null, more: [], empty: true };
  }

  const face: Candidate[] = [];
  const more: Candidate[] = [];
  for (const candidate of sorted) {
    const extra = candidate.rank === RANK_ORDER.extra;
    if (!extra && face.length < Math.max(1, budget)) face.push(candidate);
    else more.push(candidate);
  }

  /*
   * The gold goes on the thing a thumb would land on, and only when it can
   * actually be pressed: a dimmed row in gold is a button that looks like
   * the answer and is not. A running action takes it, because the ring the
   * player is watching is the one thing on the panel that is happening.
   */
  const lead = face.find(
    (candidate) => candidate.running || candidate.row.state.kind === 'ready',
  );

  return {
    rows: face.map((candidate) => candidate.row),
    leadKey: lead === undefined ? null : lead.row.key,
    more: more.map((candidate) => candidate.row),
    empty: false,
  };
}
