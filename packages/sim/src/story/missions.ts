/**
 * Story missions: which one is running, how far along it is, and what
 * finishing it leaves behind.
 *
 * The writing lives in `packages/content/src/story/`; this file only ever
 * handles ids and counts. Pure like the rest of the simulation: no clock of
 * its own, no timers, no randomness. The client reports what happened in
 * the world as `StoryEvent`s and reads the state back: a person talked to, a
 * place reached, a thing bought, a decision made, a verb used in the flat
 * (`did`) and money that really left the Jar (`paid`).
 *
 * Four rules, each one a way a story system goes wrong:
 *
 * 1. **Nothing is counted that did not happen.** Progress moves only on an
 *    event that matches the objective in front of the player. Arriving at
 *    the market before you were asked to go there does not tick it off
 *    later; it is the walk you take *for* the mission that counts.
 *    Objectives run one at a time, in order.
 * 2. **A reward is owed, then paid, never both at once.** Finishing a
 *    mission puts it in `owed`. The client pays through the real Jar and
 *    only then calls `claimReward`. A failed payment leaves it owed, so it
 *    is retried, and a claimed one can never be paid twice.
 * 3. **A decision with a price is chosen after it is paid.** The sim cannot
 *    see the Jar, so `choose` is called once the client's debit has gone
 *    through. `optionCost` is what the button shows before the tap.
 * 4. **The save is the checkpoint.** The state is plain data and changes
 *    only through these functions, so the client writes it after every
 *    event and a resumed game is exactly where it was left. Abandoning a
 *    mission returns it to its own start: its checkpoint.
 */

import type {
  ChapterDef,
  CharacterId,
  Consequence,
  DecisionDef,
  DecisionOption,
  MissionDef,
  ObjectiveDef,
  StoryPayment,
} from '@roomate/content';

/** What the world reports to the story. */
export type StoryEvent =
  | { readonly type: 'talked'; readonly character: CharacterId }
  | { readonly type: 'arrived'; readonly place: string }
  | {
      readonly type: 'bought';
      readonly place: string;
      readonly count: number;
      /** What it was, by catalogue id, where the counter knows. */
      readonly item?: string;
    }
  | { readonly type: 'chose'; readonly decision: string; readonly option: string }
  /** A verb used in the flat on an object or a roommate, from the verb table. */
  | { readonly type: 'did'; readonly verb: string; readonly target: string }
  /** Money that really left the Jar, reported only once it moved. */
  | {
      readonly type: 'paid';
      readonly payment: StoryPayment;
      readonly amountMinor: number;
      readonly note: string;
    };

/** The mission in hand. */
export interface ActiveMission {
  readonly id: string;
  /** Index of the objective in front of the player. */
  readonly step: number;
  /** Progress on that objective, for the ones that count (`buy`). */
  readonly count: number;
  /** Whether the opening scene has been seen, so a resume does not replay it. */
  readonly opened: boolean;
}

export interface StoryState {
  readonly version: 1;
  readonly active: ActiveMission | null;
  /** Missions finished, in the order they were finished. */
  readonly done: readonly string[];
  /** Missions finished whose reward has not reached the Jar yet. */
  readonly owed: readonly string[];
  /** Missions whose reward has been paid. Never paid twice. */
  readonly paid: readonly string[];
  readonly flags: readonly string[];
  /** Decision id to the option chosen. */
  readonly choices: Readonly<Record<string, string>>;
  /** Trust the story has nudged, keyed `from>to`. Read by the relationships. */
  readonly trust: Readonly<Record<string, number>>;
}

export function createStoryState(): StoryState {
  return {
    version: 1,
    active: null,
    done: [],
    owed: [],
    paid: [],
    flags: [],
    choices: {},
    trust: {},
  };
}

/** Every mission across the chapters, in play order. */
export function allMissions(chapters: readonly ChapterDef[]): readonly MissionDef[] {
  return [...chapters]
    .sort((a, b) => a.number - b.number)
    .flatMap((chapter) => [...chapter.missions].sort((a, b) => a.order - b.order));
}

export function missionById(chapters: readonly ChapterDef[], id: string): MissionDef | undefined {
  return allMissions(chapters).find((mission) => mission.id === id);
}

function inHours(hours: readonly [number, number] | undefined, hour: number): boolean {
  if (hours === undefined) return true;
  const [from, to] = hours;
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** The first mission still to be offered. One the flat begins by itself never is. */
function toOffer(state: StoryState, chapters: readonly ChapterDef[]): MissionDef | undefined {
  return allMissions(chapters).find(
    (mission) => mission.quiet !== true && !state.done.includes(mission.id),
  );
}

/**
 * The next mission the story can offer, or null.
 *
 * Only one: the story is a line, not a board. The first unfinished mission
 * in play order is the candidate, and it is offered when the one before it
 * is done and the hour suits it. A mission already in hand is not offered.
 */
export function nextMission(
  state: StoryState,
  chapters: readonly ChapterDef[],
  hour: number,
): MissionDef | null {
  if (state.active !== null) return null;
  const candidate = toOffer(state, chapters);
  if (candidate === undefined) return null;
  const after = candidate.trigger.after;
  if (after !== null && !state.done.includes(after)) return null;
  if (!inHours(candidate.trigger.hours, hour)) return null;
  return candidate;
}

/**
 * Begin a quiet mission: a scene in the flat has just asked for it, so it is
 * in hand and opened at once. Does nothing while something else is in hand,
 * or once it has been done.
 */
export function beginQuietly(
  state: StoryState,
  chapters: readonly ChapterDef[],
  id: string,
): StoryState {
  const mission = missionById(chapters, id);
  if (mission?.quiet !== true || state.active !== null || state.done.includes(id)) return state;
  return { ...state, active: { id, step: 0, count: 0, opened: true } };
}

/** Why a mission could not be waiting for an hour, for the chip's line. */
export function waitingOnHour(
  state: StoryState,
  chapters: readonly ChapterDef[],
  hour: number,
): MissionDef | null {
  if (state.active !== null) return null;
  const candidate = toOffer(state, chapters);
  if (candidate === undefined) return null;
  const after = candidate.trigger.after;
  if (after !== null && !state.done.includes(after)) return null;
  return inHours(candidate.trigger.hours, hour) ? null : candidate;
}

export type StartResult =
  | { readonly ok: true; readonly state: StoryState; readonly mission: MissionDef }
  | { readonly ok: false; readonly reason: 'busy' | 'not-offered' };

/** Take the mission `nextMission` offered. */
export function startMission(
  state: StoryState,
  chapters: readonly ChapterDef[],
  id: string,
  hour: number,
): StartResult {
  if (state.active !== null) return { ok: false, reason: 'busy' };
  const offered = nextMission(state, chapters, hour);
  if (offered === null || offered.id !== id) return { ok: false, reason: 'not-offered' };
  return {
    ok: true,
    mission: offered,
    state: { ...state, active: { id, step: 0, count: 0, opened: false } },
  };
}

/** The opening scene has been played (or skipped). Saved, so a resume skips it. */
export function markOpened(state: StoryState): StoryState {
  if (state.active === null || state.active.opened) return state;
  return { ...state, active: { ...state.active, opened: true } };
}

/** The objective in front of the player, or null. */
export function currentObjective(
  state: StoryState,
  chapters: readonly ChapterDef[],
): ObjectiveDef | null {
  if (state.active === null) return null;
  const mission = missionById(chapters, state.active.id);
  return mission?.objectives[state.active.step] ?? null;
}

/**
 * Who a `talk` objective is asking for: the first name on its list that is
 * not the player. Null only for a list that names nobody but the player.
 */
export function talkTarget(objective: ObjectiveDef, player: CharacterId): CharacterId | null {
  if (objective.kind !== 'talk') return null;
  return objective.with.find((one) => one !== player) ?? null;
}

/** How much of the objective in hand is done, as `{ done, total }`. */
export function objectiveProgress(
  state: StoryState,
  chapters: readonly ChapterDef[],
): { readonly done: number; readonly total: number } | null {
  const objective = currentObjective(state, chapters);
  if (objective === null || state.active === null) return null;
  const total = objective.kind === 'buy' ? objective.count : 1;
  return { done: Math.min(total, state.active.count), total };
}

function decisionOf(mission: MissionDef, id: string): DecisionDef | undefined {
  return mission.decisions?.find((decision) => decision.id === id);
}

/** The option a decision would take, or undefined if it is not one of its options. */
export function decisionOption(
  chapters: readonly ChapterDef[],
  decisionId: string,
  optionId: string,
): DecisionOption | undefined {
  for (const mission of allMissions(chapters)) {
    const found = decisionOf(mission, decisionId)?.options.find((o) => o.id === optionId);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** What an option costs, in minor units, before the tap. Zero for a free one. */
export function optionCost(
  chapters: readonly ChapterDef[],
  decisionId: string,
  optionId: string,
): number {
  return decisionOption(chapters, decisionId, optionId)?.costMinor ?? 0;
}

/**
 * Whether a decision would be taken right now, asked before any coins move.
 *
 * A priced option is paid through the Jar first and reported after, so the
 * client must know the report will land before it debits: the decision is
 * the objective in front of the player, its opening has played, the option
 * is one of its own, and it has not already been answered.
 */
export function canChoose(
  state: StoryState,
  chapters: readonly ChapterDef[],
  decisionId: string,
  optionId: string,
): boolean {
  const active = state.active;
  if (active === null || !active.opened) return false;
  const objective = currentObjective(state, chapters);
  if (objective?.kind !== 'choose' || objective.decision !== decisionId) return false;
  if (state.choices[decisionId] !== undefined) return false;
  const mission = missionById(chapters, active.id);
  if (mission === undefined) return false;
  return decisionOf(mission, decisionId)?.options.some((o) => o.id === optionId) ?? false;
}

/** The decision the player is being asked right now, or null. */
export function pendingDecision(
  state: StoryState,
  chapters: readonly ChapterDef[],
): DecisionDef | null {
  const active = state.active;
  if (active === null || !active.opened) return null;
  const objective = currentObjective(state, chapters);
  if (objective?.kind !== 'choose' || state.choices[objective.decision] !== undefined) return null;
  const mission = missionById(chapters, active.id);
  return mission === undefined ? null : (decisionOf(mission, objective.decision) ?? null);
}

function keyOf(from: string, to: string): string {
  return `${from}>${to}`;
}

/** Apply a consequence's flags and trust nudges. Flags are a set. */
export function applyConsequence(state: StoryState, then: Consequence): StoryState {
  const flags = [...state.flags];
  for (const flag of then.flags ?? []) if (!flags.includes(flag)) flags.push(flag);
  const trust: Record<string, number> = { ...state.trust };
  for (const nudge of then.trust ?? []) {
    const key = keyOf(nudge.from, nudge.to);
    trust[key] = (trust[key] ?? 0) + nudge.delta;
  }
  return { ...state, flags, trust };
}

function matches(objective: ObjectiveDef, event: StoryEvent, player: CharacterId): number {
  switch (objective.kind) {
    case 'talk':
      return event.type === 'talked' &&
        event.character !== player &&
        objective.with.includes(event.character)
        ? 1
        : 0;
    case 'arrive':
      return event.type === 'arrived' && event.place === objective.place ? 1 : 0;
    case 'buy':
      return event.type === 'bought' &&
        (objective.items === undefined ||
          (event.item !== undefined && objective.items.includes(event.item))) &&
        (objective.places.length === 0 || objective.places.includes(event.place))
        ? Math.max(0, Math.floor(event.count))
        : 0;
    case 'choose':
      return event.type === 'chose' && event.decision === objective.decision ? 1 : 0;
    case 'do':
      return event.type === 'did' &&
        event.verb === objective.verb &&
        (objective.targets.length === 0 || objective.targets.includes(event.target))
        ? 1
        : 0;
    case 'pay':
      return event.type === 'paid' &&
        event.amountMinor > 0 &&
        objective.payments.includes(event.payment)
        ? 1
        : 0;
  }
}

export interface StoryStep {
  readonly state: StoryState;
  /** True when the event moved anything. Nothing to save otherwise. */
  readonly moved: boolean;
  /** The objective this event finished, if it finished one. */
  readonly finishedObjective: ObjectiveDef | null;
  /** The mission this event finished, if it finished one. */
  readonly finishedMission: MissionDef | null;
  /** The option chosen, when the event was a decision. */
  readonly chosen: DecisionOption | null;
}

const UNMOVED = (state: StoryState): StoryStep => ({
  state,
  moved: false,
  finishedObjective: null,
  finishedMission: null,
  chosen: null,
});

/**
 * Report something that happened in the world.
 *
 * Moves the objective in hand when the event is the one it asks for, and
 * closes the mission when its last objective is done: flags and trust from
 * the mission's consequences, and its reward put in `owed`.
 */
export function reportStory(
  state: StoryState,
  chapters: readonly ChapterDef[],
  event: StoryEvent,
  player: CharacterId,
): StoryStep {
  const held = state.active;
  if (held === null || !held.opened) return UNMOVED(state);
  const mission = missionById(chapters, held.id);
  const asked = mission?.objectives[held.step];
  if (mission === undefined || asked === undefined) return UNMOVED(state);
  /* He was only being sent there for the next step, and has done that already. */
  const after = mission.objectives[held.step + 1];
  const ahead =
    asked.kind === 'arrive' &&
    asked.onlyForNext === true &&
    after !== undefined &&
    matches(after, event, player) > 0;
  const active = ahead ? { ...held, step: held.step + 1, count: 0 } : held;
  const objective = ahead ? after : asked;

  const gained = matches(objective, event, player);
  if (gained <= 0) return UNMOVED(state);

  let next: StoryState = state;
  let chosen: DecisionOption | null = null;
  if (event.type === 'chose') {
    const decision = decisionOf(mission, event.decision);
    const option = decision?.options.find((o) => o.id === event.option);
    if (decision === undefined || option === undefined) return UNMOVED(state);
    if (state.choices[decision.id] !== undefined) return UNMOVED(state);
    chosen = option;
    next = applyConsequence(
      { ...next, choices: { ...next.choices, [decision.id]: option.id } },
      option.then,
    );
  }

  const total = objective.kind === 'buy' ? objective.count : 1;
  const count = active.count + gained;
  if (count < total) {
    return {
      ...UNMOVED({ ...next, active: { ...active, count } }),
      moved: true,
      chosen,
    };
  }

  const step = active.step + 1;
  if (step < mission.objectives.length) {
    return {
      state: { ...next, active: { ...active, step, count: 0 } },
      moved: true,
      finishedObjective: objective,
      finishedMission: null,
      chosen,
    };
  }

  const closed = applyConsequence(
    {
      ...next,
      active: null,
      done: [...next.done, mission.id],
      owed: mission.rewardMinor > 0 ? [...next.owed, mission.id] : next.owed,
    },
    mission.then,
  );
  return {
    state: closed,
    moved: true,
    finishedObjective: objective,
    finishedMission: mission,
    chosen,
  };
}

/**
 * The reward reached the Jar: stop owing it. Refuses a mission that is not
 * owed, so a second call — a double tap, a replayed save — pays nothing.
 */
export function claimReward(
  state: StoryState,
  missionId: string,
): { readonly ok: true; readonly state: StoryState } | { readonly ok: false } {
  if (!state.owed.includes(missionId) || state.paid.includes(missionId)) return { ok: false };
  return {
    ok: true,
    state: {
      ...state,
      owed: state.owed.filter((id) => id !== missionId),
      paid: [...state.paid, missionId],
    },
  };
}

/**
 * Walk away from the mission in hand. Back to its checkpoint — its own
 * start — and offered again next time. Refused for a mission written as
 * one you cannot leave, and nothing it already cost is given back.
 */
export function abandonMission(
  state: StoryState,
  chapters: readonly ChapterDef[],
): { readonly ok: true; readonly state: StoryState } | { readonly ok: false } {
  if (state.active === null) return { ok: false };
  const mission = missionById(chapters, state.active.id);
  if (mission === undefined || !mission.abandonable) return { ok: false };
  /* A decision already made stays made: its price was paid. */
  return { ok: true, state: { ...state, active: null } };
}

/**
 * Bring a loaded save into line with the chapters that exist today.
 *
 * A save from an older build can name a mission that has since been
 * renamed, or a step past the end of a mission that was shortened. Neither
 * is a crash: an unknown mission in hand is dropped back to "not started",
 * a step past the end is clamped to the last objective, and finished ids
 * the chapters no longer have are kept, harmlessly, as history.
 */
export function reconcileStory(state: StoryState, chapters: readonly ChapterDef[]): StoryState {
  const active = state.active;
  if (active === null) return state;
  const mission = missionById(chapters, active.id);
  if (mission === undefined || state.done.includes(active.id)) return { ...state, active: null };
  const last = mission.objectives.length - 1;
  if (active.step <= last) return state;
  return { ...state, active: { ...active, step: last, count: 0 } };
}

/** Which chapter the player is in: the chapter of the next unfinished mission. */
export function currentChapter(
  state: StoryState,
  chapters: readonly ChapterDef[],
): ChapterDef | null {
  const next = toOffer(state, chapters);
  if (next === undefined) return null;
  return chapters.find((chapter) => chapter.number === next.chapter) ?? null;
}

/** Whether every mission of a chapter is finished. */
export function chapterDone(state: StoryState, chapter: ChapterDef): boolean {
  return chapter.missions.every(
    (mission) => mission.quiet === true || state.done.includes(mission.id),
  );
}
