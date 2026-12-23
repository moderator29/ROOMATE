/**
 * Plays a bit on screen from its stage directions
 * (`docs/design/COMEDY-BEATS.md`). World stages the bodies, the props and
 * the marks over heads from the same list; this plays the parts that are
 * the screen's: a line as a bubble, the catch cam, the sting, the five-way
 * choice and the consequence chips. It never reorders a beat.
 *
 * Stages arrive one part at a time, from the room or the solo flat's desk,
 * through `state/comedy.ts` (`feed.ts` hands each new one to
 * `receiveStage`), and play in the order they came. The setup ends
 * on the `choice` beat, which holds the scene: the sheet opens if the
 * choice is the player's, and the outcome plays when it arrives (the
 * engine answers in character for whoever lets the clock run out).
 *
 * A finished bit is kept as its stages, so Clip it can play it again with
 * no sim and no server.
 */

import {
  MOTTO_TIMING,
  bitById,
  t,
  type ChoiceKind,
  type SpeechTone,
  type StageDirection,
  type Tone,
} from '@roomate/content';
import type { ComedyStage } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useComedy as useComedyFeed } from '../state/comedy.ts';
import { breakTheCalm, clearStamp, markClipSting } from '../motto/stamp.ts';
import { actorName, isSelf } from './names.ts';
import { playSting } from './stings.ts';
import { useComedyView, type Asker } from './useComedyView.ts';

/** How long the catch cam holds a face when the beat gives no length. */
export const CATCH_MS = 1100;

/** How long Clip it is offered after a bit. */
export const CLIP_OFFER_MS = 9000;

/** A line holds at least long enough to be read: a base plus per letter. */
const READ_BASE_MS = 1400;
const READ_PER_CHAR_MS = 45;
const READ_MAX_MS = 4800;

/** In a replay the choice is already made: a breath, then the answer plays. */
const REPLAY_CHOICE_MS = 500;

/** What a clip needs to play the bit again. */
export interface Replay {
  readonly runId: string;
  readonly bitId: string;
  readonly stages: readonly ComedyStage[];
}

/** Dev harness only: answers a bit the harness cast itself. True if it took it. */
type HarnessAnswer = (runId: string, choice: ChoiceKind) => boolean;

let harness: HarnessAnswer | null = null;

export function setHarnessAnswer(next: HarnessAnswer | null): void {
  harness = next;
}

const TONE: Readonly<Record<Tone, SpeechTone>> = {
  calm: 'say',
  loud: 'shout',
  whisper: 'whisper',
  sing: 'say',
};

export function readMs(line: string, beatMs: number): number {
  return Math.max(beatMs, Math.min(READ_MAX_MS, READ_BASE_MS + line.length * READ_PER_CHAR_MS));
}

/*
 * Dev harness only: `&pace=` stretches what the player reads (a line's
 * reading time, a chip, the Clip it offer) the way it stretches the beats,
 * so a review shot on a slow machine lands inside the moment it shows.
 */
let holdScale = 1;

export function setHoldScale(scale: number): void {
  holdScale = scale;
}

/** How long something the player reads stays, at the harness's pace. */
export function held(ms: number): number {
  return ms * holdScale;
}

function lineHold(line: string, beatMs: number): number {
  return Math.max(beatMs, held(readMs(line, 0)));
}

/* ---------- Timers, so a bit can be stopped cleanly ---------- */

const timers = new Set<number>();

function after(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      resolve();
    }, ms);
    timers.add(id);
  });
}

function later(ms: number, run: () => void): void {
  const id = window.setTimeout(() => {
    timers.delete(id);
    run();
  }, ms);
  timers.add(id);
}

/* ---------- Playing one part ---------- */

interface Mode {
  /** A clip being made: nothing is kept, nothing is asked. */
  readonly replay: boolean;
  /** Bumped by `stopComedy`, so a part in flight stops placing beats. */
  readonly generation: number;
}

let generation = 0;

/** The last of the others to speak before it is his turn. */
function askerOf(stage: ComedyStage): Asker | null {
  for (const said of [...stage.directions].reverse()) {
    if (said.beat === 'say' && !isSelf(said.who)) {
      return { who: said.who, line: said.line, tone: TONE[said.tone] };
    }
  }
  return null;
}

function direct(direction: StageDirection, stage: ComedyStage, mode: Mode): void {
  if (mode.generation !== generation) return;
  const comedy = useComedyView.getState();
  switch (direction.beat) {
    case 'say': {
      const hold = lineHold(direction.line, direction.ms);
      const id = comedy.say(direction.who, direction.line, TONE[direction.tone], hold);
      later(hold, () => {
        useComedyView.getState().unsay(id);
      });
      return;
    }
    case 'catchCam': {
      const hold = held(direction.ms > 0 ? direction.ms : CATCH_MS);
      comedy.set({ catchCam: direction.on });
      later(hold, () => {
        if (useComedyView.getState().catchCam === direction.on)
          useComedyView.getState().set({ catchCam: null });
      });
      return;
    }
    case 'sting':
      playSting(direction.sting);
      /* The sting is the calm breaking: now and then it earns the stamp.
         Not in a replay, where the clip is the point. */
      if (!mode.replay) breakTheCalm(held(MOTTO_TIMING.stampHoldMs));
      else markClipSting();
      return;
    case 'choice':
      if (!mode.replay && stage.choice !== undefined && isSelf(direction.chooserId)) {
        comedy.set({
          choice: {
            runId: stage.runId,
            title: bitById(stage.bitId)?.title ?? '',
            options: stage.choice.options,
            asker: askerOf(stage),
          },
        });
      }
      return;
    case 'chip':
      if (mode.replay) return;
      comedy.addChip(direction.who, direction.chip);
      if (direction.chip.kind === 'nickname') {
        comedy.earn({
          who: direction.who,
          name: direction.chip.name,
          day: useGameStore.getState().clock.day,
        });
      }
      return;
    default:
      /* Bodies, props and faces are World's, staged from the same list. */
      return;
  }
}

/** Plays one part to its last beat. Resolves when the part has had its time. */
async function playPart(stage: ComedyStage, mode: Mode): Promise<void> {
  let end = 0;
  for (const direction of stage.directions) {
    const hold = direction.beat === 'say' ? lineHold(direction.line, direction.ms) : direction.ms;
    end = Math.max(end, direction.atMs + hold);
    if (direction.beat === 'choice' && mode.replay) end += REPLAY_CHOICE_MS;
    later(direction.atMs, () => {
      direct(direction, stage, mode);
    });
  }
  await after(end);
}

/* ---------- The live queue ---------- */

const queue: ComedyStage[] = [];
const played = new Map<string, ComedyStage[]>();
let pumping = false;

/** A part of a bit, from the server or the solo game. */
export function receiveStage(stage: ComedyStage): void {
  queue.push(stage);
  void pump();
}

async function pump(): Promise<void> {
  if (pumping) return;
  pumping = true;
  try {
    for (let stage = queue.shift(); stage !== undefined; stage = queue.shift()) {
      const mode: Mode = { replay: false, generation };
      const comedy = useComedyView.getState();
      /* The answer is in, by the player or by the clock: the sheet goes. */
      if (stage.part !== 'setup' && comedy.choice?.runId === stage.runId) {
        comedy.set({ choice: null });
      }
      comedy.set({ playing: stage.runId, clipOffer: false });
      const parts = played.get(stage.runId) ?? [];
      played.set(stage.runId, [...parts, stage]);
      await playPart(stage, mode);
      if (mode.generation !== generation) return;
      if (stage.part === 'outcome') finish(stage);
      if (stage.part !== 'setup') useComedyView.getState().set({ playing: null });
    }
  } finally {
    pumping = false;
  }
}

/** The answer, from the sheet. The sheet leaves at once; the scene plays on. */
export function answer(choice: ChoiceKind): void {
  const offer = useComedyView.getState().choice;
  if (offer === null) return;
  useComedyView.getState().set({ choice: null });
  if (harness?.(offer.runId, choice) === true) return;
  /* The room's intent while connected, the solo flat's desk alone. */
  useComedyFeed.getState().answer(offer.runId, choice);
}

/** What a finished bit leaves on the screens: the clip, the episode, a post. */
function finish(outcome: ComedyStage): void {
  const comedy = useComedyView.getState();
  const stages = played.get(outcome.runId) ?? [outcome];
  played.delete(outcome.runId);
  const title = bitById(outcome.bitId)?.title ?? '';
  const { clock } = useGameStore.getState();
  const chips = outcome.directions.filter((d) => d.beat === 'chip');

  comedy.set({ last: { replay: { runId: outcome.runId, bitId: outcome.bitId, stages }, title } });
  offerClip();
  if (title !== '') comedy.episode(clock.day, { title, weight: chips.length + 1 });
  postAbout(outcome, clock.day, clock.minuteOfDay);
}

let offerTimer = 0;

function offerClip(): void {
  window.clearTimeout(offerTimer);
  useComedyView.getState().set({ clipOffer: true });
  offerTimer = window.setTimeout(() => {
    useComedyView.getState().set({ clipOffer: false });
  }, held(CLIP_OFFER_MS));
}

/**
 * The flat chat tells it again: the last word on it from a flatmate who was
 * there, and the nickname if one was earned. Players' own lines are theirs
 * to send, so only a flatmate posts.
 */
function postAbout(outcome: ComedyStage, day: number, minute: number): void {
  const mates = useGameStore.getState().roommates;
  const isMate = (id: string): boolean => mates.some((mate) => mate.id === id);
  let last: { who: string; line: string } | null = null;
  for (const direction of outcome.directions) {
    if (direction.beat === 'say' && isMate(direction.who) && !isSelf(direction.who)) {
      last = { who: direction.who, line: direction.line };
    }
  }
  if (last === null) return;
  const comedy = useComedyView.getState();
  comedy.post({ from: last.who, text: last.line, day, minute });
  for (const direction of outcome.directions) {
    if (direction.beat !== 'chip' || direction.chip.kind !== 'nickname') continue;
    const named = actorName(direction.who);
    if (named === '') continue;
    comedy.post({
      from: last.who,
      text: t('comedy.chat.nickname', { name: named, nickname: direction.chip.name }),
      day,
      minute,
    });
  }
}

/* ---------- Clip it ---------- */

/** Plays the last bit again, every part in order, for the recorder. */
export async function replayLast(): Promise<void> {
  const last = useComedyView.getState().last;
  if (last === null) return;
  const mode: Mode = { replay: true, generation };
  useComedyView.getState().set({ replaying: true, clipOffer: false });
  try {
    for (const stage of last.replay.stages) {
      await playPart(stage, mode);
      if (mode.generation !== generation) return;
    }
  } finally {
    useComedyView.getState().set({ replaying: false });
  }
}

/** Stops whatever is on stage and clears the screen of it. */
export function stopComedy(): void {
  generation += 1;
  holdScale = 1;
  for (const id of timers) window.clearTimeout(id);
  timers.clear();
  window.clearTimeout(offerTimer);
  queue.length = 0;
  played.clear();
  pumping = false;
  clearStamp();
  useComedyView.getState().set({
    bubbles: [],
    catchCam: null,
    choice: null,
    chips: [],
    playing: null,
    replaying: false,
    clipOffer: false,
  });
}
