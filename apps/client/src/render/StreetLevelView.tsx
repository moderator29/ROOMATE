/**
 * Dev only: a low camera behind the raccoon, looking down the street.
 *
 * `docs/QUALITY-BAR.md` judges the street from the reference's own vantage
 * — a low third-person camera behind the character — and the game's camera
 * modes are Lane 3's to build. Until they land, `?debug=1&view=street`
 * puts the camera there so the pipeline can be photographed beside the
 * reference frames. Behind the debug flag; a player never reaches it.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { Motion } from '../scene/CharacterRig.tsx';
import { debugEnabled } from '../perf/stats.ts';
import { VANTAGE_BEHIND } from '../world/city/vantages.ts';

/** Metres behind him, metres up, and how far ahead the camera looks. */
const BEHIND = VANTAGE_BEHIND;
const HEIGHT = 1.9;
const AHEAD = 10;
/*
 * Aimed a little above the horizon, as the founder's own frames are: from
 * a pavement the city is above you, and a camera aimed at the kerb crops
 * every tower at its second storey (CITY, 15 December).
 */
const LOOK_HEIGHT = 3.4;

/** Whether the page asked for the street-level view. */
export function streetLevelAsked(): boolean {
  if (typeof window === 'undefined' || !debugEnabled()) return false;
  return new URLSearchParams(window.location.search).get('view') === 'street';
}

/** `&face=<degrees>` holds the view on a bearing, for a repeatable frame. */
function heldBearing(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('face');
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? (value * Math.PI) / 180 : null;
}

/**
 * `&eye=x,y,z&look=x,y,z` holds the lens at a fixed spot, for a still of
 * one thing on the street (a banner, a line of washing, the pigeons).
 */
function heldLens(): { readonly eye: Vector3; readonly look: Vector3 } | null {
  if (typeof window === 'undefined') return null;
  const query = new URLSearchParams(window.location.search);
  const read = (name: string): Vector3 | null => {
    const parts = (query.get(name) ?? '').split(',').map(Number);
    if (parts.length !== 3 || !parts.every(Number.isFinite)) return null;
    return new Vector3(parts[0], parts[1], parts[2]);
  };
  const eye = read('eye');
  const look = read('look');
  return eye === null || look === null ? null : { eye, look };
}

export function StreetLevelView({
  motionRef,
}: {
  readonly motionRef: { readonly current: Motion };
}): null {
  const camera = useThree((state) => state.camera);
  const look = new Vector3();
  const held = heldBearing();
  const lens = heldLens();
  useFrame(() => {
    if (lens !== null) {
      camera.position.copy(lens.eye);
      camera.lookAt(lens.look);
      return;
    }
    const at = motionRef.current;
    const bearing = held ?? at.facing;
    const fx = Math.sin(bearing);
    const fz = Math.cos(bearing);
    camera.position.set(at.x - fx * BEHIND, HEIGHT, at.z - fz * BEHIND);
    look.set(at.x + fx * AHEAD, LOOK_HEIGHT, at.z + fz * AHEAD);
    camera.lookAt(look);
  });
  return null;
}
