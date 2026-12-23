/**
 * A lamp that is on has a warm shade.
 *
 * The light a lamp throws is a point in the room (`HomeLamps`), and its own
 * shade stood in it as a cold white drum. Every lamp drawn from a model
 * glows through its shade as the evening comes on: its own picture lit in
 * the bulb's colour, so a dark stand stays dark. The hook-up is there from
 * the first frame and only its strength changes, so dusk builds no shader.
 */

import { Color, MeshStandardMaterial, type Material } from 'three';
import type { ObjectKind } from '@roomate/content';

/** What a warm bulb looks like through linen, and how strongly at full evening. */
const BULB = new Color('#ff9d4d');
const STRENGTH = 0.85;
/** A model that names its bulb or its shade glows there and nowhere else. */
const NAMED = /light|shade|bulb|glow/i;

const LAMPS: ReadonlySet<ObjectKind> = new Set<ObjectKind>(['lamp', 'floor-lamp', 'table-lamp']);

const shades = new Set<MeshStandardMaterial>();
let evening = 0;

function light(material: MeshStandardMaterial): void {
  material.emissive.copy(BULB);
  material.emissiveMap = material.map;
  material.emissiveIntensity = STRENGTH * evening;
  shades.add(material);
  material.addEventListener('dispose', () => shades.delete(material));
}

/** Light the shade of a lamp's model, given all its materials. Anything but a lamp is let be. */
export function lightShade(kind: ObjectKind, materials: readonly Material[]): void {
  if (!LAMPS.has(kind)) return;
  const own = materials.filter((one) => one instanceof MeshStandardMaterial);
  const named = own.filter(({ name }) => NAMED.test(name.replace(/lamp/gi, '')));
  for (const material of named.length > 0 ? named : own) light(material);
}

/** A copy of a lit shade is lit with it. */
export function copyShade(from: Material, to: Material): void {
  if (
    from instanceof MeshStandardMaterial &&
    to instanceof MeshStandardMaterial &&
    shades.has(from)
  )
    light(to);
}

/** How far into the evening it is, 0 to 1. */
export function setShadesLit(share: number): void {
  if (Math.abs(share - evening) < 0.004) return;
  evening = share;
  for (const material of shades) material.emissiveIntensity = STRENGTH * evening;
}
