/**
 * Draws whatever another lane registered for a HUD slot (`hudSlots.ts`),
 * inside a box the HUD sizes, so nothing put there can grow the HUD.
 */

import { useHudSlot, type HudSlotId } from './hudSlots.ts';
import styles from './hud.module.css';

export function HudSlot({ id }: { readonly id: HudSlotId }): React.JSX.Element | null {
  const Filled = useHudSlot(id);
  if (Filled === null) return null;
  return (
    <div className={id === 'map' ? styles.mapSlot : styles.slot} data-testid={`hud-slot-${id}`}>
      <Filled />
    </div>
  );
}
