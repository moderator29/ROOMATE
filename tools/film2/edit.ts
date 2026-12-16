/**
 * Film 2's cut: which stretch of which rendered shot plays, in order, and
 * how each joins the one before it. `join.ts` builds the picture from it
 * and `sound.ts` lays the voices and the beds on the same times.
 *
 * The rhythm is the motto's: a calm, beautiful moment (the aerials, the
 * snow, the walk) and then raccoons. Dissolves into and out of the calm,
 * hard cuts and quick slides on the chaos, and a white flash out of the
 * cold open's camera flash into the motto.
 */

import { pitch2Shot } from '../../packages/content/src/index.ts';

/** How a piece arrives over the last: ffmpeg `xfade` transitions, or a straight cut. */
export type Join = 'cut' | 'fade' | 'fadeblack' | 'fadewhite' | 'smoothleft' | 'smoothright';

export interface Piece {
  readonly shot: string;
  /** Seconds into the rendered shot this piece starts and ends. */
  readonly from: number;
  readonly to: number;
  /** How it arrives, and over how long. */
  readonly join: Join;
  readonly joinS: number;
  /** A held frame (`from`), framed as a photo print: the group selfie's flash. */
  readonly photo?: boolean;
}

const whole = (shot: string, join: Join, joinS: number): Piece => ({
  shot,
  from: 0,
  to: pitch2Shot(shot)?.seconds ?? 0,
  join,
  joinS,
});

/*
 * Dissolves are eight frames (0.27 s): long enough to soften a cut, too short
 * to read as two raccoons over each other. The dips to black stay longer.
 */
export const EDIT: readonly Piece[] = [
  /* The hook: calm blue dusk on the Row, then a snowball on the lens. */
  whole('snowball', 'cut', 0),
  { shot: 'card-open', from: 0, to: 4.8, join: 'fadewhite', joinS: 0.5 },
  { shot: 'city-aerial', from: 0.5, to: 7, join: 'fade', joinS: 0.27 },
  whole('hero-corner', 'fade', 0.27),
  /* The same street, now in the player's hands. */
  whole('play-street', 'cut', 0),
  { shot: 'dusk-aerial', from: 0.5, to: 6.5, join: 'fade', joinS: 0.27 },
  { shot: 'market-row', from: 0, to: 14.6, join: 'fade', joinS: 0.27 },
  /* Supper upstairs in the mall: in through Long Pull's door, then across Doughwheel. */
  whole('noodle-bar', 'fade', 0.27),
  whole('pizza-room', 'fade', 0.27),
  whole('square', 'smoothleft', 0.4),
  /* "Run!" and straight into the station: cut on the action. */
  { shot: 'station-aerial', from: 1, to: 6.5, join: 'cut', joinS: 0 },
  whole('station-hall', 'fade', 0.27),
  /* The played ride brings the train in: the door gag starts with the doors open. */
  { shot: 'train-door', from: 4, to: 14.8, join: 'cut', joinS: 0 },
  /*
   * The train, played: Go and the airport row, then the ride the game plays
   * by itself (`trainRideBeats`, from 2.85 s): the train in and its doors,
   * the walk to a seat and the sit, the carriage, the far platform and out.
   */
  { shot: 'play-train', from: 0.3, to: 3.2, join: 'cut', joinS: 0 },
  { shot: 'play-train', from: 9.4, to: 14, join: 'fade', joinS: 0.27 },
  { shot: 'play-train', from: 17.4, to: 21.8, join: 'cut', joinS: 0 },
  { shot: 'play-train', from: 28.3, to: 32.2, join: 'cut', joinS: 0 },
  { shot: 'play-train', from: 64.4, to: 70.4, join: 'fade', joinS: 0.27 },
  { shot: 'club-aerial', from: 1, to: 6.5, join: 'fade', joinS: 0.27 },
  whole('club-street', 'fade', 0.27),
  /* Through the door: a dip to black and into the noise. */
  { shot: 'club-inside', from: 0, to: 16.8, join: 'fadeblack', joinS: 0.4 },
  /* The flash freezes into the photo they will never post. */
  { shot: 'club-inside', from: 16.8, to: 17.9, join: 'fadewhite', joinS: 0.15, photo: true },
  { shot: 'club-inside', from: 16.8, to: 23.2, join: 'fadewhite', joinS: 0.15 },
  /* In below the darkest roofs: the first second and a half is nearly black. */
  { shot: 'late-aerial', from: 2.3, to: 6.5, join: 'fadeblack', joinS: 0.5 },
  /* Into the walk with the crew already close: no two calm shots back to back. */
  { shot: 'walk-home', from: 4.2, to: 16.85, join: 'fade', joinS: 0.27 },
  /* The preview's render still has the old cut-in over her head here: it is left out. */
  { shot: 'walk-home', from: 18.3, to: 20.4, join: 'cut', joinS: 0 },
  /* Up in the lift, from inside: in, the press, the tail, the doors, the ride, the ding, out, the rent. */
  whole('lift-ride', 'fade', 0.27),
  whole('card-close', 'fade', 0.8),
];

/** A frame: every time in the cut is a whole frame, so joins land on frames. */
const FRAME = 1 / 30;
const onFrame = (s: number): number => Math.round(s / FRAME) * FRAME;

export interface Placed extends Piece {
  /** Film seconds the piece starts (its join begins here) and ends. */
  readonly at: number;
  readonly end: number;
}

/** The cut laid end to end, each piece over the tail of the last by its join. */
export function placed(edit: readonly Piece[] = EDIT): readonly Placed[] {
  const out: Placed[] = [];
  let end = 0;
  for (const piece of edit) {
    const overlap = piece.join === 'cut' ? 0 : onFrame(piece.joinS);
    const at = onFrame(Math.max(0, end - overlap));
    const length = onFrame(piece.to - piece.from);
    out.push({ ...piece, at, end: at + length });
    end = at + length;
  }
  return out;
}

/** Film seconds for a moment `s` seconds into a shot's render, in each piece that shows it. */
export function filmTimes(shot: string, s: number): readonly number[] {
  return placed()
    .filter((p) => p.shot === shot && s >= p.from && s < p.to)
    .map((p) => p.at + (s - p.from));
}
