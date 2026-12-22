import {
  THRESHOLD_PICTURE,
  THRESHOLDS,
  thresholdPicture,
  type ThresholdId,
} from '@roomate/content';

/** Asks for every door's picture in the shape this screen uses, so none arrives after its door is needed. */
export function fetchDoorPictures(): void {
  const upright = window.matchMedia(
    `(max-aspect-ratio: ${String(THRESHOLD_PICTURE.tallBelow * 100)}/100)`,
  ).matches;
  for (const id of Object.keys(THRESHOLDS) as ThresholdId[])
    new Image().src = thresholdPicture(id, upright ? 'tall' : 'wide');
}
