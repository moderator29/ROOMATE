/**
 * A scene the flat stages with bodies, while it plays: the 3am kitchen thief,
 * and the breakfast a new raccoon's first day opens on. Staged with the real
 * cast (`ShowcaseStage`), frozen on the question for the player's answer,
 * then its ending, then control back.
 *
 * The local game opens it when the desk starts the night bit
 * (`startShowcase`), and while it is open the flat's own clock holds: a
 * cutscene is not time the needs drain in. The desk still decides
 * everything: the answer goes to it as an intent, and what it landed
 * (`landed`, the ripple, the chips) comes back here to be shown.
 *
 * Phases: `intro` (the sneak, up to the catch), `choosing` (frozen, the
 * sheet open), `ending` (the answer's own ending), `handback` (the screen
 * dips and the player is put where the thief ended).
 */

import { create } from 'zustand';
import type {
  BreakfastCast,
  CulpritChoice,
  Kitchen3amCast,
  PlanPoint,
  RippleChip,
} from '@roomate/content';

export type ShowcasePhase = 'intro' | 'choosing' | 'ending' | 'handback';

/** Which scene, and who is in it. */
export type ShowcasePlay =
  | { readonly kind: 'kitchen-3am'; readonly cast: Kitchen3amCast }
  | { readonly kind: 'breakfast'; readonly cast: BreakfastCast }
  /** Home with the shopping: one line, and nothing asked. */
  | { readonly kind: 'breakfast-home'; readonly cast: BreakfastCast };

/** What was answered. `null` is somebody who let the question go by. */
export interface ShowcaseEnding {
  readonly choice: CulpritChoice | null;
  readonly landed: boolean;
}

export interface ShowcaseRun {
  readonly runId: string;
  readonly title: string;
  readonly play: ShowcasePlay;
  /** Come back to in the middle: it opens on the question, not from the top. */
  readonly atQuestion?: boolean;
  readonly options: readonly { readonly kind: CulpritChoice; readonly label: string }[];
}

interface ShowcaseState {
  readonly run: ShowcaseRun | null;
  readonly phase: ShowcasePhase;
  readonly ending: ShowcaseEnding | null;
  /** The ripple's chips, shown once the ending has played. */
  readonly chips: readonly { readonly who: string; readonly chip: RippleChip }[];
  /** Where the player stands once control is back; bumped each handback. */
  readonly resume: { readonly at: PlanPoint; readonly count: number } | null;
  readonly open: (run: ShowcaseRun) => void;
  readonly setPhase: (phase: ShowcasePhase) => void;
  readonly land: (
    runId: string,
    ending: ShowcaseEnding,
    chips: readonly { readonly who: string; readonly chip: RippleChip }[],
  ) => void;
  readonly close: (at: PlanPoint) => void;
}

export const useShowcase = create<ShowcaseState>((set, get) => ({
  run: null,
  phase: 'intro',
  ending: null,
  chips: [],
  resume: null,
  open: (run) => set({ run, phase: 'intro', ending: null, chips: [] }),
  setPhase: (phase) => set({ phase }),
  land: (runId, ending, chips) => {
    if (get().run?.runId !== runId) return;
    set({ ending, chips, phase: 'ending' });
  },
  close: (at) =>
    set({
      run: null,
      phase: 'intro',
      ending: null,
      chips: [],
      resume: { at, count: (get().resume?.count ?? 0) + 1 },
    }),
}));

/** Whether a bit's parts belong to the showcase, so the plain comedy feed leaves them alone. */
export function staged(runId: string): boolean {
  return useShowcase.getState().run?.runId === runId;
}
