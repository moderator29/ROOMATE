/**
 * A film's lens stands wherever the picture is, and nobody is steering a
 * raccoon it could lose sight of: the walls that give way to the player's
 * camera (`camera/wallFade.ts`) and the tube cut through to him
 * (`lighting/Cutaway.tsx`) stay whole for it. Called each frame by the lens.
 */

import { wallFadeUniforms } from '../scene/camera/wallFade.ts';
import { cutaway } from '../scene/props/materials.ts';

export function roomWhole(): void {
  wallFadeUniforms.uFadeStrength.value = 0;
  cutaway.uCutRadius.value = 0;
}
