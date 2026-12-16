/**
 * The clock's one icon: the hour and the sky together.
 *
 * The weather is the sim's (`weatherOnDay`), rolled once a day from the
 * city's seed, so the HUD shows the same sky the street is drawn under and
 * the soundscape plays. On a bright day the icon is the hour's own; under
 * cloud or rain the cloud takes it, with the moon behind it after dark. In
 * a winter city the snow is always falling, so the snow cloud takes it.
 */

import {
  Cloud,
  CloudMoon,
  CloudMoonRain,
  CloudRain,
  CloudSnow,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  type IconComponent as LucideIcon,
} from '../ui/icons/index.ts';
import type { DayPhase, WeatherId } from '@roomate/content';

const BRIGHT: Readonly<Record<DayPhase, LucideIcon>> = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
};

export function skyIcon(phase: DayPhase, weather: WeatherId, snowing = false): LucideIcon {
  if (snowing) return CloudSnow;
  const dark = phase === 'night';
  switch (weather) {
    case 'bright':
      return BRIGHT[phase];
    case 'overcast':
      return dark ? CloudMoon : Cloud;
    case 'rain':
      return dark ? CloudMoonRain : CloudRain;
    case 'sleet':
      return CloudSnow;
  }
}
