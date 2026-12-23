import { THRESHOLD_PICTURE, thresholdPicture, type ThresholdId } from '@roomate/content';

/** Asks for the pictures of these doors, in the shape this screen uses, before they are needed. */
export function fetchDoorPictures(doors: readonly ThresholdId[]): void {
  const upright = window.matchMedia(
    `(max-aspect-ratio: ${String(THRESHOLD_PICTURE.tallBelow * 100)}/100)`,
  ).matches;
  for (const id of new Set(doors)) {
    new Image().src = thresholdPicture(id, upright ? 'tall' : 'wide');
  }
}
