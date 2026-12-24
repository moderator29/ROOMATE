import { THRESHOLD_PICTURE, thresholdPicture, type ThresholdId } from '@roomate/content';

/**
 * Asks for the pictures of these doors, in the shape this screen uses, before
 * they are needed. `picked` is the one he is going to: it goes before the
 * files of the place itself.
 */
export function fetchDoorPictures(doors: readonly ThresholdId[], picked = false): void {
  const upright = window.matchMedia(
    `(max-aspect-ratio: ${String(THRESHOLD_PICTURE.tallBelow * 100)}/100)`,
  ).matches;
  for (const id of new Set(doors)) {
    const picture = new Image();
    picture.fetchPriority = picked ? 'high' : 'low';
    picture.src = thresholdPicture(id, upright ? 'tall' : 'wide');
  }
}
