/**
 * Light slots as parts: a glowing fixture and a card of light on the floor
 * it lights (W-05). No real light is made here; `LightSlots.tsx` turns the
 * nearest few into real ones on the high tier.
 */

import { LIGHT_SLOTS, type LightSlot, type LightSlotKind } from '@roomate/content';
import { drum, lightCard, type Part } from '../kit/parts.ts';

export function lightSlot(
  kind: LightSlotKind,
  x: number,
  y: number,
  z: number,
  floor = 0,
): LightSlot {
  return { kind, x, y, z, floor };
}

export function lightSlotParts(slots: readonly LightSlot[]): Part[] {
  const parts: Part[] = [];
  for (const slot of slots) {
    const def = LIGHT_SLOTS[slot.kind];
    parts.push(
      drum(def.glow, slot.x, slot.y - 0.03, slot.z, def.fixture, 0.05, {
        tag: `light:${slot.kind}`,
      }),
      lightCard(def.card, slot.x, slot.floor + 0.03, slot.z, def.cardDiameter),
    );
  }
  return parts;
}
