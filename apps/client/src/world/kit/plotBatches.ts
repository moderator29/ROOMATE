/**
 * A run of kit buildings as one draw call for each material.
 *
 * Every building stands in outline from the start. One the player comes near
 * is built in full the first time it is wanted, one a frame, and kept; past
 * that it goes back to its outline. The building he is beside when the street
 * is made is there at once.
 *
 * They were a mesh for each material of each 64-metre tile, so seven of the
 * Row's shops were drawn for the two in the picture.
 */

import { BatchedMesh, Group, Matrix4, type BufferGeometry, type Material } from 'three';
import type { DistrictKit } from '@roomate/content';
import { stillCaster } from '../../render/stillCasters.ts';
import { addKitBuilding, KIT_KEYS, kitBatches, kitRoomLevels } from './kitBuilding.ts';
import type { KitKey, KitPlot } from './kitBuilding.ts';
import { addKitCounter, type KitCounterSpot } from './kitCounter.ts';
import { spillOver } from './spillOver.ts';

/** How far past a boundary a building keeps the detail it has, so an edge never flickers. */
const SLACK_M = 12;
/** A building this near is built in full in the same frame, however many there are. */
const AT_ONCE_M = 20;
/** The room behind a shop's glass is drawn as built this near the lens, and plain past it. */
const ROOM_NEAR_M = 10;
const ROOM_SLACK_M = 3;
/** Room for this much more than is needed, each time a batch runs out. */
const GROWTH = 1.5;

const STAY = new Matrix4();

/** What only shows, and never stands in the sun: no shadow from it or on it. */
const UNLIT: ReadonlySet<KitKey> = new Set(['glow', 'room', 'glass', 'spill']);

/** One material's buildings: geometry is added as it is built and shown or hidden after. */
class Growing {
  readonly mesh: BatchedMesh;
  private corners: number;
  private indices: number;

  constructor(first: BufferGeometry, instances: number, material: Material) {
    this.corners = first.getAttribute('position').count;
    this.indices = first.index?.count ?? 0;
    this.mesh = new BatchedMesh(instances, this.corners, this.indices, material);
  }

  add(geometry: BufferGeometry): number {
    const corners = geometry.getAttribute('position').count;
    const indices = geometry.index?.count ?? 0;
    if (corners > this.mesh.unusedVertexCount || indices > this.mesh.unusedIndexCount) {
      this.corners = Math.ceil((this.corners + corners) * GROWTH);
      this.indices = Math.ceil((this.indices + indices) * GROWTH);
      this.mesh.setGeometrySize(this.corners, this.indices);
    }
    const id = this.mesh.addInstance(this.mesh.addGeometry(geometry));
    this.mesh.setMatrixAt(id, STAY);
    this.mesh.computeBoundingSphere();
    /* It is copied in. */
    geometry.dispose();
    return id;
  }
}

interface Shown {
  readonly batch: Growing;
  readonly id: number;
}

interface Unit {
  readonly plot: KitPlot;
  readonly counters: readonly KitCounterSpot[];
  readonly half: { readonly x: number; readonly z: number };
  readonly outline: readonly Shown[];
  full: readonly Shown[] | null;
  rooms: { readonly near: Shown; readonly far: Shown } | null;
  level: 'full' | 'outline';
  roomNear: boolean;
}

interface Ground {
  readonly x: number;
  readonly z: number;
}

export class PlotBatches {
  readonly group = new Group();
  private readonly batches = new Map<KitKey, Growing>();
  private readonly units: readonly Unit[];
  private readonly release: (() => void)[] = [];

  constructor(
    plots: readonly KitPlot[],
    counters: readonly KitCounterSpot[],
    private readonly kit: DistrictKit,
    private readonly materials: Readonly<Record<KitKey, Material>>,
    private readonly shadows: boolean,
    /** Without a moving viewer every building is in full from the start. */
    private readonly tiered: boolean,
    /** What lies on the pavement under the windows, to be lit by them (`spillOver.ts`). */
    private readonly lying: BufferGeometry | null = null,
  ) {
    this.group.name = 'kit-street';
    const nearest = counters.map((counter) =>
      plots.reduce<KitPlot | undefined>(
        (best, plot) =>
          best === undefined ||
          Math.hypot(plot.x - counter.x, plot.z - counter.z) <
            Math.hypot(best.x - counter.x, best.z - counter.z)
            ? plot
            : best,
        undefined,
      ),
    );
    this.units = plots.map((plot) => {
      const along = Math.abs(Math.cos(plot.out)) > 0.5;
      return {
        plot,
        counters: counters.filter((_, i) => nearest[i] === plot),
        half: {
          x: (along ? plot.width : plot.depth) / 2,
          z: (along ? plot.depth : plot.width) / 2,
        },
        outline: tiered ? this.built(plot, [], false, plots.length) : [],
        full: null,
        rooms: null,
        level: 'outline',
        roomNear: false,
      };
    });
    if (!tiered) for (const unit of this.units) this.fill(unit);
  }

  /** Puts each building at the detail the player's place asks for, and each room at the lens's. */
  look(viewer: Ground | undefined, lens: Ground): void {
    let built = false;
    for (const unit of this.units) {
      if (this.tiered && viewer !== undefined) {
        const away = this.away(unit, viewer);
        const near = away <= this.kit.budget.nearM + (unit.level === 'full' ? SLACK_M : 0);
        if (near && unit.level === 'outline') {
          if (unit.full === null) {
            if (built && away > AT_ONCE_M) continue;
            built = true;
          }
          this.fill(unit);
        } else if (!near && unit.level === 'full') {
          this.show(unit.full ?? [], false);
          this.show(unit.outline, true);
          if (unit.rooms !== null) this.show([unit.rooms.near, unit.rooms.far], false);
          unit.level = 'outline';
        }
      }
      if (unit.rooms === null || unit.level !== 'full') continue;
      const close = this.away(unit, lens) < ROOM_NEAR_M + (unit.roomNear ? ROOM_SLACK_M : 0);
      if (close === unit.roomNear) continue;
      unit.roomNear = close;
      this.show([unit.rooms.near], close);
      this.show([unit.rooms.far], !close);
    }
  }

  /** Draw calls it can ever ask of one pass. */
  get calls(): number {
    return this.batches.size;
  }

  /** Triangles in what is shown now, whichever way the camera looks. */
  shown(): number {
    let sum = 0;
    for (const { mesh } of this.batches.values()) {
      for (let id = 0; id < mesh.instanceCount; id += 1) {
        if (!mesh.getVisibleAt(id)) continue;
        sum += (mesh.getGeometryRangeAt(mesh.getGeometryIdAt(id))?.count ?? 0) / 3;
      }
    }
    return sum;
  }

  setVisible(key: KitKey, visible: boolean): void {
    const batch = this.batches.get(key);
    if (batch !== undefined) batch.mesh.visible = visible;
  }

  dispose(): void {
    for (const done of this.release) done();
    for (const { mesh } of this.batches.values()) mesh.dispose();
  }

  /** Metres from a building's walls. */
  private away({ plot, half }: Unit, from: Ground): number {
    return Math.hypot(
      Math.max(0, Math.abs(from.x - plot.x) - half.x),
      Math.max(0, Math.abs(from.z - plot.z) - half.z),
    );
  }

  private fill(unit: Unit): void {
    unit.level = 'full';
    this.show(unit.outline, false);
    if (unit.full !== null) {
      this.show(unit.full, true);
      if (unit.rooms !== null) this.show([unit.roomNear ? unit.rooms.near : unit.rooms.far], true);
      return;
    }
    unit.full = this.built(unit.plot, unit.counters, true, this.units.length);
    const levels = kitRoomLevels(unit.plot);
    if (levels === null) return;
    unit.rooms = {
      near: this.put('room', levels.near, this.units.length),
      far: this.put('room', levels.far, this.units.length),
    };
    this.show([unit.rooms.near], unit.roomNear);
    this.show([unit.rooms.far], !unit.roomNear);
  }

  private built(
    plot: KitPlot,
    counters: readonly KitCounterSpot[],
    full: boolean,
    plots: number,
  ): readonly Shown[] {
    const batches = kitBatches();
    addKitBuilding(batches, plot, this.kit, full, false);
    for (const counter of counters) addKitCounter(batches, counter);
    const sheets = this.lying === null ? null : batches.spill.build();
    if (sheets !== null && this.lying !== null) {
      const lit = spillOver(this.lying, sheets);
      batches.spill.addPainted(sheets);
      if (lit !== null) batches.spill.addPainted(lit);
    }
    return KIT_KEYS.flatMap((key) => {
      const geometry = batches[key].build();
      return geometry === null ? [] : [this.put(key, geometry, plots)];
    });
  }

  private put(key: KitKey, geometry: BufferGeometry, plots: number): Shown {
    let batch = this.batches.get(key);
    if (batch === undefined) {
      /* Each building twice: its outline and in full, or its room near and plain. */
      batch = new Growing(geometry, plots * 2, this.materials[key]);
      this.batches.set(key, batch);
      const { mesh } = batch;
      const solid = !UNLIT.has(key) && key !== 'panes' && key !== 'signs';
      mesh.name = `kit-${key}`;
      mesh.castShadow = this.shadows && solid;
      mesh.receiveShadow = this.shadows && !UNLIT.has(key);
      this.group.add(mesh);
      const done = stillCaster(mesh);
      if (done !== undefined) this.release.push(done);
    }
    return { batch, id: batch.add(geometry) };
  }

  private show(pieces: readonly Shown[], visible: boolean): void {
    for (const { batch, id } of pieces) batch.mesh.setVisibleAt(id, visible);
  }
}
