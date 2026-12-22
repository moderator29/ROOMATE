/**
 * The food pilot's second route: ten foods of the first day built in code.
 * Metres, standing on the floor, the printed side towards +z. A little
 * larger than life, as everything a raccoon holds is.
 */

import {
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { blots, dice, fill, mark, paint, type Pen, words } from './paint.ts';
import { pushed, soften, strand, turned, whole } from './shapes.ts';

const INK = '#1b2338';
const CREAM = '#fbf4e4';

const stuff = (look: MeshStandardMaterialParameters): MeshStandardMaterial =>
  new MeshStandardMaterial({ roughness: 0.72, ...look });
const metal = (color = '#d5d8dc'): MeshStandardMaterial =>
  stuff({ color, metalness: 0.62, roughness: 0.3 });

function group(...parts: readonly (Mesh | Group)[]): Group {
  const all = new Group();
  all.add(...parts);
  return all;
}

function at<T extends Mesh | Group>(part: T, x: number, y: number, z: number): T {
  part.position.set(x, y, z);
  return part;
}

/** A tin loaf: domed crust, waisted sides, one end cut to show the crumb. */
function bread(): Group {
  const [long, wide, tall] = [0.27, 0.125, 0.125];
  const crust = paint(512, 512, (g) => {
    const bake = g.createLinearGradient(0, 0, 0, 512);
    bake.addColorStop(0, '#b9742f');
    bake.addColorStop(0.3, '#d08f45');
    bake.addColorStop(0.62, '#e8b873');
    bake.addColorStop(1, '#dba662');
    g.fillStyle = bake;
    g.fillRect(0, 0, 512, 512);
    blots(g, '#7c3f12', 70, 46, 0.3, 3);
    blots(g, '#f0c27c', 90, 30, 0.35, 5);
    blots(g, '#5f2f0d', 260, 4, 0.5, 9);
  });
  const crumb = paint(256, 256, (g) => {
    fill(g, '#f3dcae');
    blots(g, '#fff3d6', 60, 34, 0.6, 2);
    const roll = dice(11);
    for (let i = 0; i < 420; i += 1) {
      g.globalAlpha = 0.18 + roll() * 0.3;
      g.fillStyle = '#c99a58';
      g.beginPath();
      const r = 1 + roll() ** 3 * 6;
      g.ellipse(roll() * 256, roll() * 256, r, r * 0.65, roll() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  });
  const outline = (k: number): Vector2[] => {
    const points: Vector2[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const box = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
      const y = s > 0 ? 0.52 + 0.48 * box(s, 0.8) : 0.52 + 0.52 * box(s, 0.34);
      const swell = s > 0.12 ? 1.07 : 0.93;
      points.push(new Vector2((box(c, 0.42) * wide * swell * k) / 2, (y - 0.5) * tall * k));
    }
    return points;
  };
  const rings = 30;
  const [spots, uvs, faces]: number[][] = [[], [], []];
  for (let r = 0; r <= rings; r += 1) {
    const t = r / rings;
    const end = Math.min(1, (1 - t) / 0.12);
    const k = 0.8 + 0.2 * Math.sqrt(1 - (1 - end) ** 2);
    /* Three slashes opened across the top in the oven. */
    const slash = Math.abs(((t * 4 + 0.15) % 1) - 0.5);
    outline(k).forEach((p, i, all) => {
      const top = Math.max(0, p.y / (tall / 2)) ** 3;
      const cut = Math.exp(-((slash / 0.09) ** 2)) * top * 0.012 * (t > 0.1 && t < 0.92 ? 1 : 0);
      spots?.push((t - 0.5) * long, p.y - cut, p.x);
      uvs?.push(t * 2, (p.y / tall + 0.5) * 0.98 + 0.01);
      if (r < rings && i < all.length - 1) {
        const [a, b] = [r * all.length + i, (r + 1) * all.length + i];
        faces?.push(a, a + 1, b, b, a + 1, b + 1);
      }
    });
  }
  const shell = new BufferGeometry();
  shell.setAttribute('position', new Float32BufferAttribute(spots ?? [], 3));
  shell.setAttribute('uv', new Float32BufferAttribute(uvs ?? [], 2));
  shell.setIndex(faces ?? []);
  shell.computeVertexNormals();
  const loaf = new Mesh(shell, stuff({ map: crust, roughness: 0.62, side: DoubleSide }));
  const cap = (k: number, x: number, material: Material): Mesh => {
    const rim = outline(k);
    const face = new BufferGeometry();
    const flat = [x, 0, 0];
    const flatUv = [0.5, 0.5];
    const turn: number[] = [];
    rim.forEach((p, i) => {
      flat.push(x, p.y, p.x);
      flatUv.push(p.x / wide + 0.5, p.y / tall + 0.5);
      if (i > 0) turn.push(0, i, i + 1);
    });
    face.setAttribute('position', new Float32BufferAttribute(flat, 3));
    face.setAttribute('uv', new Float32BufferAttribute(flatUv, 2));
    face.setIndex(turn);
    face.computeVertexNormals();
    return new Mesh(face, material);
  };
  const crumbLook = stuff({ map: crumb, roughness: 0.95, side: DoubleSide });
  const slice = group(
    cap(0.965, 0.011, crumbLook),
    cap(0.965, -0.011, crumbLook),
    new Mesh(
      pushed(shell.clone(), (p) => {
        p.x = Math.max(-0.011, Math.min(0.011, p.x * 0.5));
      }),
      loaf.material,
    ),
  );
  at(slice, -0.172, 0.053, 0.004).rotation.z = 0.24;
  const body = at(
    group(loaf, cap(1, -long / 2, crumbLook), cap(0.8, long / 2, loaf.material)),
    0,
    tall / 2,
    0,
  );
  const all = group(body, slice);
  all.rotation.y = 0.62;
  return group(all);
}

interface Print {
  readonly front: (g: Pen) => void;
  readonly side: (g: Pen) => void;
  readonly paper: string;
}

/** A gable-topped carton: a box, two slopes, two tucked triangles and a crimped fin. */
function carton(w: number, h: number, roof: number, print: Print, cap: string): Group {
  const front = paint(512, Math.round((512 * h) / w), print.front);
  const side = paint(512, Math.round((512 * h) / w), print.side);
  const look = (map: ReturnType<typeof paint>): MeshStandardMaterial =>
    stuff({ map, roughness: 0.46 });
  const plain = stuff({ color: print.paper, roughness: 0.46, side: DoubleSide });
  const box = new Mesh(new RoundedBoxGeometry(w, h, w, 3, w * 0.035), [
    look(side),
    look(side),
    plain,
    plain,
    look(front),
    look(front),
  ]);
  const [a, inset, top] = [w / 2 - 0.0012, w * 0.3, h + roof];
  const gable = new BufferGeometry();
  const quad = (points: readonly (readonly [number, number, number])[]): number[] => {
    const [p, q, r, s] = points;
    if (p === undefined || q === undefined || r === undefined) return [];
    return s === undefined ? [...p, ...q, ...r] : [...p, ...q, ...r, ...p, ...r, ...s];
  };
  const y = h - 0.002;
  gable.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        ...quad([
          [-a, y, a],
          [a, y, a],
          [a, top, 0.002],
          [-a, top, 0.002],
        ]),
        ...quad([
          [a, y, -a],
          [-a, y, -a],
          [-a, top, -0.002],
          [a, top, -0.002],
        ]),
        ...quad([
          [a, y, a],
          [a, y, -a],
          [a - inset, top - roof * 0.12, 0],
        ]),
        ...quad([
          [-a, y, -a],
          [-a, y, a],
          [-a + inset, top - roof * 0.12, 0],
        ]),
        ...quad([
          [a, y, a],
          [a - inset, top - roof * 0.12, 0],
          [a, top, 0.002],
        ]),
        ...quad([
          [a, y, -a],
          [a, top, -0.002],
          [a - inset, top - roof * 0.12, 0],
        ]),
        ...quad([
          [-a, y, a],
          [-a, top, 0.002],
          [-a + inset, top - roof * 0.12, 0],
        ]),
        ...quad([
          [-a, y, -a],
          [-a + inset, top - roof * 0.12, 0],
          [-a, top, -0.002],
        ]),
      ],
      3,
    ),
  );
  gable.computeVertexNormals();
  const fin = new Mesh(new RoundedBoxGeometry(w - 0.002, w * 0.17, 0.006, 2, 0.002), plain);
  const slope = Math.atan2(roof, a);
  const lid = group(
    turned(
      [
        [0, 0],
        [w * 0.2, 0],
        [w * 0.2, 0.004],
        [w * 0.155, 0.006],
        [w * 0.155, 0.018],
        [0, 0.018],
      ],
      0.0016,
      28,
      stuff({ color: cap, roughness: 0.38 }),
    ),
  );
  at(lid, 0, h + roof * 0.46, a * 0.54).rotation.x = Math.PI / 2 - slope;
  return group(at(box, 0, h / 2, 0), new Mesh(gable, plain), at(fin, 0, top + w * 0.075, 0), lid);
}

function milk(): Group {
  const band = (g: Pen): void => {
    const { width: w, height: h } = g.canvas;
    fill(g, CREAM);
    g.fillStyle = '#2f6fd0';
    g.beginPath();
    g.moveTo(0, h * 0.66);
    g.bezierCurveTo(w * 0.3, h * 0.58, w * 0.6, h * 0.76, w, h * 0.66);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
  };
  const all = carton(
    0.086,
    0.15,
    0.036,
    {
      paper: '#2f6fd0',
      front: (g) => {
        const { width: w, height: h } = g.canvas;
        band(g);
        words(g, 'MILK', w / 2, h * 0.34, 190, INK, w * 0.84);
        words(g, 'Whole. For now.', w / 2, h * 0.47, 48, '#2f6fd0', w * 0.8, 700);
        mark(g, w / 2, h * 0.84, 62, CREAM, '#2f6fd0');
      },
      side: (g) => {
        const { width: w, height: h } = g.canvas;
        band(g);
        ['Label it.', 'They will still', 'drink it.'].forEach((line, i) => {
          words(g, line, w / 2, h * (0.2 + i * 0.09), 50, INK, w * 0.82, 650);
        });
        words(g, '1 litre', w / 2, h * 0.85, 60, CREAM, w * 0.6, 750);
      },
    },
    '#e8483f',
  );
  all.rotation.y = -0.4;
  return group(all);
}

function juice(): Group {
  const glow = stuff({
    color: '#f79a1e',
    roughness: 0.3,
    emissive: '#5c2a00',
    emissiveIntensity: 0.35,
  });
  const shell = new MeshPhysicalMaterial({
    color: '#fff6e6',
    roughness: 0.08,
    transparent: true,
    opacity: 0.24,
    clearcoat: 1,
    depthWrite: false,
  });
  const body: [number, number][] = [
    [0, 0.004],
    [0.036, 0],
    [0.041, 0.008],
    [0.041, 0.04],
    [0.0375, 0.052],
    [0.0375, 0.112],
    [0.041, 0.124],
    [0.039, 0.142],
    [0.02, 0.172],
    [0.0175, 0.19],
  ];
  const inside = body
    .slice(0, 9)
    .map(([r, y]): [number, number] => [Math.max(0, r - 0.0022), Math.max(0.003, y * 0.985)]);
  const label = paint(1024, 256, (g) => {
    fill(g, CREAM);
    g.fillStyle = '#ef7d14';
    g.fillRect(0, 0, 1024, 20);
    g.fillRect(0, 236, 1024, 20);
    for (const x of [256, 768]) {
      words(g, 'ORANGE', x, 104, 92, '#d9560b', 280);
      words(g, 'No bits. We checked.', x, 178, 34, INK, 280, 650);
    }
    for (const x of [0, 512, 1024]) {
      g.fillStyle = '#f79a1e';
      g.beginPath();
      g.arc(x, 128, 66, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = CREAM;
      g.lineWidth = 7;
      for (let i = 0; i < 8; i += 1) {
        g.beginPath();
        g.moveTo(x, 128);
        g.lineTo(x + Math.cos((i * Math.PI) / 4) * 56, 128 + Math.sin((i * Math.PI) / 4) * 56);
        g.stroke();
      }
    }
  });
  const wrap = new Mesh(
    new CylinderGeometry(0.0384, 0.0384, 0.058, 40, 1, true),
    stuff({ map: label, roughness: 0.5 }),
  );
  wrap.rotation.y = Math.PI / 2;
  const cap = turned(
    [
      [0, 0.2075],
      [0.0185, 0.2075],
      [0.0205, 0.204],
      [0.0205, 0.184],
      [0.0175, 0.184],
    ],
    0.0018,
    36,
    stuff({ color: '#2c8a4b', roughness: 0.42 }),
  );
  const all = group(
    turned(inside, 0.006, 40, glow),
    turned(body, 0.006, 40, shell),
    at(wrap, 0, 0.082, 0),
    cap,
  );
  all.scale.setScalar(1.05);
  return group(all);
}

/** Six in a pressed-pulp tray, the lid standing open behind them. */
function eggs(): Group {
  const pulp = paint(256, 256, (g) => {
    fill(g, '#8d99a3');
    blots(g, '#6f7b86', 120, 16, 0.5, 4);
    blots(g, '#b4bec6', 200, 5, 0.6, 8);
  });
  const look = stuff({ map: pulp, roughness: 0.98, side: DoubleSide });
  const [w, d, step] = [0.2, 0.138, 0.062];
  const cup = (x: number, z: number): number => {
    const [u, v] = [((x + 0.093) % step) - step / 2, ((z + step) % step) - step / 2];
    return Math.max(0, 1 - (Math.hypot(u, v) / (step * 0.5)) ** 2);
  };
  const tray = pushed(new PlaneGeometry(w, d, 52, 36).rotateX(-Math.PI / 2), (p) => {
    const edge = Math.max(Math.abs(p.x) / (w / 2), Math.abs(p.z) / (d / 2));
    const post =
      Math.cos(((p.x + 0.093) / step) * Math.PI * 2) * Math.cos((p.z / step) * Math.PI * 2);
    p.y = 0.036 - cup(p.x, p.z) * 0.03 + Math.max(0, post) * 0.012;
    if (edge > 0.95) {
      p.y = edge > 0.985 ? 0.002 : 0.038;
      if (edge > 0.985) [p.x, p.z] = [p.x * 0.93, p.z * 0.93];
    }
  });
  const lid = pushed(whole(new RoundedBoxGeometry(w * 0.99, 0.042, d * 0.98, 5, 0.014)), (p) => {
    if (p.y > 0) [p.x, p.z] = [p.x * 0.9, p.z * 0.88];
  });
  const spots = lid.getAttribute('position');
  lid.setAttribute(
    'uv',
    new Float32BufferAttribute(
      Array.from({ length: spots.count * 2 }, (_, i) =>
        i % 2 === 0 ? spots.getX(i >> 1) * 6 : (spots.getZ(i >> 1) + spots.getY(i >> 1)) * 6,
      ),
      2,
    ),
  );
  const sticker = new Mesh(
    new PlaneGeometry(0.118, 0.07),
    stuff({
      map: paint(512, 304, (g) => {
        fill(g, '#ffc93c');
        words(g, 'SIX EGGS', 256, 118, 104, INK, 440);
        words(g, 'Count them now.', 256, 216, 48, INK, 420, 650);
      }),
    }),
  );
  sticker.rotation.x = -Math.PI / 2;
  const top = group(new Mesh(lid, look), at(sticker, 0, 0.0216, 0));
  const hinge = group(at(top, 0, 0.0, 0.069));
  at(hinge, 0, 0.044, -0.07).rotation.x = -1.92;
  /* Turned over by the hinge, the printed lid faces away; its lining is what shows. */
  const shell = new LatheGeometry(
    Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * Math.PI;
      return new Vector2(Math.sin(a) * 0.0232 * (1 + 0.1 * Math.cos(a)), -Math.cos(a) * 0.0305);
    }),
    24,
  );
  const tints = ['#e2ae83', '#d99c6e', '#ecc19b', '#dca47a', '#e7b78f', '#cf8f62'];
  const laid = tints.map((color, i) => {
    const skin = paint(128, 128, (g) => {
      fill(g, color);
      blots(g, '#a8683c', 60, 2.4, 0.5, 20 + i);
      blots(g, '#fff1dd', 10, 22, 0.25, 40 + i);
    });
    const egg = at(
      new Mesh(shell, stuff({ map: skin, roughness: 0.55 })),
      (Math.floor(i / 2) - 1) * step,
      0.0445,
      (i % 2 === 0 ? 0.5 : -0.5) * step,
    );
    egg.rotation.set(0.12 * ((i % 3) - 1), i, 0.1 * ((i % 2) - 0.5));
    return egg;
  });
  const all = group(new Mesh(tray, look), hinge, ...laid);
  all.rotation.y = 0.42;
  return group(all);
}

function apple(): Group {
  const skin = paint(512, 256, (g) => {
    const tone = g.createLinearGradient(0, 0, 0, 256);
    tone.addColorStop(0, '#d9b23c');
    tone.addColorStop(0.16, '#c93a26');
    tone.addColorStop(0.7, '#b3201f');
    tone.addColorStop(1, '#c98f35');
    g.fillStyle = tone;
    g.fillRect(0, 0, 512, 256);
    const roll = dice(5);
    for (let i = 0; i < 260; i += 1) {
      g.globalAlpha = 0.1 + roll() * 0.2;
      g.strokeStyle = roll() > 0.45 ? '#e8763a' : '#7e0f16';
      g.lineWidth = 1 + roll() * 2.5;
      const x = roll() * 512;
      g.beginPath();
      g.moveTo(x, 14 + roll() * 60);
      g.quadraticCurveTo(x + roll() * 14 - 7, 120, x + roll() * 10 - 5, 150 + roll() * 90);
      g.stroke();
    }
    blots(g, '#f3d9a0', 240, 1.8, 0.8, 6);
  });
  const outline: [number, number][] = [
    [0, 0.012],
    [0.01, 0.006],
    [0.021, 0.0],
    [0.034, 0.012],
    [0.0425, 0.036],
    [0.0435, 0.054],
    [0.036, 0.072],
    [0.022, 0.0785],
    [0.01, 0.073],
    [0.0, 0.063],
  ];
  const smooth = new LatheGeometry(soften(outline, 0.02), 44);
  const flesh = pushed(smooth, (p) => {
    const lobe = Math.cos(Math.atan2(p.z, p.x) * 5);
    const low = 1 - p.y / 0.08;
    const k = 1 + lobe * 0.02 * (0.35 + low);
    p.set(p.x * k, p.y + lobe * 0.0022 * (Math.abs(low - 0.5) * 2), p.z * k * 0.97);
  });
  const body = new Mesh(
    flesh,
    new MeshPhysicalMaterial({
      map: skin,
      roughness: 0.34,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
    }),
  );
  const stem = strand(
    [
      [0, 0.058, 0],
      [0.001, 0.074, 0],
      [0.006, 0.09, 0.002],
    ],
    0.0017,
    8,
    stuff({ color: '#5a3a1c' }),
  );
  const leaf = pushed(new PlaneGeometry(0.036, 0.018, 8, 4).rotateX(-Math.PI / 2), (p) => {
    const t = p.x / 0.036 + 0.5;
    p.z *= Math.sin(t * Math.PI) ** 0.8 * (1 - 0.3 * t);
    p.y = Math.sin(t * 2.4) * 0.008 + Math.abs(p.z) * 0.45;
  });
  const green = at(
    new Mesh(leaf, stuff({ color: '#4c8a35', side: DoubleSide, roughness: 0.6 })),
    0.022,
    0.08,
    0.003,
  );
  green.rotation.y = -0.35;
  const all = group(body, stem, green);
  all.scale.setScalar(1.15);
  all.rotation.y = 0.4;
  return group(all);
}

/** A paper cup of noodles with its foil lid peeled halfway. */
function noodles(): Group {
  const wrap = paint(1024, 384, (g) => {
    fill(g, '#d8382b');
    g.fillStyle = CREAM;
    g.fillRect(0, 300, 1024, 84);
    g.fillStyle = '#ffc93c';
    g.fillRect(0, 288, 1024, 16);
    for (const x of [256, 768]) {
      words(g, 'LONG PULL', x, 112, 100, CREAM, 300);
      words(g, 'Hot noodles', x, 200, 52, '#ffd86b', 270, 700);
      words(g, 'Three minutes. Allegedly.', x, 342, 32, INK, 290, 650);
    }
    for (const x of [0, 512, 1024]) mark(g, x, 150, 62, INK, CREAM);
  });
  const [foot, lip, h] = [0.034, 0.048, 0.104];
  const wall = new Mesh(
    new CylinderGeometry(lip, foot, h, 44, 1, true),
    stuff({ map: wrap, roughness: 0.5 }),
  );
  wall.rotation.y = Math.PI / 2;
  const inner = new Mesh(
    new CylinderGeometry(lip - 0.0015, foot, h, 44, 1, true),
    stuff({ color: '#f4efe4', side: DoubleSide }),
  );
  const rim = at(
    new Mesh(
      new TorusGeometry(lip, 0.0022, 8, 44).rotateX(Math.PI / 2),
      stuff({ color: CREAM, roughness: 0.5 }),
    ),
    0,
    h,
    0,
  );
  const soup = at(
    new Mesh(
      new CircleGeometry(lip - 0.004, 36).rotateX(-Math.PI / 2),
      stuff({ color: '#b5651f', roughness: 0.16 }),
    ),
    0,
    h - 0.015,
    0,
  );
  const dough = stuff({ color: '#f1c766', roughness: 0.42 });
  const roll = dice(21);
  const tangle = Array.from({ length: 13 }, (_, i) => {
    const [r, a] = [0.01 + roll() * 0.022, roll() * 6.28];
    const points = Array.from({ length: 6 }, (__, k): [number, number, number] => {
      const t = a + k * (0.85 + roll() * 0.4);
      const near = r * (0.75 + roll() * 0.5);
      return [
        Math.cos(t) * near,
        h - 0.014 + Math.sin(k * 1.3 + i) * 0.004 + i * 0.0006,
        Math.sin(t) * near + 0.004,
      ];
    });
    return strand(points, 0.0024, 26, dough, 6);
  });
  const chop = (color: string, x: number, z: number): Mesh => {
    const ring = at(
      new Mesh(new TorusGeometry(0.0042, 0.0013, 5, 12), stuff({ color })),
      x,
      h - 0.004,
      z,
    );
    ring.rotation.set(1.3, 0.3, x * 60);
    return ring;
  };
  const foil = pushed(
    new CircleGeometry(lip + 0.003, 40, 0, Math.PI * 2).rotateX(-Math.PI / 2),
    (p) => {
      /* Stuck down at the back, rolled up and over from the middle. */
      const past = p.z + 0.006;
      if (past > 0) {
        const [bend, r] = [past / 0.02, 0.02];
        p.set(
          p.x,
          Math.sin(Math.min(bend, 2.3)) * 0 +
            (1 - Math.cos(Math.min(bend, 2.5))) * r +
            Math.max(0, bend - 2.5) * 0.006,
          -0.006 + Math.sin(Math.min(bend, 2.5)) * r - Math.max(0, bend - 2.5) * 0.016,
        );
      }
    },
  );
  const lid = at(
    new Mesh(foil, stuff({ color: '#e9ecee', metalness: 0.25, roughness: 0.34, side: DoubleSide })),
    0,
    h + 0.0022,
    0,
  );
  const base = at(
    new Mesh(new CircleGeometry(foot, 32).rotateX(Math.PI / 2), stuff({ color: CREAM })),
    0,
    0.001,
    0,
  );
  return group(
    at(group(wall, inner), 0, h / 2, 0),
    rim,
    soup,
    ...tangle,
    chop('#4f9a3c', 0.016, 0.022),
    chop('#6db04e', -0.018, 0.016),
    chop('#4f9a3c', 0.002, 0.031),
    lid,
    base,
  );
}

/** A ribbed food tin with a paper label and a ring to pull. */
function tin(): Group {
  const label = paint(1024, 400, (g) => {
    fill(g, '#1f7f78');
    g.fillStyle = CREAM;
    g.fillRect(0, 0, 1024, 26);
    g.fillRect(0, 374, 1024, 26);
    for (const x of [256, 768]) {
      g.fillStyle = CREAM;
      g.beginPath();
      g.ellipse(x, 160, 190, 112, 0, 0, Math.PI * 2);
      g.fill();
      words(g, 'BEANS', x, 148, 118, '#c9432c', 320);
      words(g, 'Again.', x, 226, 44, INK, 200, 700);
      const roll = dice(x);
      for (let i = 0; i < 15; i += 1) {
        g.save();
        g.translate(x - 168 + i * 24, 318 + (roll() - 0.5) * 26);
        g.rotate(roll() * 3);
        g.fillStyle = i % 2 === 0 ? '#e0733a' : '#c95526';
        g.beginPath();
        g.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,240,215,.6)';
        g.beginPath();
        g.ellipse(-6, -4, 6, 3, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
  });
  const [r, h] = [0.0425, 0.112];
  const can: [number, number][] = [
    [0, 0.0035],
    [r - 0.004, 0.0035],
    [r - 0.002, 0],
    [r + 0.0012, 0],
    [r + 0.0012, 0.0045],
    [r - 0.001, 0.007],
    [r - 0.001, h - 0.007],
    [r + 0.0012, h - 0.0045],
    [r + 0.0012, h],
    [r - 0.002, h],
    [r - 0.004, h - 0.0045],
    [r - 0.009, h - 0.0045],
    [r - 0.011, h - 0.0035],
    [0, h - 0.0035],
  ];
  const wrap = new CylinderGeometry(r + 0.0002, r + 0.0002, h - 0.017, 44, 1, true);
  const paper = new Mesh(wrap, stuff({ map: label, roughness: 0.56 }));
  at(paper, 0, h / 2, 0).rotation.y = Math.PI / 2;
  const steel = metal();
  const ring = at(
    new Mesh(new TorusGeometry(0.0088, 0.0014, 6, 24).rotateX(Math.PI / 2), steel),
    0,
    h - 0.0012,
    0.013,
  );
  ring.rotation.x = -0.1;
  const tab = at(
    new Mesh(new RoundedBoxGeometry(0.008, 0.0016, 0.014, 2, 0.0007), steel),
    0,
    h - 0.002,
    0,
  );
  return group(turned(can, 0.0012, 44, steel), paper, ring, tab);
}

/** Jam: a shouldered jar, a cloth-look lid, a small honest label. */
function jar(): Group {
  const body: [number, number][] = [
    [0, 0.003],
    [0.033, 0],
    [0.0395, 0.006],
    [0.0405, 0.016],
    [0.0405, 0.07],
    [0.037, 0.083],
    [0.0315, 0.088],
    [0.0315, 0.097],
  ];
  const jam = body
    .slice(0, 7)
    .map(([r, y]): [number, number] => [Math.max(0, r - 0.003), 0.004 + y * 0.93]);
  jam.push([0, 0.0855]);
  const glass = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.05,
    transparent: true,
    opacity: 0.2,
    clearcoat: 1,
    depthWrite: false,
  });
  const fruit = paint(512, 256, (g) => {
    fill(g, '#9c1230');
    blots(g, '#d6284a', 70, 34, 0.55, 3);
    blots(g, '#5f0519', 60, 28, 0.6, 4);
    blots(g, '#ffd9a0', 150, 2.2, 0.9, 5);
  });
  const cloth = paint(256, 256, (g) => {
    fill(g, '#fbf4e4');
    g.fillStyle = 'rgba(200,48,52,.55)';
    for (let i = 0; i < 8; i += 1) {
      g.fillRect(i * 32, 0, 16, 256);
      g.fillRect(0, i * 32, 256, 16);
    }
  });
  const lidLook = stuff({ map: cloth, roughness: 0.4, metalness: 0.1 });
  const top = new CircleGeometry(0.034, 40).rotateX(-Math.PI / 2);
  const side = new CylinderGeometry(0.0352, 0.0352, 0.013, 44, 1, true);
  const wide = side.getAttribute('uv');
  for (let i = 0; i < wide.count; i += 1) wide.setXY(i, wide.getX(i) * 3, wide.getY(i) * 0.18);
  cloth.wrapS = 1000;
  cloth.wrapT = 1000;
  const bead = new Mesh(
    new TorusGeometry(0.034, 0.0015, 8, 44).rotateX(Math.PI / 2),
    stuff({ color: '#d98a86', roughness: 0.4 }),
  );
  const label = paint(512, 288, (g) => {
    fill(g, '#f6ead0');
    g.strokeStyle = '#9c1230';
    g.lineWidth = 8;
    g.strokeRect(16, 16, 480, 256);
    words(g, 'JAM', 256, 116, 134, '#9c1230', 400);
    words(g, 'Strawberry. Mine.', 256, 214, 48, INK, 420, 700);
  });
  const patch = new Mesh(
    new CylinderGeometry(0.0409, 0.0409, 0.042, 24, 1, true, -0.72, 1.44),
    stuff({ map: label, roughness: 0.8 }),
  );
  return group(
    turned(jam, 0.004, 40, stuff({ map: fruit, roughness: 0.26 })),
    turned(body, 0.004, 44, glass),
    at(patch, 0, 0.041, 0),
    at(new Mesh(top, lidLook), 0, 0.1105, 0),
    at(new Mesh(side, lidLook), 0, 0.1035, 0),
    at(bead, 0, 0.1097, 0),
  );
}

function cereal(): Group {
  const [w, h, d] = [0.17, 0.24, 0.056];
  const loops = (
    g: Pen,
    x: number,
    y: number,
    many: number,
    spread: number,
    seed: number,
  ): void => {
    const roll = dice(seed);
    for (let i = 0; i < many; i += 1) {
      const [a, r] = [roll() * 6.28, Math.sqrt(roll()) * spread];
      const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.42];
      g.lineWidth = 13;
      g.strokeStyle = '#a8601c';
      g.beginPath();
      g.ellipse(px, py + 4, 19, 15, 0, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = ['#e9a23b', '#f0b95a', '#d98a2b'][i % 3] ?? '#e9a23b';
      g.beginPath();
      g.ellipse(px, py, 19, 15, 0, 0, Math.PI * 2);
      g.stroke();
    }
  };
  const front = paint(768, 1084, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 1084);
    sky.addColorStop(0, '#ffb92e');
    sky.addColorStop(1, '#ff8a1f');
    g.fillStyle = sky;
    g.fillRect(0, 0, 768, 1084);
    g.save();
    g.translate(384, 640);
    g.fillStyle = 'rgba(255,240,200,.28)';
    for (let i = 0; i < 16; i += 2) {
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 900, (i * Math.PI) / 8, ((i + 1) * Math.PI) / 8);
      g.fill();
    }
    g.restore();
    g.save();
    g.translate(384, 190);
    g.rotate(-0.05);
    words(g, 'BIN LOOPS', 5, 8, 178, '#8c2f0a', 690, 900);
    words(g, 'BIN LOOPS', 0, 0, 178, CREAM, 690, 900);
    g.restore();
    words(g, 'Round. Crunchy. Not from a bin.', 384, 316, 44, INK, 660, 750);
    mark(g, 384, 530, 158, INK, CREAM);
    g.fillStyle = '#2f6fd0';
    g.beginPath();
    g.ellipse(384, 790, 300, 96, 0, 0, Math.PI * 2);
    g.moveTo(684, 790);
    g.bezierCurveTo(660, 1010, 520, 1050, 384, 1050);
    g.bezierCurveTo(248, 1050, 108, 1010, 84, 790);
    g.fill();
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.ellipse(384, 790, 272, 78, 0, 0, Math.PI * 2);
    g.fill();
    loops(g, 384, 782, 62, 236, 13);
    g.strokeStyle = 'rgba(255,255,255,.4)';
    g.lineWidth = 12;
    g.beginPath();
    g.arc(384, 800, 262, 2.4, 2.95);
    g.stroke();
  });
  const side = paint(256, 1084, (g) => {
    fill(g, '#e8641a');
    g.fillStyle = CREAM;
    g.fillRect(28, 420, 200, 560);
    words(g, 'What is in it', 128, 456, 28, INK, 180, 800);
    g.fillStyle = INK;
    [150, 118, 164, 96, 140, 172, 110, 132, 88, 156].forEach((wide, i) => {
      g.globalAlpha = 0.72;
      g.fillRect(44, 500 + i * 44, wide, 9);
    });
    g.globalAlpha = 1;
    g.save();
    g.translate(128, 210);
    g.rotate(-Math.PI / 2);
    words(g, 'BIN LOOPS', 0, 0, 76, CREAM, 360, 900);
    g.restore();
  });
  const card = (map: ReturnType<typeof paint>): MeshStandardMaterial =>
    stuff({ map, roughness: 0.5 });
  const flap = stuff({ color: '#f39a2a', roughness: 0.55 });
  const box = new Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.0028), [
    card(side),
    card(side),
    flap,
    flap,
    card(front),
    card(front),
  ]);
  const seam = at(
    new Mesh(
      new RoundedBoxGeometry(w * 0.985, 0.0018, d * 0.5, 1, 0.0006),
      stuff({ color: '#ffb23c', roughness: 0.55 }),
    ),
    0,
    h + 0.0006,
    d * 0.23,
  );
  const all = group(at(box, 0, h / 2, 0), seam);
  all.rotation.y = -0.42;
  return group(all);
}

/** The folded pail every takeaway comes home in, with its wire. */
function takeaway(): Group {
  const [foot, lip, h] = [0.034, 0.05, 0.088];
  const panel = paint(512, 512, (g) => {
    fill(g, '#fbf7ee');
    blots(g, '#e9dfca', 40, 60, 0.5, 6);
    g.fillStyle = '#c9322c';
    g.fillRect(0, 462, 512, 50);
    mark(g, 256, 200, 92, '#c9322c', '#fbf7ee');
    words(g, 'LONG PULL', 256, 348, 78, '#c9322c', 330, 900);
    words(g, 'Still warm', 256, 412, 36, INK, 300, 700);
  });
  const blank = paint(256, 256, (g) => {
    fill(g, '#f7f1e4');
    blots(g, '#e2d7c0', 30, 40, 0.6, 9);
    g.fillStyle = '#c9322c';
    g.fillRect(0, 231, 256, 25);
  });
  const card = (map: ReturnType<typeof paint>): MeshStandardMaterial =>
    stuff({ map, roughness: 0.62, side: DoubleSide });
  const top = stuff({ color: '#f7f1e4', roughness: 0.66, side: DoubleSide });
  const shape = pushed(new RoundedBoxGeometry(1, h, 1, 3, 0.006), (p) => {
    const t = p.y / h + 0.5;
    const half = foot + (lip - foot) * t;
    /* The rounding is made for a box a metre wide: keep it to the true corner. */
    const pull = (v: number): number => Math.sign(v) * (Math.abs(v) - 0.5 + half);
    p.set(
      Math.abs(p.x) > 0.4 ? pull(p.x) : p.x * half * 2,
      p.y,
      Math.abs(p.z) > 0.4 ? pull(p.z) : p.z * half * 2,
    );
  });
  const pail = at(
    new Mesh(shape, [card(blank), card(blank), top, top, card(panel), card(panel)]),
    0,
    h / 2,
    0,
  );
  const flap = (deep: number, tilt: number, turn: number, lift: number): Group => {
    const leaf = pushed(
      new PlaneGeometry(lip * 1.94, deep, 12, 6).rotateX(-Math.PI / 2).translate(0, 0, -deep / 2),
      (p) => {
        const t = -p.z / deep;
        p.x *= 1 - 0.32 * t ** 2;
        p.y += Math.sin(t * Math.PI) * 0.0015;
      },
    );
    const hinge = at(group(new Mesh(leaf, top)), 0, 0, lip - 0.0015);
    hinge.rotation.x = tilt;
    const all = at(group(hinge), 0, h + lift, 0);
    all.rotation.y = turn;
    return all;
  };
  const wire = metal('#c3c7cc');
  const handle = strand(
    [
      [-lip - 0.002, h * 0.86, 0],
      [-lip * 1.02, h * 1.25, 0.004],
      [-lip * 0.62, h * 1.72, 0.012],
      [0, h * 1.86, 0.016],
      [lip * 0.62, h * 1.72, 0.012],
      [lip * 1.02, h * 1.25, 0.004],
      [lip + 0.002, h * 0.86, 0],
    ],
    0.0013,
    40,
    wire,
    7,
  );
  const pin = (side: number): Mesh => {
    const dot = at(
      new Mesh(new SphereGeometry(0.0032, 12, 8), wire),
      side * (lip - 0.002),
      h * 0.86,
      0,
    );
    dot.scale.x = 0.5;
    return dot;
  };
  const all = group(
    pail,
    flap(0.05, 0.2, Math.PI / 2, 0),
    flap(0.05, 0.2, -Math.PI / 2, 0.0005),
    flap(0.074, 0.26, Math.PI, 0.001),
    flap(0.062, 0.3, 0, 0.002),
    handle,
    pin(-1),
    pin(1),
  );
  all.scale.setScalar(1.12);
  all.rotation.y = 0.5;
  return group(all);
}

/** A bowl of the loops, milk up to the brim and one spoon. */
function bowl(): Group {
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
  const dish = turned(
    [...inside, ...outside],
    0.004,
    56,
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
  const steel = metal();
  const handle = strand(
    [
      [0.034, 0.044, -0.012],
      [0.062, 0.064, -0.026],
      [0.098, 0.083, -0.044],
      [0.118, 0.087, -0.054],
    ],
    0.0028,
    18,
    steel,
    8,
  );
  const scoop = at(new Mesh(new SphereGeometry(0.013, 20, 12), steel), 0.028, 0.041, -0.009);
  scoop.scale.set(1.35, 0.4, 0.9);
  return group(dish, rim, pool, ...loops, handle, scoop);
}

export const MADE = {
  bread,
  milk,
  eggs,
  apple,
  noodles,
  tin,
  jar,
  cereal,
  juice,
  takeaway,
  bowl,
} as const;
