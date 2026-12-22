/**
 * Which graphics tier this device draws at.
 *
 * The Settings choice wins when the player has made one. On `auto`, a
 * touch device with a small screen is a phone and draws `mid`; anything
 * else draws `high`. `AdaptiveQuality` drops the pixel ratio under load, and
 * a device that still cannot keep up opens its next scene a tier down.
 */

import { GRAPHICS_TIERS, type GraphicsTier, type TierSettings } from '@roomate/content';
import { useRelief } from '../perf/relief.ts';
import { useProfile, type GraphicsQuality } from '../state/profile.ts';

export interface DeviceHint {
  /** A finger rather than a mouse. */
  readonly coarse: boolean;
  /** The screen's short side, in CSS pixels. */
  readonly shortSide: number;
}

/** A phone's short side is under this, in CSS pixels. */
const PHONE_SHORT_SIDE = 540;

/** The tier below: what a device that could not keep up draws next. */
const TIER_BELOW: Readonly<Record<GraphicsTier, GraphicsTier>> = {
  high: 'mid',
  mid: 'low',
  low: 'low',
};

export function tierFor(
  quality: GraphicsQuality,
  device: DeviceHint,
  tierDown = false,
): GraphicsTier {
  if (quality === 'low') return 'low';
  if (quality === 'medium') return 'mid';
  if (quality === 'high') return 'high';
  const tier = device.coarse && device.shortSide < PHONE_SHORT_SIDE ? 'mid' : 'high';
  return tierDown ? TIER_BELOW[tier] : tier;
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
  const tierDown = useRelief((state) => state.tierDown);
  const tier = tierFor(quality, deviceHint(), tierDown);
  return { tier, settings: GRAPHICS_TIERS[tier] };
}
