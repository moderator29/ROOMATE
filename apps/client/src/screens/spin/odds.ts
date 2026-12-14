import {
  RARITIES,
  SPIN_POOL,
  SPIN_TOTAL_WEIGHT,
  formatPercent,
  weightOf,
  type CharacterId,
  type RarityId,
} from '@roomate/content';

/** One character's chance, from the published table, as a percentage. */
export function chanceOf(id: CharacterId): string {
  const entry = SPIN_POOL.find((entrant) => entrant.id === id);
  if (entry === undefined) return formatPercent(0);
  return formatPercent((weightOf(entry.rarity) / SPIN_TOTAL_WEIGHT) * 100);
}

export function rarityOf(id: CharacterId): RarityId | null {
  return SPIN_POOL.find((entrant) => entrant.id === id)?.rarity ?? null;
}

export function rarityLabel(rarity: RarityId): string {
  return RARITIES.find((band) => band.id === rarity)?.label ?? '';
}
