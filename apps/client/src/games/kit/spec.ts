import type { GameRules } from '@roomate/sim';

/**
 * What the thumb does.
 *
 * - `slide`: side to side, from anywhere on the glass.
 * - `stir`: across and up, from anywhere on the glass.
 * - `tap`: a touch, counted the moment it lands.
 * - `stir-tap`: both with one thumb. A short, still touch is a tap, counted
 *   as it lifts; anything longer or further moves the hand.
 * - `none`: nothing to do but watch, or press the gold button.
 */
export type GameControl = 'slide' | 'stir' | 'tap' | 'stir-tap' | 'none';

/** The line along the top: where in the game this is, and how it stands. */
export interface GameStrip {
  readonly label: string;
  /** Squares filled, of how many. Left out, there are none. */
  readonly pips?: { readonly on: number; readonly of: number };
  /** Left out, no number is shown. */
  readonly score?: number;
}

export interface GameWords {
  /** One line, twelve words or fewer: what to do with a thumb, and with keys. */
  readonly how: string;
  readonly howKeys: string;
  /** The gold button that begins it. */
  readonly start: string;
  readonly loading: string;
  /** The pause card's title. */
  readonly paused: string;
  /** The gold button on the last card: what comes next. */
  readonly finish: string;
  /** It could not be drawn, and the button that does the job another way. */
  readonly broken: string;
  readonly instead: string;
}

/** Everything about a game that does not change while it runs. */
export interface GameSpec<State, Event> {
  /** Its name in saves and test ids: `porter`. */
  readonly id: string;
  readonly rules: GameRules<State, Event>;
  readonly words: GameWords;
  readonly strip: (state: State) => GameStrip;
  readonly control: (state: State) => GameControl;
  /** The gold button's words while there is something to press it for. */
  readonly act?: (state: State) => string | null;
  /** Where the arrow keys put the hand, minus one to one. Both keys at rest is where it stops. */
  readonly keys?: (
    state: State,
    held: { readonly x: number; readonly y: number },
  ) => { readonly x: number; readonly y: number };
  /** Count down from this many before the run begins. Left out, it begins at once. */
  readonly countFrom?: number;
  readonly exposure: number;
}
