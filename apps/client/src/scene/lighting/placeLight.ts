/**
 * A raccoon wears the light of the place he stands in, as everything and
 * everybody else there does: `scene.environment`, which follows the hour.
 *
 * Until 22 December he wore a painted picture of the flat's cream and green
 * walls wherever he was, at one strength all day. On the street at 23:00 it
 * made him glow chalky beside a dark crowd, and in the mall it made him the
 * dullest body in the picture. The picture is now only what he wears where a
 * place has no sky of its own, or until it has arrived. Three ignores
 * `scene.environmentIntensity` in a place with no sky, so there it says how
 * much more of the picture than a room's he wears (`TitleScene.tsx`).
 *
 * By lamplight a sky has nothing to give him, and a face with every lamp
 * above and behind it is black. So a lamplit home says how much its own walls
 * throw on whoever stands in it (`setWallLight`), and he wears the painted
 * room at that.
 */

import { Mesh, MeshStandardMaterial, type Object3D, type Scene, type Texture } from 'three';
import { ROOM_ENV_INTENSITY } from './roomEnvironment.ts';

type Place = Pick<Scene, 'environment' | 'environmentIntensity'> & Partial<Pick<Scene, 'userData'>>;

const WALL_LIGHT = 'wallLight';

/** How strongly a place's walls light the people in it; null where its sky does. */
export function setWallLight(place: Pick<Scene, 'userData'>, strength: number | null): void {
  if (strength === null) delete place.userData[WALL_LIGHT];
  else place.userData[WALL_LIGHT] = strength;
}

function wallLightOf(place: Place): number | null {
  const said: unknown = place.userData?.[WALL_LIGHT];
  return typeof said === 'number' ? said : null;
}

/** A change in the walls' light smaller than this is not worth a walk through him. */
const SEEN = 0.01;

export interface PlaceLight {
  /** Once a frame. `body` holds his own materials, his far levels' among them. */
  wear(body: Object3D, place: Place): void;
}

export function createPlaceLight(room: Texture): PlaceLight {
  let wearing: 'place' | 'room' | null = null;
  let was = Infinity;
  let worn = 0;
  return {
    wear(body, place) {
      const strength = place.environmentIntensity;
      /* Indoors a late sky eases up from nothing (`HdriEnvironment.tsx`): he waits until it has. */
      const risen = strength <= was;
      was = strength;
      const walls = wallLightOf(place);
      const next =
        place.environment === null || walls !== null
          ? 'room'
          : risen || wearing === 'place'
            ? 'place'
            : 'room';
      const share = place.environment === null && walls === null ? strength : 1;
      const wanted = walls ?? ROOM_ENV_INTENSITY * share;
      if (next === wearing && (walls === null || Math.abs(wanted - worn) < SEEN)) return;
      wearing = next;
      worn = wanted;
      body.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const material: unknown = child.material;
        if (!(material instanceof MeshStandardMaterial)) return;
        /* With none of his own, three gives a material the scene's, at the scene's strength. */
        material.envMap = next === 'place' ? null : room;
        material.envMapIntensity = wanted;
      });
    },
  };
}
