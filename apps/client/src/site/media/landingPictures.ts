/** The pictures the landing's own sections stand on, in one place. */

export interface TwoWays {
  readonly wide: string;
  /** Composed for a phone held upright, not a crop. */
  readonly tall: string;
}

const AT = '/media/landing';

export const HERO_PLATE: TwoWays = {
  wide: `${AT}/hero-plate.webp`,
  tall: `${AT}/hero-plate-tall.webp`,
};

export const HERO_CAST = {
  bosslady: '/assets/portraits/bosslady-body.png',
  freeloader: '/assets/portraits/freeloader-body.png',
  boss: '/assets/portraits/boss-body.png',
  nightowl: '/assets/portraits/nightowl-body.png',
} as const;
