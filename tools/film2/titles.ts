/**
 * Film 2's location titles: where the shot is and when, shown in the
 * game's own panel over the first seconds of the shot (`overlay.ts`).
 * A shot that carries on in the same place has none.
 */

export interface ShotTitle {
  readonly place: string;
  readonly detail: string;
  /** Seconds into the shot it is in, and how long it stays. */
  readonly at: number;
  readonly seconds: number;
}

const TITLES: Readonly<Record<string, Omit<ShotTitle, 'at' | 'seconds'> & Partial<ShotTitle>>> = {
  'city-aerial': { place: 'The city', detail: 'Blue hour. First snow.', at: 1.2 },
  'hero-corner': { place: 'Number 14', detail: 'The Row, 17:30. There is a plan.' },
  'market-row': { place: 'Market Row', detail: 'The hall is open late' },
  square: { place: 'Fairlight Square', detail: '18:24. Lights on.' },
  'station-aerial': { place: 'Riverside Central', detail: 'Moss Line, platform 3', at: 1 },
  'train-seat': { place: 'The Moss Line', detail: 'Across town, eastbound' },
  /* Over the platform, once the Go sheet has gone: the ride he just chose. */
  'play-train': { place: 'Your train', detail: 'Go. The airport. Sit down.', at: 9.2 },
  'club-street': { place: 'The Deep End', detail: '21:30. The old baths.' },
  'play-street': { place: 'Your turn', detail: 'Same street. Your thumbs.' },
  'walk-home': { place: 'Number 14', detail: 'Home by one. Roughly.' },
  'lift-ride': { place: 'The lift', detail: 'Capacity: four.' },
};

export function titleOf(shotId: string): ShotTitle | null {
  const title = TITLES[shotId];
  if (title === undefined) return null;
  return { at: 0.6, seconds: 3.4, ...title };
}

/** What else is on the glass for a moment: a snowball on the lens, a message on the phone. */
export interface ShotMoment {
  readonly kind: 'splat' | 'toast';
  readonly fromS: number;
  readonly toS: number;
  readonly title?: string;
  readonly text?: string;
}

const MOMENTS: Readonly<Record<string, readonly ShotMoment[]>> = {
  snowball: [{ kind: 'splat', fromS: 1.5, toS: 3.4 }],
  'lift-ride': [
    { kind: 'toast', fromS: 20.35, toS: 22.8, title: 'Flat 3B · now', text: 'Rent due tomorrow.' },
  ],
};

export function momentsOf(shotId: string): readonly ShotMoment[] {
  return MOMENTS[shotId] ?? [];
}
