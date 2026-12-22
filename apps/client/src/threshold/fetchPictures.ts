import {
  THRESHOLD_PICTURE,
  thresholdOf,
  thresholdPicture,
  visitorOn,
  visitorPicture,
  type ThresholdId,
} from '@roomate/content';

const DAY_MS = 86_400_000;

/** What is on the floor at a door today, by the player's own calendar. */
export function visitorToday(id: ThresholdId): string | null {
  const now = new Date();
  return visitorOn(id, Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY_MS));
}

/** Asks for the pictures of these places' doors, in the shape this screen uses, before they are needed. */
export function fetchDoorPictures(places: readonly string[]): void {
  const upright = window.matchMedia(
    `(max-aspect-ratio: ${String(THRESHOLD_PICTURE.tallBelow * 100)}/100)`,
  ).matches;
  for (const id of new Set(places.map(thresholdOf))) {
    new Image().src = thresholdPicture(id, upright ? 'tall' : 'wide');
    const visitor = visitorToday(id);
    if (visitor !== null) new Image().src = visitorPicture(id, visitor);
  }
}
