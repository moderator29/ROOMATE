/**
 * How strongly the reflections a raccoon is tuned with (`CharacterRig.tsx`)
 * light his fur.
 *
 * Indoors he wears the flat's own walls (`roomEnvironment.ts`) at full
 * strength, which is what the rooms were approved with. Out of doors the
 * sun is already on him, and the same cream walls at that strength wash
 * his brown fur out to beige: Gull Point's arrival showed him so. A scene
 * that is out of doors wraps its raccoons in this provider with
 * `OUTDOOR_ENV_INTENSITY`.
 */

import { createContext } from 'react';
import { ROOM_ENV_INTENSITY } from './roomEnvironment.ts';

/** Out of doors, beside a sun: his fur reads brown, with its rings and mask. */
export const OUTDOOR_ENV_INTENSITY = 0.45;

/**
 * In a home lit by its own lamps and windows (`HomeShell`): the room's light
 * is real there, so its painted reflection only has to fill his shade.
 */
export const HOME_ENV_INTENSITY = 0.15;

export const CharacterEnvIntensity = createContext<number>(ROOM_ENV_INTENSITY);

/**
 * How sunburnt a raccoon is, 0 to 1: his own copies of his materials take
 * that share of `SUNBURN_TINT`'s red (`CharacterRig.tsx`). Nobody else's.
 */
export const CharacterSunburn = createContext<number>(0);
