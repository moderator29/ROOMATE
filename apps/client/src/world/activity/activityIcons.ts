/**
 * One icon per activity, so a desk prompt and a card row say what is sold
 * before a word is read. Keyed by every `ActivityId`, so a new activity in
 * `packages/content` does not compile until it has its own glyph.
 */

import type { ActivityId } from '@roomate/content';
import {
  Basketball,
  BeachBall,
  BicepsFlexed,
  Bowling,
  Clapperboard,
  Dumbbell,
  Footprints,
  Gamepad2,
  Goal,
  PartyPopper,
  PersonSwimming,
  Plane,
  Sandwich,
  TennisBall,
  WavesHorizontal,
  WavesLadder,
  Wind,
  type IconComponent,
} from '../../ui/icons/index.ts';

export const ACTIVITY_ICONS: Readonly<Record<ActivityId, IconComponent>> = {
  'gym-workout': Dumbbell,
  'lane-swim': PersonSwimming,
  basketball: Basketball,
  football: Goal,
  tennis: TennisBall,
  'jog-loop': Footprints,
  picnic: Sandwich,
  'parachute-tandem': Plane,
  'parachute-solo': Wind,
  bowling: Bowling,
  arcade: Gamepad2,
  cinema: Clapperboard,
  'beach-day': BeachBall,
  paddleboard: WavesHorizontal,
  'rooftop-event': PartyPopper,
  'sky-gym': BicepsFlexed,
  'sky-pool': WavesLadder,
};
