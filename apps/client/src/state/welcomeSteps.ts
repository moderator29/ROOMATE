/**
 * The founder's welcome journey, as data.
 *
 * Eleven steps, in order, from "what is this" to "you are on your own". Five
 * of them happen inside the flat, where a step is taught by doing it rather
 * than by reading about it, so the shell shows one card at a time and never a
 * wall of instructions.
 *
 * Pure data and pure functions only: the store imports this, so this imports
 * nothing of ours but copy ids.
 */

import type { CopyId } from '@roomate/content';

export const WELCOME_STEP_IDS = [
  'hello',
  'account',
  'character',
  'world',
  'household',
  'move',
  'interact',
  'needs',
  'quest',
  'interface',
  'freeplay',
] as const;

export type WelcomeStepId = (typeof WELCOME_STEP_IDS)[number];

/** `shell` steps are cards before the flat loads; `flat` steps are coach marks. */
export type WelcomePhase = 'shell' | 'flat';

export interface WelcomeStep {
  readonly id: WelcomeStepId;
  readonly phase: WelcomePhase;
  readonly title: CopyId;
  readonly line: CopyId;
  /** The button that clears the step, or null when doing the thing clears it. */
  readonly action: CopyId | null;
}

export const WELCOME_STEPS: readonly WelcomeStep[] = [
  {
    id: 'hello',
    phase: 'shell',
    title: 'welcome.hello.title',
    line: 'welcome.hello.line',
    action: 'welcome.hello.action',
  },
  {
    id: 'account',
    phase: 'shell',
    title: 'welcome.account.title',
    line: 'welcome.account.line',
    action: 'welcome.account.action',
  },
  {
    id: 'character',
    phase: 'shell',
    title: 'welcome.character.title',
    line: 'welcome.character.line',
    action: 'welcome.character.action',
  },
  {
    id: 'world',
    phase: 'shell',
    title: 'welcome.world.title',
    line: 'welcome.world.line',
    action: 'welcome.world.action',
  },
  {
    id: 'household',
    phase: 'shell',
    title: 'welcome.household.title',
    line: 'welcome.household.line',
    action: 'welcome.household.action',
  },
  {
    id: 'move',
    phase: 'flat',
    title: 'welcome.move.title',
    line: 'welcome.move.line',
    action: null,
  },
  {
    id: 'interact',
    phase: 'flat',
    title: 'welcome.interact.title',
    line: 'welcome.interact.line',
    action: null,
  },
  {
    id: 'needs',
    phase: 'flat',
    title: 'welcome.needs.title',
    line: 'welcome.needs.line',
    action: 'welcome.got',
  },
  {
    id: 'quest',
    phase: 'flat',
    title: 'welcome.quest.title',
    line: 'welcome.quest.line',
    action: 'welcome.got',
  },
  {
    id: 'interface',
    phase: 'flat',
    title: 'welcome.interface.title',
    line: 'welcome.interface.line',
    action: 'welcome.got',
  },
  {
    id: 'freeplay',
    phase: 'flat',
    title: 'welcome.freeplay.title',
    line: 'welcome.freeplay.line',
    action: 'welcome.freeplay.action',
  },
];

/** The first step in the flat the player has not cleared, or null. */
export function nextFlatStep(done: readonly WelcomeStepId[]): WelcomeStep | null {
  return WELCOME_STEPS.find((step) => step.phase === 'flat' && !done.includes(step.id)) ?? null;
}

/** The first step the player has not cleared, or null when they are through. */
export function nextWelcomeStep(done: readonly WelcomeStepId[]): WelcomeStep | null {
  return WELCOME_STEPS.find((step) => !done.includes(step.id)) ?? null;
}

/** The steps taught in the flat, in order. */
export const FLAT_STEPS: readonly WelcomeStep[] = WELCOME_STEPS.filter(
  (step) => step.phase === 'flat',
);

export const FLAT_STEP_COUNT = FLAT_STEPS.length;

/**
 * Where a step sits among the ones taught in the flat.
 *
 * The flat counts its own steps rather than the whole journey's: Play goes
 * straight into the flat, so a player may never have seen the cards before
 * it, and "step six of eleven" would be counting five things that never
 * happened to them.
 */
export function flatStepNumber(id: WelcomeStepId): number {
  return FLAT_STEPS.findIndex((step) => step.id === id) + 1;
}

/** Where a step sits in the journey, counting from one, for the progress dots. */
export function welcomeStepNumber(id: WelcomeStepId): number {
  return WELCOME_STEPS.findIndex((step) => step.id === id) + 1;
}

export const WELCOME_STEP_COUNT = WELCOME_STEPS.length;
