/**
 * Where one planted record stands, as a matrix, and which level of detail
 * it is drawn at. Pure, so both are tested without a renderer.
 */

import { Color, Matrix4, Quaternion, Vector3 } from 'three';
import { isLinear, speciesOf, type PlantLod } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';

/** A stable coin toss from an id: the same module flips the same way on every device. */
function hashBit(id: string, salt: number): boolean {
  let h = 2_166_136_261 ^ salt;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16_777_619);
  }
  h ^= h >>> 13;
  return (h & 1) === 1;
}

export type PlantTier = 'near' | 'mid' | 'far' | 'hidden';

/** The tier for a distance, by the species' own ladder. */
export function tierAt(distance: number, lod: PlantLod): PlantTier {
  if (distance < lod.near) return 'near';
  if (distance < lod.mid) return 'mid';
  if (distance < lod.far) return 'far';
  return 'hidden';
}

const UP = new Vector3(0, 1, 0);
const axis = new Vector3();
const leanTurn = new Quaternion();
const yaw = new Quaternion();
const position = new Vector3();
const size = new Vector3();

/** How high a record's plant starts: the ground, plus the soil it stands in. */
export function plantBaseY(record: PlantRecord): number {
  return record.y + (record.soil ?? 0);
}

/**
 * Translate to the record, lean it towards its bearing, turn it, and scale
 * the species' built shape to this plant's own height and spread. A hedge
 * module is built a metre each way and scales to its length, height and
 * depth.
 */
export function plantMatrix(
  record: PlantRecord,
  built: { readonly height: number; readonly spread: number },
  out = new Matrix4(),
): Matrix4 {
  const linear = isLinear(speciesOf(record.species).form);
  /* About the horizontal axis that tips "up" towards (sin b, cos b). */
  axis.set(Math.cos(record.leanToward), 0, -Math.sin(record.leanToward));
  leanTurn.setFromAxisAngle(axis, record.lean);
  yaw.setFromAxisAngle(UP, record.rotationY);
  leanTurn.multiply(yaw);
  position.set(record.x, plantBaseY(record), record.z);
  if (linear) {
    /* A whisker over the module's length, so neighbours meet without a seam. */
    /* Each module mirrored its own way along and across, so a long hedge
       never shows the same arrangement of leaf cards twice in a row. */
    const flipAlong = hashBit(record.id, 1) ? -1 : 1;
    const flipAcross = hashBit(record.id, 2) ? -1 : 1;
    size.set((record.length ?? 1) * 1.04 * flipAlong, record.height, record.spread * flipAcross);
  } else {
    const across = record.spread / built.spread;
    size.set(across, record.height / built.height, across);
  }
  return out.compose(position, leanTurn, size);
}

/** This plant's own shade of its species' leaf: a little lighter or darker, warmer or cooler. */
export function plantTint(record: PlantRecord, out = new Color()): Color {
  const t = record.tint;
  return out.setRGB(1 + t * 0.1, 1 + t * 0.07, 1 - t * 0.03);
}
