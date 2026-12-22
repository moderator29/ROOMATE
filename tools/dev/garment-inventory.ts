/**
 * Prints the garment inventory table: every thing in the game that is worn,
 * how it is drawn today and whether a shelf may sell it.
 * `pnpm tsx tools/dev/garment-inventory.ts > <file>`; pasted into
 * `docs/team/garment-inventory.md`.
 */

import {
  ALL_GARMENTS,
  CATALOGUE,
  SLOT_LABEL,
  WEARABLES,
  buyable,
  forSale,
  garmentFor,
  isReleasedSkinned,
  isSkinnedGarment,
  slotFor,
  type WearSlot,
} from '../../packages/content/src/index.ts';

/** Slots whose rigid shapes are never put on a raccoon (`UNDRAWN` in `WornItems.tsx`). */
const UNDRAWN: ReadonlySet<WearSlot> = new Set<WearSlot>(['body', 'legs']);

const ids = new Set<string>([
  ...WEARABLES.map((one) => one.itemId),
  ...CATALOGUE.filter((item) => item.wearSlot !== undefined).map((item) => item.id),
  ...ALL_GARMENTS.map((one) => one.itemId),
]);

function drawn(itemId: string, slot: WearSlot): string {
  if (WEARABLES.some((one) => one.itemId === itemId))
    return 'placeholder: boxes and spheres in code';
  if (isReleasedSkinned(itemId)) return 'cloth cut in code, released';
  if (isSkinnedGarment(itemId)) return 'cloth cut in code, not passed on all rigs';
  const garment = garmentFor(itemId);
  if (garment === undefined) return 'nothing';
  if (UNDRAWN.has(slot)) return 'rigid shape in code, never shown';
  return `placeholder: "${garment.cut}" shape in code`;
}

const rows = [...ids]
  .map((id) => ({ id, slot: slotFor(id), name: buyable(id)?.name ?? id }))
  .filter((row): row is { id: string; slot: WearSlot; name: string } => row.slot !== undefined)
  .sort((a, b) => a.slot.localeCompare(b.slot) || a.id.localeCompare(b.id));

const count: Record<string, number> = {};
console.log('| Slot | Item | Id | Drawn today | Verdict |');
console.log('|---|---|---|---|---|');
for (const row of rows) {
  const how = drawn(row.id, row.slot);
  const sold = forSale(row.id) && buyable(row.id) !== undefined;
  const verdict = sold
    ? 'sellable'
    : how.startsWith('nothing')
      ? 'withdrawn: needs a model'
      : 'withdrawn: fix the fit';
  count[how.split(':')[0] ?? how] = (count[how.split(':')[0] ?? how] ?? 0) + 1;
  console.log(`| ${SLOT_LABEL[row.slot]} | ${row.name} | \`${row.id}\` | ${how} | ${verdict} |`);
}
console.error(JSON.stringify({ total: rows.length, ...count }));
