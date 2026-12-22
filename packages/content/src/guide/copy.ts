/**
 * What the guide says. Twelve words or fewer, plain, and never cross about it.
 *
 * `{by}` is a place at the corner. A step with none falls back to the plain
 * word, so a direction is never "left at".
 */

export const GUIDE_COPY = {
  step: {
    left: { near: 'Left', by: 'Left at {by}' },
    right: { near: 'Right', by: 'Right at {by}' },
    back: { near: 'Turn round', by: 'Turn round at {by}' },
    cross: { near: 'Cross here', by: 'Cross here' },
    park: { near: 'Park here', by: 'Park for {by}' },
    arrive: { near: 'Straight on', by: '{by}' },
  },
  /** A turn into a street that has a name; without one the corner's place is said. */
  into: '{turn} into {street}',
  /** On the card once the way has been worked out again. */
  again: 'New way. Nobody saw.',
  parked: 'Park up. Then walk.',
  arrived: 'You found it.',
  lost: 'No way there on foot.',
  noRoad: 'No road there. Walk it.',
  ride: 'Too far to walk. Take a ride.',
  car: 'Your car',
  pin: 'Your pin',
  /** Read out by a screen reader for the whole mini map. */
  map: 'Map',
  openMap: 'Open the map',
  /** "40 m" and "now". */
  metres: '{metres} m',
  now: 'Now',
  here: 'Here',
} as const;
