/** The order a shop's list is read in: the goods with a picture first, each part as the shop has it. */

import { bakedPictureFor } from './shapes.ts';

export function shelfInOrder<T extends { readonly id: string }>(shelf: readonly T[]): readonly T[] {
  const pictured = (item: T): boolean => bakedPictureFor(item.id) !== undefined;
  return [...shelf.filter(pictured), ...shelf.filter((item) => !pictured(item))];
}
