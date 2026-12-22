import type { InteractionTargetKind } from '@roomate/content';

/** Every kind of thing with a picture of its own (`pnpm object-pictures`). */
export const PICTURED: readonly InteractionTargetKind[] = [
  'ac-split',
  'air-con',
  'basin',
  'basket',
  'bed',
  'bin-bag',
  'books',
  'bottle',
  'bowl',
  'chair',
  'clock',
  'coffee-table',
  'cooker',
  'counter',
  'cupboard',
  'desk',
  'door',
  'drying-rack',
  'fridge',
  'glazing',
  'kettle',
  'lamp',
  'laptop',
  'mirror',
  'mug',
  'picture',
  'pinboard',
  'plant',
  'rail',
  'rug',
  'shelf',
  'shower',
  'sideboard',
  'sink',
  'slippers',
  'sofa',
  'standing-fan',
  'stool',
  'table',
  'toilet',
  'tv',
  'tv-stand',
  'wardrobe',
  'washer',
];

const HAS = new Set<InteractionTargetKind>(PICTURED);

/** The thing itself, or null for one with no picture: its verb's mark stands in. */
export function pictureOf(kind: InteractionTargetKind): string | null {
  /* A window is the same window with or without its curtain. */
  const shown = kind === 'window' ? 'glazing' : kind;
  return HAS.has(shown) ? `/assets/objects/${shown}.webp` : null;
}
