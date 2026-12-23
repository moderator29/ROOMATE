/**
 * Whether the thing he is about to sit on is on the screen yet.
 *
 * A room's pieces come each as its own file lands, and a flatmate who sat down
 * in the first seconds after the door opened sat on nothing until his chair
 * faded up under him. Whoever draws a room says here which pieces are still to
 * come and which can be seen; the rig keeps a sitter on his feet until his is.
 * A piece nobody has spoken for is built in code and there from the start.
 */

const due = new Map<string, number>();
const shown = new Set<string>();

/** These pieces are being drawn from files of their own. Returns the undo. */
export function expectPieces(ids: readonly string[]): () => void {
  for (const id of ids) due.set(id, (due.get(id) ?? 0) + 1);
  return () => {
    for (const id of ids) {
      const left = (due.get(id) ?? 1) - 1;
      if (left > 0) due.set(id, left);
      else due.delete(id);
    }
    /* After the turn: a development build puts the same room straight back. */
    queueMicrotask(() => {
      for (const id of ids) if (!due.has(id)) shown.delete(id);
    });
  };
}

/** This piece can be seen now. */
export function pieceShown(id: string): void {
  shown.add(id);
}

/** Whether a sitter may be put on this piece. */
export function pieceDrawn(id: string): boolean {
  return !due.has(id) || shown.has(id);
}
