/**
 * Every boat in the harbour as one draw call a paint: the moored rows, the
 * yachts, the ferry, the ships and the speedboats share seven batches (one
 * for each `BOAT_SLOTS`) and one mesh of name plates.
 *
 * They were seven meshes and a plate each, 190 calls for the ones on screen.
 * A boat is still a group in the scene, moved however its owner likes: its
 * place is read from there after everything has moved and before anything is
 * drawn. Only its body is here.
 */

import {
  BatchedMesh,
  type BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type Object3D,
} from 'three';
import { BOAT_PAINT, type BoatSpec } from '@roomate/content';
import { BOAT_SLOTS, plateSpots, type BoatParts, type BoatSlot } from './boatKit.ts';
import { plateGeometry, plateKey, plateMaterial, type Lettering } from './boatLettering.ts';
import type { BoatMaterials } from './boatMaterials.ts';

export interface Paint {
  readonly hull: string;
  /** What the canvas slot is painted: the ferry's funnel band, a fishing boat's nets. */
  readonly canvas: string;
  readonly accent: string;
}

export interface Plate {
  readonly name: string;
  readonly registration: string;
  /** On a dark hull: light ink. */
  readonly dark: boolean;
  /** Metres, as it is seen. */
  readonly width: number;
  readonly height: number;
}

export interface BoatBuild {
  readonly parts: BoatParts;
  readonly paint: Paint;
  readonly spec: BoatSpec;
  readonly plate: Plate;
}

interface Moored {
  readonly pieces: readonly { readonly batch: BatchedMesh; readonly id: number }[];
  readonly plates: readonly { readonly index: number; readonly spot: Matrix4 }[];
  readonly place: Object3D;
  readonly at: Matrix4;
}

/** Room for this much more than is needed, each time a batch runs out. */
const GROWTH = 1.5;
const NOWHERE = new Matrix4().makeScale(0, 0, 0);
const WHITE = new Color(1, 1, 1);

const colour = new Color();
const toYard = new Matrix4();
const local = new Matrix4();
const plateAt = new Matrix4();

/** A part as every boat's part is: corners and the way they face, nothing shared. */
function plainOf(part: BufferGeometry): BufferGeometry {
  const plain = part.index === null ? part.clone() : part.toNonIndexed();
  for (const name of Object.keys(plain.attributes))
    if (name !== 'position' && name !== 'normal') plain.deleteAttribute(name);
  return plain;
}

/** The yard's own group: its boats are put in their places as the scene's matrices are worked out. */
class YardGroup extends Group {
  constructor(private readonly settle: () => void) {
    super();
    this.name = 'harbour-boats';
  }

  override updateMatrixWorld(force?: boolean): void {
    super.updateMatrixWorld(force);
    this.settle();
  }
}

export class BoatYard {
  readonly group: Group;
  private readonly batches = new Map<BoatSlot, BatchedMesh>();
  private readonly shapes = new Map<BoatParts, Map<BoatSlot, number>>();
  private readonly boats = new Set<Moored>();
  private readonly plates: InstancedMesh;
  private readonly freePlates: number[];

  constructor(
    private readonly materials: BoatMaterials,
    private readonly lettering: Lettering,
    /** The most boats it will ever hold. */
    private readonly most: number,
  ) {
    this.group = new YardGroup(() => {
      this.settle();
    });
    this.plates = new InstancedMesh(
      plateGeometry(1, 1, most * 2),
      plateMaterial(lettering),
      most * 2,
    );
    this.plates.frustumCulled = false;
    for (let i = 0; i < most * 2; i += 1) {
      this.plates.setMatrixAt(i, NOWHERE);
      this.plates.setColorAt(i, WHITE);
    }
    this.freePlates = Array.from({ length: most * 2 }, (_, i) => i);
    this.group.add(this.plates);
  }

  /** Draw calls for one pass, however many boats. */
  get calls(): number {
    return this.batches.size + 1;
  }

  /** A boat, drawn wherever `place` is in the scene until it is taken away. */
  add({ parts, paint, spec, plate }: BoatBuild, place: Object3D): () => void {
    const shape = this.shapeOf(parts);
    const pieces = [...shape].flatMap(([slot, geometry]) => {
      const batch = this.batches.get(slot);
      if (batch === undefined) return [];
      const id = batch.addInstance(geometry);
      batch.setMatrixAt(id, NOWHERE);
      const own = slot === 'hull' || slot === 'canvas' || slot === 'accent' ? paint[slot] : null;
      batch.setColorAt(id, own === null ? WHITE : colour.set(own));
      return [{ batch, id }];
    });
    const [u, v] = this.lettering.cell(plateKey(plate.name, plate.registration));
    const cells = this.plates.geometry.getAttribute('aCell');
    colour.set(plate.dark ? BOAT_PAINT.inkOnDark : BOAT_PAINT.inkOnLight);
    const plates = plateSpots(spec).flatMap((spot) => {
      const index = this.freePlates.shift();
      if (index === undefined) return [];
      if (cells instanceof InstancedBufferAttribute) {
        cells.setXY(index, u, v);
        cells.needsUpdate = true;
      }
      this.plates.setColorAt(index, colour);
      if (this.plates.instanceColor !== null) this.plates.instanceColor.needsUpdate = true;
      const size = plateAt.makeScale(plate.width, plate.height, 1);
      return [{ index, spot: spot.clone().multiply(size) }];
    });
    const boat: Moored = { pieces, plates, place, at: NOWHERE.clone() };
    this.boats.add(boat);
    return () => {
      if (!this.boats.delete(boat)) return;
      for (const { batch, id } of pieces) batch.deleteInstance(id);
      for (const { index } of plates) {
        this.plates.setMatrixAt(index, NOWHERE);
        this.freePlates.push(index);
      }
      this.plates.instanceMatrix.needsUpdate = true;
    };
  }

  dispose(): void {
    for (const batch of this.batches.values()) batch.dispose();
    this.plates.geometry.dispose();
    const { material } = this.plates;
    if (!Array.isArray(material)) material.dispose();
    this.plates.dispose();
  }

  /** Each boat to where its group stands now. One that has not moved costs nothing. */
  private settle(): void {
    toYard.copy(this.group.matrixWorld).invert();
    let moved = false;
    for (const boat of this.boats) {
      boat.place.updateWorldMatrix(true, false);
      local.multiplyMatrices(toYard, boat.place.matrixWorld);
      if (local.equals(boat.at)) continue;
      boat.at.copy(local);
      for (const { batch, id } of boat.pieces) batch.setMatrixAt(id, local);
      for (const { index, spot } of boat.plates)
        this.plates.setMatrixAt(index, plateAt.multiplyMatrices(local, spot));
      moved = true;
    }
    if (moved) this.plates.instanceMatrix.needsUpdate = true;
  }

  /** A design's parts, copied into the batches the first time a boat of it comes in. */
  private shapeOf(parts: BoatParts): Map<BoatSlot, number> {
    const known = this.shapes.get(parts);
    if (known !== undefined) return known;
    const shape = new Map<BoatSlot, number>();
    for (const slot of BOAT_SLOTS) {
      const part = parts[slot];
      if (part === null) continue;
      const geometry = plainOf(part);
      const corners = geometry.getAttribute('position').count;
      let batch = this.batches.get(slot);
      if (batch === undefined) {
        batch = new BatchedMesh(this.most, corners, 0, this.materials[slot]);
        batch.name = `boats-${slot}`;
        batch.castShadow = slot === 'hull' || slot === 'white';
        batch.receiveShadow = true;
        /* Each boat is looked at on its own; the whole would be measured once and then sail off. */
        batch.frustumCulled = false;
        this.batches.set(slot, batch);
        this.group.add(batch);
      } else if (corners > batch.unusedVertexCount) {
        const held = batch.geometry.getAttribute('position').count;
        batch.setGeometrySize(Math.ceil((held + corners) * GROWTH), 0);
      }
      shape.set(slot, batch.addGeometry(geometry));
      /* It is copied in. */
      geometry.dispose();
    }
    this.shapes.set(parts, shape);
    return shape;
  }
}
