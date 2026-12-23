/**
 * A laptop does not hang in the air until its desk arrives.
 *
 * What he cannot see from where he comes into a home comes after him
 * (`LATE_DRESSING`), each piece the first moment he would not see it come.
 * What we build in code is there at once, so in the study a laptop stood open
 * on nothing. Whatever stands on a piece that is still to come stays unseen,
 * and is there with it.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { setPieceSolid } from '../camera/pieceTable.ts';
import { pieceIsHere } from './piecesHere.ts';

/** A piece built in code: its slot in the piece table, and the piece it stands on. */
export interface BuiltPiece {
  readonly slot: number;
  readonly id: string;
  readonly on?: string | undefined;
}

/** The late pieces that can be seen by now. */
const standing = new Set<string>();

/** A late piece is in the room. Returns what says it has gone. */
export function standsHere(id: string): () => void {
  standing.add(id);
  return () => {
    standing.delete(id);
  };
}

export interface Waiting {
  /** Puts these pieces in the room, those in `late`'s charge once their table is in. Returns the undo. */
  readonly stand: (pieces: readonly BuiltPiece[], late: ReadonlySet<string>) => () => void;
  /** One frame: whatever has its table by now is there. */
  readonly step: () => void;
}

export function createWaiting(): Waiting {
  let coming: BuiltPiece[] = [];
  let stops: (() => void)[] = [];
  return {
    stand(pieces, late) {
      for (const piece of pieces) {
        const { id, on } = piece;
        if (on === undefined || !late.has(on) || standing.has(on)) {
          stops.push(pieceIsHere(id));
          continue;
        }
        setPieceSolid(piece.slot, 0);
        coming.push(piece);
      }
      return () => {
        for (const stop of stops) stop();
        for (const { slot } of coming) setPieceSolid(slot, 1);
        stops = [];
        coming = [];
      };
    },
    step() {
      const here = coming.filter(({ on }) => standing.has(on ?? ''));
      if (here.length === 0) return;
      coming = coming.filter((piece) => !here.includes(piece));
      for (const piece of here) {
        setPieceSolid(piece.slot, 1);
        stops.push(pieceIsHere(piece.id));
      }
    },
  };
}

/** `createWaiting`, stepped every frame. */
export function useWaiting(): Waiting {
  const waiting = useRef<Waiting | null>(null);
  waiting.current ??= createWaiting();
  useFrame(() => waiting.current?.step());
  return waiting.current;
}
