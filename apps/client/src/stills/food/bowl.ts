/** A bowl of cereal for the website's hidden find. The shop sells no cereal, so it is no prop. */

import {
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { dice, strand, turned } from '../../scene/props/food/form.ts';

const CREAM = '#fbf4e4';
const stuff = (look: MeshStandardMaterialParameters): MeshStandardMaterial =>
  new MeshStandardMaterial({ roughness: 0.72, ...look });

function at(part: Mesh, x: number, y: number, z: number): Mesh {
  part.position.set(x, y, z);
  return part;
}

export function bowl(): Group {
  const inside: [number, number][] = [
    [0, 0.006],
    [0.034, 0.008],
    [0.058, 0.026],
    [0.071, 0.052],
  ];
  const outside: [number, number][] = [
    [0.0735, 0.0535],
    [0.076, 0.051],
    [0.063, 0.022],
    [0.04, 0.005],
    [0.036, 0],
    [0.032, 0],
    [0.03, 0.003],
    [0, 0.003],
  ];
  const dish = new Mesh(
    turned([...inside, ...outside], 56),
    stuff({ color: '#2f6fd0', roughness: 0.28, side: DoubleSide }),
  );
  const rim = at(
    new Mesh(
      new TorusGeometry(0.0735, 0.0018, 8, 56).rotateX(Math.PI / 2),
      stuff({ color: CREAM, roughness: 0.3 }),
    ),
    0,
    0.053,
    0,
  );
  const pool = at(
    new Mesh(
      new CircleGeometry(0.0665, 48).rotateX(-Math.PI / 2),
      stuff({ color: '#fffaf0', roughness: 0.2 }),
    ),
    0,
    0.043,
    0,
  );
  const roll = dice(17);
  const tones = ['#e9a23b', '#f0b95a', '#d98a2b'].map((color) => stuff({ color, roughness: 0.8 }));
  const ring = new TorusGeometry(0.0066, 0.0031, 8, 16).rotateX(Math.PI / 2);
  const loops = Array.from({ length: 46 }, (_, i) => {
    const [a, r] = [i * 2.4, Math.sqrt((i + 0.5) / 46) * 0.056];
    const loop = at(
      new Mesh(ring, tones[i % 3]),
      Math.cos(a) * r,
      0.044 + (roll() * 0.006 * (56 - r * 1000)) / 56,
      Math.sin(a) * r,
    );
    loop.rotation.set((roll() - 0.5) * 0.8, 0, (roll() - 0.5) * 0.8);
    return loop;
  });
  const steel = stuff({ color: '#d5d8dc', metalness: 0.62, roughness: 0.3 });
  const handle = new Mesh(
    strand(
      [
        [0.034, 0.044, -0.012],
        [0.062, 0.064, -0.026],
        [0.098, 0.083, -0.044],
        [0.118, 0.087, -0.054],
      ],
      0.0028,
      18,
      8,
    ),
    steel,
  );
  const scoop = at(new Mesh(new SphereGeometry(0.013, 20, 12), steel), 0.028, 0.041, -0.009);
  scoop.scale.set(1.35, 0.4, 0.9);
  return new Group().add(dish, rim, pool, ...loops, handle, scoop);
}
