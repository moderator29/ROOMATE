import type { InteractionTargetKind } from '@roomate/content';
import { interactionsForKind } from '@roomate/sim';
import files from './pictures.json';

/**
 * Which picture shows which thing, by interior and then by the thing's own
 * id (`pnpm object-pictures`). Two things that look the same share a file.
 */
const FILES: Readonly<Record<string, Readonly<Record<string, string>>>> = files;

/** Whether a kind of thing is worth a picture: there is something to do with it. */
export function hasPicture(kind: InteractionTargetKind): boolean {
  /* A socket is a dot on a wall: its verb's mark says more. */
  return kind !== 'socket' && interactionsForKind(kind).length > 0;
}

/** The very thing standing there, or null for one with no picture: its verb's mark stands in. */
export function pictureOf(interior: string, objectId: string): string | null {
  const file = FILES[interior]?.[objectId];
  return file === undefined ? null : `/assets/objects/${file}.webp`;
}
