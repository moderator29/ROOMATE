import { expect, it } from 'vitest';
import { Color, MeshStandardMaterial } from 'three';
import { HOMES_TO_ENTER, furnitureModelFor } from '@roomate/content';
import { EVERY_BUILDER } from './everyBuilder.testkit.ts';
import { copyShade, lightShade, setShadesLit } from './litShades.ts';

const warm = ({ emissive: { r, g, b }, emissiveIntensity }: MeshStandardMaterial): boolean =>
  emissiveIntensity > 0.5 && r > g && g > b;

it('warms the shade of every kind of lamp in the evening, and not by day', () => {
  for (const kind of ['lamp', 'floor-lamp', 'table-lamp'] as const) {
    const shade = new MeshStandardMaterial();
    lightShade(kind, [shade]);
    const copy = shade.clone();
    copyShade(shade, copy);
    setShadesLit(1);
    expect(warm(shade), kind).toBe(true);
    expect(warm(copy), kind).toBe(true);
    setShadesLit(0);
    expect(shade.emissiveIntensity).toBe(0);
  }
});

it('lights only the bulb of a model that names one, and nothing on a chair', () => {
  const arm = new MeshStandardMaterial({ name: 'desk_lamp_arm_01' });
  const bulb = new MeshStandardMaterial({ name: 'desk_lamp_arm_01_light' });
  const seat = new MeshStandardMaterial({ name: 'seat' });
  lightShade('lamp', [arm, bulb]);
  lightShade('chair', [seat]);
  setShadesLit(1);
  expect(warm(bulb)).toBe(true);
  expect([warm(arm), warm(seat)]).toEqual([false, false]);
  setShadesLit(0);
});

it('has no cold shade on any lamp, in any home', () => {
  const cold = new Set<string>();
  let lamps = 0;
  for (const home of Object.values(HOMES_TO_ENTER))
    for (const object of home.objects) {
      if (!/lamp/.test(object.kind)) continue;
      lamps += 1;
      const model = furnitureModelFor(object);
      if (model !== undefined) {
        /* A pendant's model has a glow of its own; every other shade comes on with the evening. */
        if (object.kind === 'pendant-lamp') continue;
        const shade = new MeshStandardMaterial();
        lightShade(object.kind, [shade]);
        setShadesLit(1);
        if (!warm(shade)) cold.add(`${object.kind} ${object.id}`);
        setShadesLit(0);
        continue;
      }
      for (const { surface, colour } of EVERY_BUILDER[object.kind](object)) {
        if (surface !== 'glow') continue;
        const { r, g, b } = new Color(colour);
        if (!(r >= g && g > b && r - b > 0.15)) cold.add(`${object.kind} ${colour}`);
      }
    }
  expect(lamps).toBeGreaterThan(0);
  expect([...cold]).toEqual([]);
});
