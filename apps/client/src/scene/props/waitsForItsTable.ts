/**
 * A laptop does not hang in the air until its desk arrives.
 *
 * The big pieces of a home's dressing come a few seconds after the player
 * (`LATE_DRESSING`), each when its file lands. What we build in code is there
 * at once, so in the study a laptop stood open on nothing. Whatever stands on
 * a piece that is still to come stays unseen, and fades up with it.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { LATE_DRESSING } from '@roomate/content';
import { shownOf, watchForeground, type Standing } from '../camera/foregroundFade.ts';
import { setPieceSolid } from '../camera/pieceTable.ts';

/** A piece built in code: its slot in the piece table, and how it stands. */
export interface BuiltPiece {
  readonly slot: number;
  readonly thing: Standing;
}

/** One on its way: how much of it is showing. */
interface Coming extends BuiltPiece {
  shown: number;
}

export interface Waiting {
  /** Hands these pieces to the camera, those in `late`'s charge once their table is in. Returns the undo. */
  readonly stand: (pieces: readonly BuiltPiece[], late: ReadonlySet<string>) => () => void;
  /** One frame of the fade. */
  readonly step: (delta: number) => void;
}

export function createWaiting(): Waiting {
  let coming: Coming[] = [];
  let stops: (() => void)[] = [];
  const watch = ({ slot, thing }: BuiltPiece): void => {
    stops.push(watchForeground(thing, (opacity) => setPieceSolid(slot, opacity), false));
  };
  return {
    stand(pieces, late) {
      for (const piece of pieces) {
        const { on } = piece.thing;
        if (on === undefined || !late.has(on) || shownOf(on) !== null) {
          watch(piece);
          continue;
        }
        setPieceSolid(piece.slot, 0);
        coming.push({ ...piece, shown: 0 });
      }
      return () => {
        for (const stop of stops) stop();
        for (const { slot } of coming) setPieceSolid(slot, 1);
        stops = [];
        coming = [];
      };
    },
    step(delta) {
      if (coming.length === 0) return;
      const still: Coming[] = [];
      for (const piece of coming) {
        if (shownOf(piece.thing.on ?? '') !== null) {
          piece.shown = Math.min(1, piece.shown + delta / LATE_DRESSING.fadeSeconds);
          setPieceSolid(piece.slot, piece.shown);
        }
        /* Whole: from here the camera has the say. */
        if (piece.shown === 1) watch(piece);
        else still.push(piece);
      }
      coming = still;
    },
  };
}

/** `createWaiting`, stepped every frame. */
export function useWaiting(): Waiting {
  const waiting = useRef<Waiting | null>(null);
  waiting.current ??= createWaiting();
  useFrame((_, delta) => waiting.current?.step(delta));
  return waiting.current;
}
