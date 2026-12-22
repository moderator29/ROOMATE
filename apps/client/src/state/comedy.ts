/**
 * The comedy the screen plays, from whichever flat is running it
 * (`docs/design/COMEDY-BEATS.md`).
 *
 * Online, the room sends each part of a bit (`comedyStage`) and takes the
 * answer back as an intent. Alone, the local game runs the same desk from
 * `packages/sim` (`game/soloComedy.ts`) and hands its parts here the same
 * way. The stage and the choice sheet read only this store, so they never
 * know which one it was.
 *
 * It holds no rules: what a bit does was decided before it arrived. It does
 * hold the solo flat's comedy between visits, because the local game is
 * rebuilt whenever a screen opens and a flat that forgot its last bit every
 * time somebody looked in the Larder would have no memory at all.
 */

import { create } from 'zustand';
import type { ChoiceKind } from '@roomate/content';
import type { ComedyStageMessage } from '@roomate/shared';
import { letGoOf } from '@roomate/sim';
import type { SoloComedy } from '../game/soloComedy.ts';

/** Parts kept for the stage and the replay: the latest few bits, oldest first. */
const STAGES_KEPT = 24;

export type ComedyAnswerer = (runId: string, choice: ChoiceKind) => void;

interface ComedyStore {
  readonly stages: readonly ComedyStageMessage[];
  /** The room's answerer while connected; it wins over the solo one. */
  readonly online: ComedyAnswerer | null;
  /** The local game's answerer while it is running. */
  readonly solo: ComedyAnswerer | null;
  /** The solo flat's desk and fittings, kept between visits. */
  readonly soloFlat: SoloComedy | null;
  /** The player left the flat, so a bit waiting on them is asked again when they are back. */
  readonly soloAway: boolean;
  readonly receive: (stage: ComedyStageMessage) => void;
  readonly setAnswerer: (from: 'online' | 'solo', answerer: ComedyAnswerer | null) => void;
  readonly keepSolo: (soloFlat: SoloComedy) => void;
  /** Start the solo flat's comedy over, for a new raccoon (`wipeSave`). */
  readonly forgetSolo: () => void;
  /** Closes the solo flat's bit unanswered: the player let the question go by. */
  readonly letGo: (runId: string) => void;
  /** The player's answer to the bit waiting on them. False with nobody to take it. */
  readonly answer: (runId: string, choice: ChoiceKind) => boolean;
}

export const useComedy = create<ComedyStore>((set, get) => ({
  stages: [],
  online: null,
  solo: null,
  soloFlat: null,
  soloAway: false,
  receive: (stage) => set({ stages: [...get().stages, stage].slice(-STAGES_KEPT) }),
  setAnswerer: (from, answerer) =>
    set(from === 'online' ? { online: answerer } : { solo: answerer }),
  keepSolo: (soloFlat) => set({ soloFlat }),
  forgetSolo: () => set({ soloFlat: null, soloAway: false, stages: [] }),
  letGo: (runId) => {
    const flat = get().soloFlat;
    if (flat === null) return;
    const now = flat.at === null ? 0 : flat.at.day * 1440 + flat.at.minuteOfDay;
    set({
      soloFlat: {
        ...flat,
        desk: letGoOf(flat.desk, runId, Math.floor(now)),
        breakfast: flat.breakfast === 'asked' ? 'errand' : flat.breakfast,
      },
    });
  },
  answer: (runId, choice) => {
    const answerer = get().online ?? get().solo;
    if (answerer === null) return false;
    answerer(runId, choice);
    return true;
  },
}));

/** The bit waiting on this player's answer, if any: its setup, not yet answered. */
export function waitingOn(
  stages: readonly ComedyStageMessage[],
  selfId: string,
): ComedyStageMessage | null {
  for (let i = stages.length - 1; i >= 0; i -= 1) {
    const stage = stages[i];
    if (stage === undefined) continue;
    if (stage.part === 'outcome') return null;
    if (stage.part === 'setup') return stage.choice?.chooserId === selfId ? stage : null;
  }
  return null;
}
