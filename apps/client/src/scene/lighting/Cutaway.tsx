/**
 * Keeps the player in sight.
 *
 * The camera is fixed to the south-east, so sooner or later a wardrobe, the
 * fridge or a tall plant stands between it and the raccoon. On desktop the
 * two bedroom wardrobes hid the player altogether.
 *
 * Rather than fade whole props — which would mean one draw call per prop,
 * because the flat shares one material per colour — a tube from the camera
 * to the player is cut away cleanly in the shader. It costs nothing, it clears
 * walls as readily as furniture, and it reads as a deliberate cutaway.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { CUTAWAY } from '@roomate/content';
import { cutaway } from '../props/materials.ts';
import { wallFadeUniforms } from '../camera/wallFade.ts';

export interface CutawayProps {
  /** The point the camera watches: the player's raccoon. */
  readonly focus: readonly [number, number, number];
  /** A moving focus, read each frame. Wins over `focus`. */
  readonly focusRef?: { readonly current: readonly [number, number, number] } | undefined;
  /** Off while the camera looks at the whole flat rather than at anybody. */
  readonly enabled?: boolean;
}

const target = new Vector3();

export function Cutaway({ focus, focusRef, enabled = true }: CutawayProps): null {
  const camera = useThree((state) => state.camera);

  useFrame((_, delta) => {
    const at = focusRef?.current ?? focus;
    target.set(at[0], CUTAWAY.eye, at[2]);

    cutaway.uCutCamera.value.copy(camera.position);
    cutaway.uCutFocus.value.copy(target);

    /* Under the low indoor camera a piece in the way goes whole, so the tube cuts nothing. */
    cutaway.uCutCuts.value = wallFadeUniforms.uFadeStrength.value > 0.5 ? 0 : 1;

    // Ease the tube open and shut, so arriving in the flat does not pop.
    const wanted = enabled ? CUTAWAY.radius : 0;
    const step = Math.min(1, (delta * 1000) / CUTAWAY.easeMs);
    cutaway.uCutRadius.value += (wanted - cutaway.uCutRadius.value) * step;
  });

  return null;
}
