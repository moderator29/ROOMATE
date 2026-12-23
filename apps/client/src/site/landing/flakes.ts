/** Where each flake falls on the hero, in per cent of the picture. */

export interface Flake {
  /** Where it starts. */
  readonly x: number;
  readonly y: number;
  /** How far down it goes, and how far across. */
  readonly fall: number;
  readonly drift: number;
  /** Pixels. */
  readonly size: number;
  readonly seconds: number;
  /** How far into its fall it already is when the page opens. */
  readonly late: number;
}

export const FLAKES: { readonly wide: readonly Flake[]; readonly tall: readonly Flake[] } = {
  wide: [
    { x: 8, y: 34, fall: 40, drift: 5, size: 6, seconds: 17, late: 3 },
    { x: 14, y: 42, fall: 38, drift: 6, size: 10, seconds: 14, late: 9 },
    { x: 19, y: 30, fall: 44, drift: 4, size: 5, seconds: 19, late: 14 },
    { x: 22, y: 50, fall: 30, drift: 4, size: 8, seconds: 13, late: 5 },
    { x: 5, y: 54, fall: 26, drift: 7, size: 5, seconds: 15, late: 11 },
    { x: 88, y: 14, fall: 26, drift: 3, size: 6, seconds: 16, late: 7 },
    { x: 92, y: 22, fall: 22, drift: 3, size: 5, seconds: 18, late: 1 },
  ],
  tall: [
    { x: 2, y: 13, fall: 26, drift: 4, size: 5, seconds: 15, late: 4 },
    { x: 1, y: 22, fall: 20, drift: 6, size: 8, seconds: 13, late: 10 },
    { x: 8, y: 70, fall: 13, drift: 9, size: 6, seconds: 11, late: 2 },
    { x: 24, y: 71, fall: 13, drift: 7, size: 5, seconds: 12, late: 8 },
    { x: 62, y: 72, fall: 12, drift: 6, size: 6, seconds: 13, late: 5 },
  ],
};
