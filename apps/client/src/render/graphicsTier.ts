/**
 * Which graphics tier this device draws at.
 *
 * The Settings choice wins when the player has made one. On `auto`, a
 * touch device with a small screen is a phone and draws `mid`; anything
 * else draws `high`. The frame-rate ladder in `AdaptiveQuality` still
 * drops the pixel ratio under load; the tier decides what is drawn at all,
 * and a device still slow at the bottom of the ladder is eased (`EASED`).
 */

import { useMemo } from 'react';
import { create } from 'zustand';
import { EASED, GRAPHICS_TIERS, type GraphicsTier, type TierSettings } from '@roomate/content';
import { useProfile, type GraphicsQuality } from '../state/profile.ts';

/** Whether this session has been eased. `AdaptiveQuality` sets it, on `auto` only. */
export const useEased = create<{ readonly eased: boolean }>(() => ({ eased: false }));

export interface DeviceHint {
  /** A finger rather than a mouse. */
  readonly coarse: boolean;
  /** The screen's short side, in CSS pixels. */
  readonly shortSide: number;
}

/** A phone's short side is under this, in CSS pixels. */
const PHONE_SHORT_SIDE = 540;

export function tierFor(quality: GraphicsQuality, device: DeviceHint): GraphicsTier {
  if (quality === 'low') return 'low';
  if (quality === 'medium') return 'mid';
  if (quality === 'high') return 'high';
  return device.coarse && device.shortSide < PHONE_SHORT_SIDE ? 'mid' : 'high';
}

function deviceHint(): DeviceHint {
  if (typeof window === 'undefined') return { coarse: false, shortSide: 1080 };
  return {
    coarse: window.matchMedia('(pointer: coarse)').matches,
    shortSide: Math.min(window.screen.width, window.screen.height),
  };
}

/** Whether this is a phone: clouds and screen-space reflections stay off on one. */
export function onPhone(): boolean {
  const device = deviceHint();
  return device.coarse && device.shortSide < PHONE_SHORT_SIDE;
}

/** The tier and its settings, for a component inside or outside the canvas. */
export function useGraphicsTier(): {
  readonly tier: GraphicsTier;
  readonly settings: TierSettings;
} {
  const quality = useProfile((state) => state.settings.quality);
  const tier = tierFor(quality, deviceHint());
  const eased = useEased((state) => state.eased) && quality === 'auto';
  const settings = useMemo(
    () => (eased ? { ...GRAPHICS_TIERS[tier], ...EASED } : GRAPHICS_TIERS[tier]),
    [tier, eased],
  );
  return { tier, settings };
}
