/**
 * Which recommendation modules stand in which interior.
 *
 * Keyed by the interior's own id (`InteriorDef.id`), in its own metres. Empty
 * until an owner places one: the adoption patch in
 * `docs/design/recs/adoption.patch` adds Flat 3B's glass threshold here and
 * wires the three lines that read this table.
 */

import type { ThresholdDef } from './threshold.js';

export const PLACED_THRESHOLDS: Readonly<Record<string, readonly ThresholdDef[]>> = {};

/** The glass thresholds in an interior. None, for an interior that has none. */
export function thresholdsIn(interiorId: string): readonly ThresholdDef[] {
  return PLACED_THRESHOLDS[interiorId] ?? [];
}
