import { describe, expect, it } from 'vitest';
import { MeshStandardMaterial } from 'three';
import { CarSnowTexels, neverSnowed } from './carSnow.ts';
import { LAMPS_OFF, type DrawnVehicle } from './drawn.ts';

const CAR: DrawnVehicle = { x: 0, z: 0, facing: 0, kindId: 'pickup', colour: '#9e2a22' };

describe('the snow on a car', () => {
  it('lies on one that has stood there and not on one in the traffic', () => {
    const snow = new CarSnowTexels(3);
    const paint = new MeshStandardMaterial();
    snow.layOn(paint);
    expect(paint.userData['roomateCarSnow']).toBe(snow.texture);
    snow.write(1, CAR, 1.75);
    snow.write(2, { ...CAR, lamps: LAMPS_OFF }, 1.5);
    const data = [...(snow.texture.image.data as Float32Array)];
    expect(data.slice(4, 8)).toEqual([1, 1, 1.75, 1]);
    expect(data.slice(8, 12)).toEqual([0, 0, 1.5, 1]);
  });

  it('is sent to the picture when it changes, and not every frame', () => {
    const snow = new CarSnowTexels(1);
    snow.write(0, CAR, 1.75);
    const sent = snow.texture.version;
    for (let frame = 0; frame < 10; frame += 1) snow.write(0, CAR, 1.75);
    expect(snow.texture.version).toBe(sent);
    snow.write(0, { ...CAR, lamps: LAMPS_OFF }, 1.75);
    expect(snow.texture.version).toBeGreaterThan(sent);
  });

  it('never lies on what is told to take none', () => {
    const glass = new MeshStandardMaterial();
    neverSnowed(glass);
    expect(glass.userData['roomateSnow']).toBe(true);
  });
});
