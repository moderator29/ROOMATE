/**
 * One icon per activity, so a desk prompt and a card row say what is sold
 * before a word is read. Keyed by every `ActivityId`, so a new activity in
 * `packages/content` does not compile until it has its own glyph.
 */

import type { ActivityId } from '@roomate/content';
import {
  Basketball,
  Bowling,
  Dumbbell,
  Gamepad2,
  Goal,
  PartyPopper,
  PersonSwimming,
  Plane,
  TennisBall,
  WavesHorizontal,
  Wind,
  type IconComponent,
} from '../../ui/icons/index.ts';

export const ACTIVITY_ICONS: Readonly<Record<ActivityId, IconComponent>> = {
  'gym-workout': Dumbbell,
  'lane-swim': PersonSwimming,
  basketball: Basketball,
  football: Goal,
  tennis: TennisBall,
  'parachute-tandem': Plane,
  'parachute-solo': Wind,
  bowling: Bowling,
  arcade: Gamepad2,
  paddleboard: WavesHorizontal,
  'rooftop-event': PartyPopper,
};
