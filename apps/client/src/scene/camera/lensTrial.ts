/**
 * TRIAL, never to be joined: how the lens comes round under a thumb, chosen by
 * the page's address. `?lens=live` as it is, `ninety` at 90 degrees a second,
 * `stay` not until he is about to leave the picture, `rest` as `stay`, but
 * gently round behind him once the thumb has rested, and sliding with him
 * before it turns, and `never` not at all, thumb or no thumb.
 */
const LENSES = ['live', 'ninety', 'stay', 'rest', 'never'] as const;
type Lens = (typeof LENSES)[number];

function asked(): Lens {
  if (typeof window === 'undefined') return 'live';
  const name = new URLSearchParams(window.location.search).get('lens');
  return LENSES.find((one) => one === name) ?? 'live';
}

export const lensTrial: { lens: Lens } = { lens: asked() };

/** Further than this from where it came to rest, as a share of its travel, a thumb has moved: a tremble has not. */
const MOVED = 0.35;
const RESTS_S = 1;
const GENTLY = 20;

const thumb = { held: false, atX: 0, atZ: 0, restsFor: 0 };

/** The stick, whenever it says something new. */
export function thumbAt(x: number, z: number): void {
  const held = x !== 0 || z !== 0;
  if (!held || !thumb.held || Math.hypot(x - thumb.atX, z - thumb.atZ) > MOVED) {
    thumb.atX = x;
    thumb.atZ = z;
    thumb.restsFor = 0;
  }
  thumb.held = held;
}

export const neverTurns = (): boolean => lensTrial.lens === 'never';

/** The fastest it may come round this frame, in degrees a second; endless with no thumb down. */
export function mostUnderThumb(seconds: number, steadyFor: number): number {
  if (neverTurns()) return 0;
  if (!thumb.held || lensTrial.lens === 'live') return Number.POSITIVE_INFINITY;
  thumb.restsFor += seconds;
  if (lensTrial.lens === 'ninety') return 90;
  if (lensTrial.lens === 'stay') return 0;
  return thumb.restsFor > RESTS_S && steadyFor > RESTS_S ? GENTLY : 0;
}

/** How far off the middle he is, in degrees, before it goes along with him. */
export function slidesFrom(late: number, aside: number): number {
  if (neverTurns()) return -aside;
  return thumb.held && lensTrial.lens === 'rest' ? late / 3 : late;
}
