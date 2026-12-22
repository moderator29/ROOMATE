/**
 * The snow lying on each car of a batch, handed to the weather
 * (`winter/snowCover.ts`) as one texel an instance: how much on the roof, how
 * much on the bonnet, and the car's height. How much is `snowOnCar`'s to say.
 */

import { DataTexture, FloatType, RGBAFormat, type BufferGeometry, type Material } from 'three';
import { snowOnCar } from '@roomate/world';
import type { DrawnVehicle } from './drawn.ts';

/** The last amount is kept until it is out by this much: nobody sees less, and an upload is not free. */
const STEP = 0.04;

export class CarSnowTexels {
  readonly texture: DataTexture;
  private readonly data: Float32Array;

  constructor(instances: number) {
    this.data = new Float32Array(instances * 4);
    this.texture = new DataTexture(this.data, instances, 1, RGBAFormat, FloatType);
  }

  /** The paint this snow lies on. Everything else of the car says it takes none. */
  layOn(paint: Material): void {
    paint.userData['roomateCarSnow'] = this.texture;
  }

  /** A car with its lamps left out has always stood there; one with lamps is being driven. */
  write(instance: number, vehicle: DrawnVehicle, heightM: number): void {
    const { roof, bonnet } = snowOnCar({
      state: vehicle.lamps === undefined ? 'parked' : 'driven',
      seconds: Number.POSITIVE_INFINITY,
      underCover: false,
    });
    const at = instance * 4;
    const near = (offset: number, value: number): boolean =>
      Math.abs((this.data[at + offset] ?? 0) - value) < STEP;
    if (near(0, roof) && near(1, bonnet) && near(2, heightM)) return;
    this.data.set([roof, bonnet, heightM, 1], at);
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

/** Glass, lamps, wheels, trim, cabins and whoever sits in them: the snow finds none of it. */
export function neverSnowed(...materials: readonly Material[]): void {
  for (const material of materials) material.userData['roomateSnow'] = true;
}

/** How high a geometry reaches, metres. */
export function topOf(geometry: BufferGeometry): number {
  geometry.computeBoundingBox();
  return geometry.boundingBox?.max.y ?? 0;
}
