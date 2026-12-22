/**
 * Named places in the HUD another lane can fill without editing the HUD.
 *
 * Lane 5 owns where a slot is and how big it may be; the lane that fills it
 * owns what is in it. A slot is empty until something registers, so the
 * layout is the same with or without the feature behind it.
 *
 * - `nosy`: one key in the top-right status cluster, left of pause, for
 *   Lane 24's copilot (`docs/design/COPILOT.md` §2). It is drawn at `--key`
 *   and keeps its own 44 px reach; the HUD hides it while the buttons are
 *   put away and while somebody is at the door.
 * - `map`: a square window at the top left, under the status and the job, in
 *   the flat and on the street: the small map. Its side is `--hud-map` (96 px on a phone, 128 px on a tablet
 *   or a desktop); fill it to the edge, the HUD rounds and rims it. It is put
 *   away with the rest of the buttons and while somebody is at the door.
 * - `drive-map`: stands in for `map` at the wheel, `--hud-drive` wide and
 *   `--hud-drive-tall` high with the next turn in it: 144 by 192 px upright,
 *   228 by 98 sideways, 100 by 92 on a small phone sideways, and 168 by 216
 *   on a tablet or a desktop.
 *   Sideways it is on the edge away from the stick. While nothing fills it
 *   the small map stays.
 *
 * Fill one with `registerHudSlot('nosy', NosyKey)` once, at start-up; take
 * it back with the function that returns.
 */

import type { ComponentType } from 'react';
import { create } from 'zustand';

export type HudSlotId = 'nosy' | 'map' | 'drive-map';

interface HudSlots {
  readonly slots: Partial<Record<HudSlotId, ComponentType>>;
}

const useHudSlots = create<HudSlots>(() => ({ slots: {} }));

export function registerHudSlot(id: HudSlotId, component: ComponentType): () => void {
  useHudSlots.setState((state) => ({ slots: { ...state.slots, [id]: component } }));
  return () => {
    useHudSlots.setState((state) => {
      if (state.slots[id] !== component) return state;
      const next = { ...state.slots };
      delete next[id];
      return { slots: next };
    });
  };
}

/** What fills a slot now, or null while it is empty. */
export function useHudSlot(id: HudSlotId): ComponentType | null {
  return useHudSlots((state) => state.slots[id] ?? null);
}
