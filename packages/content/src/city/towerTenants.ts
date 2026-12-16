/**
 * Who is in the towers, and what that puts on them (16 December, the
 * founder, follow-up 8: "make the banners be in skyscraper roofs like mall
 * not all skyscrapers should have it you know some might be apartments").
 *
 * Every tower is commercial or residential. Commercial towers are offices,
 * hotels or the mall, and carry their tenant's name: lit crown names, a tall
 * lit banner down one face, and on the hotels and the mall a lit sign
 * standing on the roof. Residential towers carry no advertising at all:
 * their lit windows and balconies are their face, and a small name plate
 * over the lobby says where you live.
 *
 * The tenants are the city's own: fictional, global, and in the game's
 * voice. Their names and lines are spelled here once and checked by
 * `towerTenants.test.ts`.
 */

import type { BannerMotif } from './streetBanners.js';

export type TowerUse = 'office' | 'hotel' | 'mall' | 'residential';

/** A tower's occupant: its name in its own colours, with a mark. */
export interface TenantArt {
  readonly kind: 'tenant';
  readonly id: string;
  readonly use: TowerUse;
  /** The name as it is lettered on the building. */
  readonly name: string;
  /** The small line under the name on a banner; six words or fewer. */
  readonly line: string;
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
  readonly motif: BannerMotif;
  /** Lettered in a serif, as the grander names are. */
  readonly serif: boolean;
}

export const TOWER_TENANTS: readonly TenantArt[] = [
  /* The landlord's head office: the district's tallest tower (`LANDMARK_TOWER`). */
  {
    kind: 'tenant',
    id: 'keyhole',
    use: 'office',
    name: 'Keyhole',
    line: 'Lettings. Your rent, our view.',
    ground: '#0f1216',
    ink: '#f2c86b',
    accent: '#f2c86b',
    motif: 'keyhole',
    serif: true,
  },
  {
    kind: 'tenant',
    id: 'small-print',
    use: 'office',
    name: 'Small Print Legal',
    line: 'We read it. You sign it.',
    ground: '#1b2a41',
    ink: '#f4ede1',
    accent: '#c9a66b',
    motif: 'arch',
    serif: true,
  },
  {
    kind: 'tenant',
    id: 'ninefold',
    use: 'office',
    name: 'Ninefold Capital',
    line: 'Growth. Mostly ours.',
    ground: '#14352b',
    ink: '#f2efe6',
    accent: '#9fd3b4',
    motif: 'diamond',
    serif: false,
  },
  {
    kind: 'tenant',
    id: 'overcast',
    use: 'office',
    name: 'Overcast Cloud',
    line: 'Your files, somewhere up there.',
    ground: '#26364a',
    ink: '#ffffff',
    accent: '#8fc3ff',
    motif: 'cloud',
    serif: false,
  },
  {
    kind: 'tenant',
    id: 'fairshare',
    use: 'office',
    name: 'Fairshare Mutual',
    line: 'Cover for the uncoverable.',
    ground: '#5a1f2b',
    ink: '#fbf3ea',
    accent: '#f0b7a1',
    motif: 'ring',
    serif: true,
  },
  {
    kind: 'tenant',
    id: 'brightwire',
    use: 'office',
    name: 'Brightwire',
    line: 'Five bars. Somewhere.',
    ground: '#0d3b44',
    ink: '#ffffff',
    accent: '#5ee0d0',
    motif: 'spark',
    serif: false,
  },
  {
    kind: 'tenant',
    id: 'quillstone',
    use: 'office',
    name: 'Quillstone',
    line: 'Advice by the hour. Long hours.',
    ground: '#2a2a2e',
    ink: '#eef0f2',
    accent: '#b9c3cf',
    motif: 'arch',
    serif: true,
  },
  {
    kind: 'tenant',
    id: 'larkspur',
    use: 'hotel',
    name: 'Hotel Larkspur',
    line: 'Late checkout. Early regrets.',
    ground: '#3a1f3d',
    ink: '#f7ead2',
    accent: '#e3c27a',
    motif: 'star',
    serif: true,
  },
  {
    kind: 'tenant',
    id: 'grand-unpacked',
    use: 'hotel',
    name: 'The Grand Unpacked',
    line: 'Leave the boxes to us.',
    ground: '#f3ece0',
    ink: '#1d2b44',
    accent: '#b08a4a',
    motif: 'ring',
    serif: true,
  },
  {
    kind: 'tenant',
    id: 'concourse',
    use: 'mall',
    name: 'The Concourse',
    line: 'Seven floors of maybe.',
    ground: '#c8312f',
    ink: '#ffffff',
    accent: '#ffd36b',
    motif: 'diamond',
    serif: false,
  },
  {
    kind: 'tenant',
    id: 'cartwheel',
    use: 'mall',
    name: 'Cartwheel',
    line: 'Shops, food and a fountain.',
    ground: '#14213d',
    ink: '#ffffff',
    accent: '#fca311',
    motif: 'ring',
    serif: false,
  },
  /* Homes: a name over the lobby and nothing else. */
  ...(
    [
      ['the-larches', 'The Larches'],
      ['cormorant-court', 'Cormorant Court'],
      ['bellwether-house', 'Bellwether House'],
      ['ashgrove', 'Ashgrove Residences'],
      ['riverlight', 'Riverlight'],
      ['juniper-rise', 'Juniper Rise'],
    ] as const
  ).map(([id, name]): TenantArt => ({
    kind: 'tenant',
    id,
    use: 'residential',
    name,
    line: 'Residents only',
    ground: '#1e2226',
    ink: '#efe9df',
    accent: '#c8b48a',
    motif: 'leaf',
    serif: true,
  })),
];

/** What every tower carries, by use. Metres unless named. */
export const TOWER_SIGNAGE = {
  /** The share of towers, other than the residential family, that are homes. */
  residentialShare: 0.3,
  /** How often each commercial use is rolled. */
  uses: [
    { use: 'office', weight: 5 },
    { use: 'hotel', weight: 2 },
    { use: 'mall', weight: 1.4 },
  ],
  /**
   * Crown names. Near towers carry one on every face, sized to be read from
   * the street; the ring beyond carries one or two, bigger, on the faces
   * that look at the district, so a far tower's name shows down a street.
   */
  crown: {
    near: { share: 0.62, max: 16, under: 2.4 },
    far: { share: 0.85, max: 40, under: 3.2, faces: 2 },
    /** A crown's width over its height, as its atlas cell is. */
    aspect: 512 / 112,
  },
  /** The tall lit banner down a commercial tower's face. */
  vertical: {
    width: 3.2,
    /** Its foot above the tower's lobby, and its longest. */
    above: 6,
    tallest: 34,
    proud: 0.35,
    edge: 0.14,
    /** Ring towers within this far of the district carry one too. */
    ring: 150,
  },
  /** The lit sign on the roof of the hotels and the mall, on a steel frame. */
  rooftop: {
    uses: ['hotel', 'mall'],
    share: 0.7,
    max: 18,
    lift: 1.4,
  },
  /** The name plate over a residential lobby. */
  plate: { width: 4.6, y: 5.2, proud: 0.3 },
  /** The steel of the roof frames. */
  frame: '#25282c',
} as const;

/** The tenant with this id. */
export function towerTenant(id: string): TenantArt | undefined {
  return TOWER_TENANTS.find((tenant) => tenant.id === id);
}
