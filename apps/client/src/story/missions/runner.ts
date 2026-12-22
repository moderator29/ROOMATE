/**
 * Story mode, running: the client's hand on the mission rules.
 *
 * The rules are the simulation's (`packages/sim/src/story/missions.ts`) and
 * the words are content's. This store holds the two things neither of them
 * can: the save (through `storySave.ts`) and the scene queue — the title
 * card, the lines, the decision and the mission-done card the player is
 * looking at, in order.
 *
 * Three promises it keeps, each one a way a story system lies:
 *
 * 1. **Nothing is counted that did not happen.** The world reports through
 *    `bus.ts`; this passes each report to `reportStory` and saves whatever
 *    comes back. The screen never ticks an objective itself.
 * 2. **Money moves before it is mentioned.** A reward is paid through the
 *    real Jar and claimed in the save before the card says so; a priced
 *    option is debited through the Jar before the decision is reported, and
 *    only after `canChoose` has said the report will land.
 * 3. **A scene is never a trap.** Every line advances with one tap and every
 *    opening skips with one; a decision can be put off and comes back when
 *    the player taps the story card.
 */

import { create } from 'zustand';
import {
  CHAPTERS,
  formatCoinsFull,
  storyLine,
  type MissionDef,
  type SceneLine,
} from '@roomate/content';
import {
  abandonMission,
  canChoose,
  chapterDone,
  claimReward,
  decisionOption,
  markOpened,
  missionById,
  nextMission,
  optionCost,
  pendingDecision,
  reportStory,
  startMission,
  storyRewardKey,
  type StoryEvent,
  type StoryState,
} from '@roomate/sim';
import { playSound } from '../../audio/bus.ts';
import { useGameStore } from '../../game/store.ts';
import { useJar } from '../../state/jar.ts';
import { useProfile } from '../../state/profile.ts';
import { useStorySave } from '../../state/storySave.ts';
import { hearStory } from './bus.ts';

/** One thing on screen. Scenes group stages so a skip takes the whole scene. */
export type Stage =
  | { readonly kind: 'card'; readonly scene: number; readonly missionId: string }
  | {
      readonly kind: 'line';
      readonly scene: number;
      readonly line: SceneLine;
      /** Set on an opening's lines: finishing the scene marks it opened. */
      readonly opens: string | null;
    }
  | { readonly kind: 'decision'; readonly scene: number; readonly decisionId: string }
  | {
      readonly kind: 'done';
      readonly scene: number;
      readonly missionId: string;
      /** Minor units the Jar really took in, or null while it is owed. */
      readonly paidMinor: number | null;
      /** The chapter this mission closed, when it was the chapter's last. */
      readonly chapter: number | null;
    };

export interface StoryRunner {
  readonly queue: readonly Stage[];
  /** Why the last priced option was refused, in the player's words. */
  readonly refusal: string | null;
  /** Take the mission the story is offering. */
  readonly begin: () => void;
  /** Show the opening again for a mission in hand whose opening was never seen. */
  readonly resume: () => void;
  /** The next stage. */
  readonly advance: () => void;
  /** Leave the whole scene in front of the player. */
  readonly skip: () => void;
  /** Answer the decision on screen. Pays first when it has a price. */
  readonly choose: (decisionId: string, optionId: string) => void;
  /** Walk away from the mission in hand, if it allows it. */
  readonly abandon: () => boolean;
  /** Retry any reward still owed. */
  readonly payOwed: () => void;
}

let scenes = 0;
function nextScene(): number {
  scenes += 1;
  return scenes;
}

function chapters(): typeof CHAPTERS {
  return CHAPTERS;
}

function story(): StoryState {
  return useStorySave.getState().story;
}

function commit(next: StoryState): void {
  useStorySave.getState().commit(next);
}

function clock(): { readonly day: number; readonly minuteOfDay: number } {
  const now = useGameStore.getState().clock;
  return { day: now.day, minuteOfDay: now.minuteOfDay };
}

/** The sim hour the story is offered against. */
export function storyHour(): number {
  return Math.floor(clock().minuteOfDay / 60) % 24;
}

function linesOf(lines: readonly SceneLine[], opens: string | null): readonly Stage[] {
  const scene = nextScene();
  return lines.map((line) => ({ kind: 'line', scene, line, opens }));
}

function openingOf(mission: MissionDef): readonly Stage[] {
  const scene = nextScene();
  const card: Stage = { kind: 'card', scene, missionId: mission.id };
  const lines: Stage[] = mission.opening.map((line) => ({
    kind: 'line',
    scene,
    line,
    opens: mission.id,
  }));
  /* A mission written with no opening lines still has to be marked opened. */
  const context: Stage = {
    kind: 'line',
    scene,
    line: { speaker: 'you', line: mission.context },
    opens: mission.id,
  };
  return lines.length === 0 ? [card, context] : [card, ...lines];
}

/**
 * Pay every reward the story owes, through the Jar, and claim each one only
 * once the Jar says it took the coins. Returns what was really paid.
 *
 * Each reward is paid under its own key (`storyRewardKey`). If the claim was
 * lost after an earlier payment (a tab closed between the two saves), the
 * Jar recognises the key, pays nothing, and the debt is simply closed.
 */
function settleOwed(): Readonly<Record<string, number>> {
  const paid: Record<string, number> = {};
  for (const id of story().owed) {
    const mission = missionById(chapters(), id);
    if (mission === undefined) continue;
    const earned = useJar
      .getState()
      .earnOnce(
        storyRewardKey(id),
        mission.rewardMinor,
        storyLine('trailNote', { title: mission.title }),
        clock(),
      );
    if (!earned.ok) continue;
    const claimed = claimReward(story(), id);
    if (!claimed.ok) continue;
    commit(claimed.state);
    paid[id] = mission.rewardMinor;
  }
  return paid;
}

/** The stages that follow a decision or an objective, if the story asks one now. */
function decisionStages(state: StoryState): readonly Stage[] {
  const decision = pendingDecision(state, chapters());
  return decision === null
    ? []
    : [{ kind: 'decision', scene: nextScene(), decisionId: decision.id }];
}

export const useStoryRunner = create<StoryRunner>((set, get) => {
  /** Mark an opening seen and ask anything the mission asks straight away. */
  const opened = (): void => {
    const next = markOpened(story());
    commit(next);
    const asks = decisionStages(next);
    if (asks.length > 0) set({ queue: [...get().queue, ...asks] });
  };

  /** Run the end of a stage that is leaving the screen. */
  const leave = (stage: Stage, rest: readonly Stage[]): void => {
    if (stage.kind === 'line' && stage.opens !== null) {
      const last = !rest.some((one) => one.scene === stage.scene);
      if (last) opened();
    }
  };

  const hear = (event: StoryEvent): void => {
    const player = useProfile.getState().characterId;
    const step = reportStory(story(), chapters(), event, player);
    if (!step.moved) return;
    commit(step.state);

    const after: Stage[] = [];
    if (step.chosen !== null) after.push(...linesOf(step.chosen.reply, null));
    if (step.finishedMission !== null) {
      const mission = step.finishedMission;
      const paid = settleOwed();
      const chapter = chapters().find((one) => one.number === mission.chapter);
      after.push(...linesOf(mission.closing, null));
      if (mission.quiet !== true) {
        after.push({
          kind: 'done',
          scene: nextScene(),
          missionId: mission.id,
          paidMinor: paid[mission.id] ?? null,
          chapter: chapter !== undefined && chapterDone(story(), chapter) ? chapter.number : null,
        });
      }
      playSound('storyArrive');
    } else if (step.finishedObjective !== null) {
      playSound('storyNext');
      if (step.finishedObjective.kind === 'buy') {
        after.push(...linesOf(step.finishedObjective.said ?? [], null));
      }
      after.push(...decisionStages(step.state));
    }
    if (after.length > 0) set({ queue: [...get().queue, ...after] });
  };

  hearStory(hear);

  return {
    queue: [],
    refusal: null,

    begin: () => {
      const offered = nextMission(story(), chapters(), storyHour());
      if (offered === null) return;
      const started = startMission(story(), chapters(), offered.id, storyHour());
      if (!started.ok) return;
      commit(started.state);
      /* Silent: this is the player pressing begin, and controls make no
         sound. The story's own beats sound as they land. */
      set({ queue: [...get().queue, ...openingOf(started.mission)], refusal: null });
    },

    resume: () => {
      const active = story().active;
      if (active === null || get().queue.length > 0) return;
      if (!active.opened) {
        const mission = missionById(chapters(), active.id);
        if (mission !== undefined) set({ queue: openingOf(mission) });
        return;
      }
      const asks = decisionStages(story());
      if (asks.length > 0) set({ queue: asks, refusal: null });
    },

    advance: () => {
      const [stage, ...rest] = get().queue;
      if (stage === undefined) return;
      set({ queue: rest, refusal: null });
      leave(stage, rest);
    },

    skip: () => {
      const queue = get().queue;
      const [stage] = queue;
      if (stage === undefined) return;
      /*
       * A skip stops at a choice: a decision is the player's to make, so it
       * is never skipped past and never chosen for them. Everything before
       * it in the scene goes; the scene's effects run through the same rule
       * a tap would have run them by (`opened` for an opening's last line).
       */
      if (stage.kind === 'decision') return;
      const scene = stage.scene;
      const ask = queue.findIndex((one) => one.scene === scene && one.kind === 'decision');
      const dropped = queue.filter((one, at) => one.scene === scene && (ask === -1 || at < ask));
      const rest = queue.filter((one) => !dropped.includes(one));
      set({ queue: rest, refusal: null });
      const opens = dropped.find((one) => one.kind === 'line' && one.opens !== null);
      if (opens !== undefined && !rest.some((one) => one.scene === scene && one.kind === 'line')) {
        opened();
      }
    },

    choose: (decisionId, optionId) => {
      if (!canChoose(story(), chapters(), decisionId, optionId)) return;
      const cost = optionCost(chapters(), decisionId, optionId);
      if (cost > 0) {
        const trail =
          decisionOption(chapters(), decisionId, optionId)?.trail ??
          storyLine('trailNote', {
            title: missionById(chapters(), story().active?.id ?? '')?.title ?? '',
          });
        const spent = useJar.getState().spend(cost, trail, clock());
        if (!spent.ok) {
          set({ refusal: storyLine('cannotAfford') });
          return;
        }
        playSound('till');
      }
      /* The decision stage leaves first, so the reply plays after it. */
      set({ queue: get().queue.filter((one) => one.kind !== 'decision'), refusal: null });
      hear({ type: 'chose', decision: decisionId, option: optionId });
    },

    abandon: () => {
      const left = abandonMission(story(), chapters());
      if (!left.ok) return false;
      commit(left.state);
      set({ queue: [], refusal: null });
      return true;
    },

    payOwed: () => {
      settleOwed();
    },
  };
});

/** What a priced option costs, written for its button. Empty when free. */
export function priceLabel(decisionId: string, optionId: string): string {
  const cost = optionCost(chapters(), decisionId, optionId);
  return cost > 0 ? formatCoinsFull(cost) : '';
}
