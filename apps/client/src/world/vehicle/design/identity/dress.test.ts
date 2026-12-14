/** Any model that meets the vehicle contract can be dressed as any maker, and lit. */

import { BoxGeometry, Group, type Material, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { makerById, VEHICLE_MAKERS } from '@roomate/content';
import { setVehicleLamps } from '../lights.ts';
import { dressVehicle } from './dress.ts';
import { signatureMask } from './mask.ts';

/** A stand-in for a sourced model: named materials and the contract's empties. */
function sourced(): { root: Group; body: Mesh; glass: Mesh; odd: Mesh; ind: Mesh } {
  const root = new Group();
  root.name = 'sourced-test';
  const named = (name: string): MeshStandardMaterial => {
    const m = new MeshStandardMaterial();
    m.name = name;
    return m;
  };
  const body = new Mesh(new BoxGeometry(1.8, 0.6, 4.4), named('paint'));
  const glass = new Mesh(new BoxGeometry(1.5, 0.4, 2), named('glass'));
  const odd = new Mesh(new BoxGeometry(0.1, 0.1, 0.1), named('exhaust-soot'));
  const ind = new Mesh(new BoxGeometry(0.05, 0.02, 0.02), named('indicator'));
  ind.position.x = -0.8;
  root.add(body, glass, odd, ind);
  const empty = (
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    back: boolean,
  ): void => {
    const o = new Object3D();
    o.name = name;
    o.position.set(x, y, z);
    o.scale.set(w, h, 1);
    if (back) o.rotation.y = Math.PI;
    root.add(o);
  };
  empty('lamp-head-left', 0.6, 0.7, 2.2, 0.4, 0.1, false);
  empty('lamp-head-right', -0.6, 0.7, 2.2, 0.4, 0.1, false);
  empty('lamp-tail-left', 0.6, 0.85, -2.2, 0.45, 0.09, true);
  empty('lamp-tail-right', -0.6, 0.85, -2.2, 0.45, 0.09, true);
  empty('badge-front', 0, 0.6, 2.2, 0.08, 0.08, false);
  empty('badge-rear', 0, 0.75, -2.2, 0.07, 0.07, true);
  empty('plate-front', 0, 0.35, 2.2, 1, 1, false);
  empty('plate-rear', 0, 0.6, -2.2, 1, 1, true);
  return { root, body, glass, odd, ind };
}

describe('the maker identity kit', () => {
  for (const maker of VEHICLE_MAKERS) {
    it(`dresses a sourced model as ${maker.name}`, () => {
      const { root, body, glass, odd, ind } = sourced();
      const dressed = dressVehicle(root, maker, { detail: 'near' });
      expect(body.material).toBe(dressed.materials.paint);
      expect(glass.material).toBe(dressed.materials.glass);
      expect((odd.material as Material).name).toBe('exhaust-soot');
      expect(ind.material).toBe(dressed.materials.indicatorRight);
      // Four lamps, two badges, two plates.
      expect(dressed.added).toHaveLength(8);
      const slots = new Set<string>();
      root.traverse((o) => {
        if (o instanceof Mesh) slots.add(o.name);
      });
      for (const slot of ['head', 'tail', 'brake', 'indicatorLeft', 'indicatorRight', 'plate']) {
        expect(slots, slot).toContain(slot);
      }
    });
  }

  it('lights a dressed model like a built one', () => {
    const { root } = sourced();
    const dressed = dressVehicle(root, makerById('solenne'), { detail: 'near' });
    const head = dressed.materials.head as MeshStandardMaterial;
    const badge = dressed.materials.badgeLit as MeshStandardMaterial;
    setVehicleLamps(dressed, {
      lights: false,
      brake: false,
      indicator: 'none',
      blinkOn: true,
      reverse: false,
    });
    const off = head.emissiveIntensity;
    const badgeOff = badge.emissiveIntensity;
    setVehicleLamps(dressed, {
      lights: true,
      brake: true,
      indicator: 'left',
      blinkOn: true,
      reverse: false,
    });
    expect(head.emissiveIntensity).toBeGreaterThan(off);
    expect(badge.emissiveIntensity).toBeGreaterThan(badgeOff);
    const left = dressed.materials.indicatorLeft as MeshStandardMaterial;
    const right = dressed.materials.indicatorRight as MeshStandardMaterial;
    expect(left.emissiveIntensity).toBeGreaterThan(right.emissiveIntensity);
  });

  it('keeps a far model to one shape per lamp and no badge', () => {
    const { root } = sourced();
    const dressed = dressVehicle(root, makerById('torvane'), { detail: 'far' });
    expect(dressed.added).toHaveLength(6);
  });

  it('rasterises a signature for a lens with its own UVs', () => {
    for (const maker of VEHICLE_MAKERS) {
      const mask = signatureMask(maker.lights, 'tail', ['tail', 'brake'], 4);
      const data = mask.image.data as Uint8Array;
      let lit = 0;
      for (let i = 0; i < data.length; i += 4) if ((data[i] ?? 0) > 0) lit += 1;
      expect(lit, maker.id).toBeGreaterThan(20);
    }
  });
});
