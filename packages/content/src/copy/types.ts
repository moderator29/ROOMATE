/**
 * Shared shapes for every player-facing string in ROOMATE.
 *
 * One rule: no component ever hard-codes a string. It reads a `CopyLine` from
 * this folder, so a localisation layer can later key off the stable `id`
 * without touching a single component.
 *
 * Voice and house style live in `docs/COPY.md`.
 */

/** One player-facing string with the stable key a translator will use. */
export interface CopyLine {
  /** Dot-separated, stable for the life of the game. Never reuse an id. */
  readonly id: string;
  /** British English. Twelve words or fewer for anything shown in the flat. */
  readonly text: string;
}

/** A named group of lines, e.g. every label on the settings screen. */
export type CopyGroup<Key extends string = string> = Readonly<Record<Key, CopyLine>>;

/** An ordered set the game rotates through, e.g. loading lines. */
export type CopyList = readonly CopyLine[];

/** A screen's standard furniture. Not every screen needs every field. */
export interface ScreenCopy {
  readonly title: CopyLine;
  readonly subtitle?: CopyLine;
  readonly helper?: CopyLine;
  readonly actions?: CopyGroup;
}

/** A screen with nothing on it yet: a written line and a warm second line. */
export interface EmptyStateCopy {
  readonly headline: CopyLine;
  readonly body: CopyLine;
  readonly action?: CopyLine;
}

/** A failure the player can see, always with something to tap next. */
export interface ErrorCopy {
  readonly title: CopyLine;
  readonly body: CopyLine;
  /** The retry verb. Short, active, never "OK". */
  readonly action: CopyLine;
}
