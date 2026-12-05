import { describe, expect, it } from 'vitest';
import { SHELL_COPY } from '@roomate/content';
import {
  nextWelcomeStep,
  welcomeStepNumber,
  WELCOME_STEPS,
  WELCOME_STEP_COUNT,
  WELCOME_STEP_IDS,
} from './welcomeSteps.ts';

describe('the welcome journey', () => {
  it('is eleven steps, in order, with no repeats', () => {
    expect(WELCOME_STEP_COUNT).toBe(11);
    expect(WELCOME_STEPS.map((step) => step.id)).toEqual([...WELCOME_STEP_IDS]);
    expect(new Set(WELCOME_STEP_IDS).size).toBe(WELCOME_STEP_COUNT);
  });

  it('teaches the controls in the flat, not before it', () => {
    const shell = WELCOME_STEPS.filter((step) => step.phase === 'shell').map((step) => step.id);
    expect(shell).toEqual(['hello', 'account', 'character', 'world', 'household']);
  });

  it('clears movement and interaction by doing them, not by a button', () => {
    const byDoing = WELCOME_STEPS.filter((step) => step.action === null).map((step) => step.id);
    expect(byDoing).toEqual(['move', 'interact']);
  });

  it('resumes on the first step the player has not cleared', () => {
    expect(nextWelcomeStep([])?.id).toBe('hello');
    expect(nextWelcomeStep(['hello', 'account'])?.id).toBe('character');
    // Out of order progress still resumes at the earliest gap.
    expect(nextWelcomeStep(['hello', 'character'])?.id).toBe('account');
    expect(nextWelcomeStep(WELCOME_STEP_IDS)).toBeNull();
  });

  it('numbers steps from one for the progress dots', () => {
    expect(welcomeStepNumber('hello')).toBe(1);
    expect(welcomeStepNumber('freeplay')).toBe(WELCOME_STEP_COUNT);
  });

  it('points every step at copy that exists', () => {
    for (const step of WELCOME_STEPS) {
      expect(SHELL_COPY[step.title]).toBeTruthy();
      expect(SHELL_COPY[step.line]).toBeTruthy();
      if (step.action !== null) expect(SHELL_COPY[step.action]).toBeTruthy();
    }
  });

  it('keeps in-game lines to twelve words or fewer', () => {
    for (const step of WELCOME_STEPS) {
      expect(SHELL_COPY[step.line].split(' ').length).toBeLessThanOrEqual(12);
    }
  });
});
