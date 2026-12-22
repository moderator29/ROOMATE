import { SECOND_CITY, SEED_DISTRICT, interiorAt } from '@roomate/content';

/** The scenes of the game a place can be drawn by (`FlatGame.tsx`). */
export type SceneKind = 'street' | 'coast' | 'indoors';

/**
 * Which scene draws this place, or null if none does. A place with no scene
 * would come out as the flat, so nothing may send him to one
 * (`everyArrival.test.ts`).
 */
export function sceneFor(place: string): SceneKind | null {
  if (place === SEED_DISTRICT) return 'street';
  if (place === SECOND_CITY) return 'coast';
  return interiorAt(place) === null ? null : 'indoors';
}
