/**
 * Every player-facing string in ROOMATE, in one place.
 *
 * Nothing in `apps/` should ever type a sentence. Import `COPY` (or the group
 * you need) and read the `text`; the `id` beside it is what a localisation
 * layer will key off later.
 *
 *     import { COPY, fillCopy } from '@roomate/content';
 *     button.textContent = COPY.screens.home.actions.play.text;
 *     label.textContent = fillCopy(COPY.quests.payTheRent.condition, { amount: '1,000', day: '14' });
 *
 * House style lives in `docs/COPY.md`. Read it before adding a line.
 */

export { BRAND_COPY } from './brand.js';
export { SCREEN_COPY, type ScreenKey } from './screens.js';
export { EMPTY_STATE_COPY, type EmptyStateKey } from './empty-states.js';
export { ERROR_COPY, type ErrorKey } from './errors.js';
export { LOADING_COPY, LOADING_LINES } from './loading.js';
export {
  INTERACTION_COPY,
  INTERACTION_SHARED_COPY,
  type InteractionCopy,
  type InteractionCopyKey,
} from './interactions.js';
export { NEED_COPY, NEED_PANEL_COPY, type NeedCopy, type NeedCopyKey } from './needs.js';
export { SPEECH_COPY, type SpeechCopyTrigger } from './speech.js';
export { EVENT_COPY, type EventChoiceCopy, type EventCopy, type EventCopyKey } from './events.js';
export { QUEST_COPY, QUEST_PANEL_COPY, type QuestCopy, type QuestCopyKey } from './quests.js';
export { ONBOARDING_COPY, ONBOARDING_TIPS } from './onboarding.js';
export {
  DAY_END_COPY,
  DAY_END_PANEL_COPY,
  type DayVerdict,
  type DayVerdictCopy,
} from './day-end.js';
export type {
  CopyGroup,
  CopyLine,
  CopyList,
  EmptyStateCopy,
  ErrorCopy,
  ScreenCopy,
} from './types.js';

import { BRAND_COPY } from './brand.js';
import { DAY_END_COPY, DAY_END_PANEL_COPY } from './day-end.js';
import { EMPTY_STATE_COPY } from './empty-states.js';
import { ERROR_COPY } from './errors.js';
import { EVENT_COPY } from './events.js';
import { INTERACTION_COPY, INTERACTION_SHARED_COPY } from './interactions.js';
import { LOADING_COPY, LOADING_LINES } from './loading.js';
import { NEED_COPY, NEED_PANEL_COPY } from './needs.js';
import { ONBOARDING_COPY, ONBOARDING_TIPS } from './onboarding.js';
import { QUEST_COPY, QUEST_PANEL_COPY } from './quests.js';
import { SCREEN_COPY } from './screens.js';
import { SPEECH_COPY } from './speech.js';
import { type CopyLine } from './types.js';

/** The whole script of the game, grouped by area. */
export const COPY = {
  brand: BRAND_COPY,
  screens: SCREEN_COPY,
  empty: EMPTY_STATE_COPY,
  errors: ERROR_COPY,
  loading: LOADING_COPY,
  loadingLines: LOADING_LINES,
  interactions: INTERACTION_COPY,
  interactionsShared: INTERACTION_SHARED_COPY,
  needs: NEED_COPY,
  needsPanel: NEED_PANEL_COPY,
  speech: SPEECH_COPY,
  events: EVENT_COPY,
  quests: QUEST_COPY,
  questPanel: QUEST_PANEL_COPY,
  onboarding: ONBOARDING_COPY,
  onboardingTips: ONBOARDING_TIPS,
  dayEnd: DAY_END_COPY,
  dayEndPanel: DAY_END_PANEL_COPY,
} as const;

/**
 * Replace `{token}` placeholders in a line. Unknown tokens are left alone so
 * a missing value shows up in review rather than silently printing "undefined".
 */
export function fillCopy(
  line: CopyLine,
  values: Readonly<Record<string, string | number>>,
): string {
  return line.text.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = values[key];
    return value === undefined ? whole : String(value);
  });
}
