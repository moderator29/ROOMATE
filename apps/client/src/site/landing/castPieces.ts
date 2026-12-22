/**
 * The four of the hero, cut apart for the two seconds they arrive in. The
 * cuts run between them (round each tail and elbow) and meet exactly, so the
 * four pieces together are the one picture that takes their place. They are
 * drawn on `hero-wide-cast.webp` and `hero-tall-cast.webp`: a retake that
 * moves anybody needs new ones.
 */

export interface CastPiece {
  readonly id: string;
  /** `clip-path` on the wide picture and on the upright one. */
  readonly wide: string;
  readonly tall: string;
  /** How far across they stand, in per cent: what a landing squashes about. */
  readonly feet: { readonly wide: number; readonly tall: number };
}

/** In the order they turn up. */
export const CAST_PIECES: readonly CastPiece[] = [
  {
    id: 'bosslady',
    wide: 'polygon(49.1% 0.0%, 49.1% 69.5%, 46.7% 71.5%, 46.4% 84.0%, 48.2% 88.9%, 48.2% 100.0%, 0.0% 100.0%, 0.0% 0.0%)',
    tall: 'polygon(27.3% 0.0%, 27.1% 44.8%, 20.8% 45.6%, 20.8% 49.6%, 21.8% 52.1%, 21.8% 56.2%, 20.7% 57.1%, 20.5% 62.1%, 24.2% 64.2%, 24.2% 100.0%, 0.0% 100.0%, 0.0% 0.0%)',
    feet: { wide: 41.5, tall: 14.5 },
  },
  {
    id: 'freeloader',
    wide: 'polygon(66.8% 0.0%, 66.8% 44.8%, 68.0% 47.7%, 67.8% 62.7%, 64.3% 70.0%, 64.0% 81.1%, 67.3% 85.0%, 68.4% 93.7%, 68.4% 100.0%, 48.2% 100.0%, 48.2% 88.9%, 46.4% 84.0%, 46.7% 71.5%, 49.1% 69.5%, 49.1% 0.0%)',
    tall: 'polygon(52.3% 0.0%, 51.8% 42.9%, 53.3% 43.5%, 54.3% 45.4%, 54.7% 50.4%, 51.7% 52.9%, 49.0% 56.2%, 48.3% 57.5%, 48.7% 60.0%, 50.8% 61.5%, 53.3% 64.6%, 53.8% 100.0%, 24.2% 100.0%, 24.2% 64.2%, 20.5% 62.1%, 20.7% 57.1%, 21.8% 56.2%, 21.8% 52.1%, 20.8% 49.6%, 20.8% 45.6%, 27.1% 44.8%, 27.3% 0.0%)',
    feet: { wide: 57, tall: 38.5 },
  },
  {
    id: 'boss',
    wide: 'polygon(80.9% 0.0%, 81.0% 40.5%, 81.9% 44.3%, 84.3% 55.0%, 84.1% 58.4%, 82.8% 59.8%, 80.8% 63.7%, 80.8% 78.2%, 83.7% 84.0%, 85.3% 91.8%, 85.3% 100.0%, 68.4% 100.0%, 68.4% 93.7%, 67.3% 85.0%, 64.0% 81.1%, 64.3% 70.0%, 67.8% 62.7%, 68.0% 47.7%, 66.8% 44.8%, 66.8% 0.0%)',
    tall: 'polygon(75.4% 0.0%, 76.0% 40.0%, 76.4% 42.9%, 80.2% 46.7%, 80.5% 48.5%, 75.4% 50.5%, 73.3% 50.8%, 75.2% 54.6%, 75.0% 58.8%, 73.8% 60.4%, 76.2% 64.2%, 76.5% 100.0%, 53.8% 100.0%, 53.3% 64.6%, 50.8% 61.5%, 48.7% 60.0%, 48.3% 57.5%, 49.0% 56.2%, 51.7% 52.9%, 54.7% 50.4%, 54.3% 45.4%, 53.3% 43.5%, 51.8% 42.9%, 52.3% 0.0%)',
    feet: { wide: 75.5, tall: 64 },
  },
  {
    id: 'fourth',
    wide: 'polygon(100.0% 0.0%, 100.0% 100.0%, 85.3% 100.0%, 85.3% 91.8%, 83.7% 84.0%, 80.8% 78.2%, 80.8% 63.7%, 82.8% 59.8%, 84.1% 58.4%, 84.3% 55.0%, 81.9% 44.3%, 81.0% 40.5%, 80.9% 0.0%)',
    tall: 'polygon(100.0% 0.0%, 100.0% 100.0%, 76.5% 100.0%, 76.2% 64.2%, 73.8% 60.4%, 75.0% 58.8%, 75.2% 54.6%, 73.3% 50.8%, 75.4% 50.5%, 80.5% 48.5%, 80.2% 46.7%, 76.4% 42.9%, 76.0% 40.0%, 75.4% 0.0%)',
    feet: { wide: 90, tall: 85 },
  },
];
