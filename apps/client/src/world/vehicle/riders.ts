/**
 * The raccoons in the traffic, as two instanced meshes with nobody else in
 * them.
 *
 * Every vehicle has room for a busload, and most carry one raccoon or, at
 * the kerb, none. The places used to sit in the meshes at a fixed address
 * with the empty ones shrunk to nothing, and the GPU worked through every
 * vertex of them all the same. Each vehicle's riders are kept here by slot
 * and packed to the front of the meshes, which draw only that many.
 */

import {
  type Color,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  type Matrix4,
} from 'three';
import { VEHICLE_OCCUPANTS } from '@roomate/content';
import { occupantHead, occupantTorso } from './geometry/driver.ts';

const ROOM = VEHICLE_OCCUPANTS.maxPerVehicle;

export class Riders {
  readonly heads: InstancedMesh;
  readonly torsos: InstancedMesh;
  /** How many ride in each slot. */
  private readonly aboard: Uint8Array;
  private readonly places: Float32Array;
  private readonly furs: Float32Array;
  private readonly tops: Float32Array;
  private readonly packed: readonly (readonly [Float32Array, InstancedBufferAttribute])[];
  private changed = false;

  constructor(
    private readonly capacity: number,
    fur: Material,
    top: Material,
  ) {
    const most = capacity * ROOM;
    this.aboard = new Uint8Array(capacity);
    this.places = new Float32Array(most * 16);
    this.furs = new Float32Array(most * 3);
    this.tops = new Float32Array(most * 3);
    this.heads = new InstancedMesh(occupantHead(), fur, most);
    this.torsos = new InstancedMesh(occupantTorso(), top, most);
    /* A head and its shoulders stand in the same place. */
    const matrices = this.heads.instanceMatrix;
    this.torsos.instanceMatrix = matrices;
    const furs = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
    const tops = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
    this.heads.instanceColor = furs;
    this.torsos.instanceColor = tops;
    this.packed = [
      [this.places, matrices],
      [this.furs, furs],
      [this.tops, tops],
    ];
    for (const mesh of [this.heads, this.torsos]) {
      mesh.frustumCulled = false;
      /* Under a roof, and somebody: snow does not lie on them. */
      mesh.userData.roomateNoSnow = true;
      mesh.count = 0;
    }
  }

  /** Sit rider `index` of a slot; `board` says how many there were. */
  seat(slot: number, index: number, matrix: Matrix4, fur: Color, top: Color): void {
    const at = slot * ROOM + index;
    matrix.toArray(this.places, at * 16);
    fur.toArray(this.furs, at * 3);
    top.toArray(this.tops, at * 3);
    this.changed = true;
  }

  board(slot: number, riders: number): void {
    if (this.aboard[slot] === riders) return;
    this.aboard[slot] = riders;
    this.changed = true;
  }

  /** Everybody aboard, moved up to the front of the meshes. Call once the slots are written. */
  pack(): void {
    if (!this.changed) return;
    this.changed = false;
    let drawn = 0;
    for (let slot = 0; slot < this.capacity; slot += 1) {
      const riders = this.aboard[slot] ?? 0;
      if (riders === 0) continue;
      for (const [from, into] of this.packed) {
        const size = into.itemSize;
        const first = slot * ROOM * size;
        into.array.set(from.subarray(first, first + riders * size), drawn * size);
      }
      drawn += riders;
    }
    this.heads.count = drawn;
    this.torsos.count = drawn;
    for (const [, into] of this.packed) {
      into.clearUpdateRanges();
      into.addUpdateRange(0, drawn * into.itemSize);
      into.needsUpdate = true;
    }
  }

  dispose(): void {
    this.heads.geometry.dispose();
    this.torsos.geometry.dispose();
    this.heads.dispose();
    this.torsos.dispose();
  }
}
