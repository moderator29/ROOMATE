/** The tour's card, from the flat that steps it (`game/tour.ts`) to the one place that draws it. */

import { create } from 'zustand';
import type { WelcomeStepId } from './welcomeSteps.ts';

export const useTourCard = create<{ readonly card: WelcomeStepId | null }>(() => ({ card: null }));
