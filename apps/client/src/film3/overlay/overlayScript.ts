/**
 * What the film lays over the picture, and when, in film seconds: the dips
 * between places, the two route maps, the inserts (the satnav, the X-ray
 * screen), and the gameplay moments with the HUD and a thumb on the
 * controls. The titles and the lines are the script's own
 * (`TAKE_OFF_TITLES`, `TAKE_OFF_LINES` in `@roomate/content`).
 */

/** A dip through a colour: the picture fades out and back in around `at`. */
export interface Dip {
  readonly at: number;
  /** Seconds each way. */
  readonly half: number;
  readonly colour: string;
}

export const DIPS: readonly Dip[] = [
  { at: 6, half: 0.4, colour: '#0f1012' },
  { at: 26, half: 0.35, colour: '#0f1012' },
  { at: 59.2, half: 0.4, colour: '#fbfaf7' },
  { at: 66.2, half: 0.35, colour: '#0f1012' },
  { at: 101.2, half: 0.35, colour: '#0f1012' },
  /* The match cut: the window's cloud whites the frame out and opens on the coast. */
  { at: 126.4, half: 0.7, colour: '#fbfaf7' },
  /* Off the train into the sun: the coast opens from above. */
  { at: 138.6, half: 0.35, colour: '#fbfaf7' },
  { at: 176.6, half: 0.45, colour: '#0f1012' },
  { at: 181.6, half: 0.35, colour: '#fbfaf7' },
  { at: 194.0, half: 0.6, colour: '#0f1012' },
];

/** A route drawn on a map card, from one place to the next. */
export interface RouteMap {
  readonly from: number;
  readonly to: number;
  readonly kind: 'road' | 'air';
  readonly start: string;
  readonly end: string;
  readonly detail: string;
}

export const ROUTE_MAPS: readonly RouteMap[] = [
  {
    from: 57.4,
    to: 59.2,
    kind: 'road',
    start: 'Number 14',
    end: 'Riverside International',
    detail: '24 min · the long way',
  },
  {
    from: 123.0,
    to: 126.4,
    kind: 'air',
    start: 'Riverside',
    end: 'Gull Point',
    detail: 'Flight 3B · 2 h 10',
  },
  {
    from: 173.4,
    to: 176.6,
    kind: 'air',
    start: 'Gull Point',
    end: 'Riverside',
    detail: 'Flight 3B home · 2 h 10',
  },
];

/** A full-frame cut to a screen in the scene. */
export interface Insert {
  readonly from: number;
  readonly to: number;
  readonly kind: 'satnav' | 'xray' | 'window';
}

export const INSERTS: readonly Insert[] = [
  { from: 51.6, to: 53.2, kind: 'satnav' },
  { from: 79.4, to: 81.0, kind: 'xray' },
  /* The take-off, seen through the cabin window: the frame round the picture. */
  { from: 116.2, to: 118.8, kind: 'window' },
];

/** A stretch of play shown with the game's HUD and the player's thumb. */
export interface PlayMoment {
  readonly from: number;
  readonly to: number;
  /** The action button's label and icon. */
  readonly action: string;
  readonly icon: 'luggage' | 'camera' | 'plane' | 'hand';
  /** When the thumb presses the action button. */
  readonly presses: readonly number[];
  /** When the left thumb pushes the stick, and which way (radians, 0 up). */
  readonly stick?: { readonly from: number; readonly to: number; readonly angle: number };
  /** The clock pill's text. */
  readonly clock: string;
  /** The place chip's text. */
  readonly place: string;
  /** A small counter by the action, when the moment has one. */
  readonly counter?: { readonly label: string; readonly from: number; readonly perPress: number };
  /** A viewfinder over the picture (the photographer). */
  readonly viewfinder?: boolean;
}

export const PLAY_MOMENTS: readonly PlayMoment[] = [
  {
    from: 72.2,
    to: 77.8,
    action: 'Check in bag',
    icon: 'luggage',
    presses: [73.4],
    stick: { from: 72.2, to: 73.1, angle: 0.2 },
    clock: '09:40',
    place: 'Check-in · Desk 4',
  },
  {
    from: 94.8,
    to: 97.0,
    action: 'Board',
    icon: 'plane',
    presses: [95.9],
    stick: { from: 94.85, to: 95.7, angle: -0.1 },
    clock: '10:55',
    place: 'Gate 2 · Boarding',
  },
  {
    from: 153.0,
    to: 158.6,
    action: 'Photo',
    icon: 'camera',
    presses: [153.8, 154.7, 155.5, 156.3, 157.1, 157.8],
    clock: '13:00',
    place: 'Gull Point · Beach',
    counter: { label: 'Photos', from: 411, perPress: 1 },
    viewfinder: true,
  },
];

/** How long a press lasts on screen, seconds. */
export const PRESS_SECONDS = 0.32;
