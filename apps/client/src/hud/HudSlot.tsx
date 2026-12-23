/**
 * Draws whatever another lane registered for a HUD slot (`hudSlots.ts`),
 * inside a box the HUD sizes, so nothing put there can grow the HUD.
 */

import { useState } from 'react';
import { usePresence } from '../ui/usePresence.ts';
import { useHudSlot, type HudSlotId } from './hudSlots.ts';
import styles from './hud.module.css';

const WINDOW: Readonly<Record<HudSlotId, string | undefined>> = {
  nosy: styles.slot,
  map: styles.mapSlot,
  'drive-map': styles.driveSlot,
};

/** As long as `slotOut` in the sheet. */
const LEAVE_MS = 180;

export function HudSlot({ id }: { readonly id: HudSlotId }): React.JSX.Element | null {
  const filled = useHudSlot(id);
  const { mounted, state } = usePresence(filled !== null, LEAVE_MS);
  /* What was in it last stays while the box eases out. */
  const [Filled, setFilled] = useState(() => filled);
  if (filled !== null && filled !== Filled) setFilled(() => filled);
  if (Filled === null || !mounted) return null;
  return (
    <div className={WINDOW[id]} data-state={state} data-testid={`hud-slot-${id}`}>
      <Filled />
    </div>
  );
}
