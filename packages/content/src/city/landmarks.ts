/**
 * The skyline's two signatures (16 December, the founder's skyscraper
 * notes: "skyscraper deep looks too need all clean branding", and the
 * curved-screen corner in `curved-screen-billboard-night.png`).
 *
 * The corner screen wraps the corner where the avenue meets the street of
 * nights out: one curved digital face above the shops, split into panes
 * that each change to the next advert slowly, with a soft fade, never a
 * flash. The adverts are the city's own (`BANNER_ART`).
 *
 * The landmark is the district's tallest tower, the diagrid hero, and it
 * belongs to the landlord: Keyhole Tower, head office of Keyhole Lettings,
 * whose little office on the Row takes everybody's rent. Its crown carries
 * a lit keyhole the whole city can see, its name runs down two faces in
 * gold, and a gold ring and corner lines light it after dark.
 */

export const CORNER_SCREEN = {
  /** The building corner it wraps, district metres, and the two faces' outward normals. */
  corner: { x: 9.3, z: -16.6 },
  outA: { x: 0, z: -1 },
  outB: { x: -1, z: 0 },
  /** The curve's centre sits this far inside the corner; its radius takes it past the walls. */
  inset: 1.5,
  radius: 2.45,
  /** How far it runs along each face past the curve, metres. */
  run: 7,
  /** Its foot over the shop canopy, and its height. */
  bottom: 6.3,
  height: 8,
  /** Panes across the face, and the adverts each one turns through. */
  panes: [
    ['ad-quiet-please', 'night-run', 'ad-velvet-hour', 'jazz'],
    ['ad-deep-end', 'ad-grindshift', 'ice-rink', 'ad-fullbar'],
    ['ad-thin-air', 'rent-day', 'ad-laceway', 'ad-drip-theory'],
  ],
  /** Seconds each advert holds, the fade between, and how far apart the panes change. */
  holdS: 9,
  fadeS: 1.1,
  staggerS: 3,
  /** Brightness by day and at night: a screen, held below white. */
  day: 0.95,
  night: 1.05,
  cabinet: '#16181c',
} as const;

export const LANDMARK_TOWER = {
  /** The tower it dresses: the district's tallest, the diagrid hero. */
  towerId: 'block-3-0-tower',
  name: 'KEYHOLE',
  company: 'Keyhole Lettings',
  gold: '#f2c86b',
  ground: '#0f1216',
  /** The crown keyhole: its size against the top tier's narrower side, and its lift under the roof. */
  mark: { share: 0.62, under: 3.5 },
  /** The name panels down two faces: width, how far below the mark they start, and their length. */
  nameBand: { width: 3.2, gap: 2.5, tall: 30 },
  /** The lit ring round the top, and the lit lines up each corner of the top tiers. */
  ring: { below: 1.2, thick: 0.35 },
  corner: { width: 0.22, tiers: 2 },
  /** Light by day and at night. */
  day: 0.55,
  night: 1.25,
} as const;
