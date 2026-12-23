/**
 * Which of a place's furniture is in the room yet, by id. The big pieces come
 * from files that land after the player does (`LATE_DRESSING`), and what
 * stands on one, and the shade under it, wait for it.
 */

const here = new Map<string, number>();

/** A piece is in the room. Returns its going. Counted, so one copy's going does not take out another. */
export function pieceIsHere(id: string): () => void {
  here.set(id, (here.get(id) ?? 0) + 1);
  return () => {
    const left = (here.get(id) ?? 1) - 1;
    if (left <= 0) here.delete(id);
    else here.set(id, left);
  };
}

export function isPieceHere(id: string): boolean {
  return here.has(id);
}
