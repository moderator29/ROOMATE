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
  /** A turn into a street that has a name: the arrow beside it says which way. Read out in full. */
  into: '{turn} into {street}',
  /** At the wheel: nothing to do yet, and the moment to do it. */
  ahead: 'Straight on',
  here: { turn: 'Turn here', back: 'Turn round', park: 'Park here' },
  /** On the card once the way has been worked out again. */
  again: 'New way. Nobody saw.',
  parked: 'Walk from here.',
  arrived: 'You found it.',
  lost: 'No way there on foot.',
  noRoad: 'No road there. Walk it.',
  ride: 'Too far to walk. Take a ride.',
  car: 'Your car',
  pin: 'Your pin',
  /** Read out by a screen reader for the whole mini map. */
  map: 'Map',
  openMap: 'Open the map',
  /** At a crossing, by the figure on the pole. `look` is for lights nobody can read out. */
  crossing: { go: 'Cross', wait: 'Wait', look: 'Crossing' },
  crossingWords: {
    go: 'Cross now',
    wait: 'Wait for the green figure',
    look: 'Cross with the lights',
  },
  /** Read out: what the distance is a distance to. */
  toTurn: '{metres} to the turn',
  toPlace: '{metres} to {place}',
  /** "40 m" and "now". */
  metres: '{metres} m',
  now: 'Now',
  there: 'Here',
} as const;
