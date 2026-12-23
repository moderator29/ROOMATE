/**
 * The street kit, drawn: trees in pits, benches with their bins, cycle
 * hoops, utility cabinets, hydrants, bollards at the crossings and speed
 * signs, every one on the furniture line (`furnish.ts`).
 *
 * Each piece is a few parts, merged with every other part of the same
 * material, so a whole district's furniture and lamps are about nine draw
 * calls, the same for one street or twenty.
 * Real sizes (`STREET_KIT`), plain modern street hardware: dark steel,
 * timber slats, cast-iron tree grates. Trees are Lane 28's to replace; the
 * young tree here stands in its pit until then.
 */

import { useEffect, useMemo } from 'react';
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CanvasTexture,
  CylinderGeometry,
  IcosahedronGeometry,
  type Material,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { ROAD_CLASSES, STREET_KIT as K } from '@roomate/content';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { LevelTileBatch } from '../../render/LevelTileBatch.tsx';
import type { LevelTile } from '../../render/levelTiles.ts';
import type { StreetPiece, StreetPieceKind } from './furnish.ts';
import { BENCH_SLAT, benchPieces, benchSnow } from './streetBench.ts';
import { signPlates } from './streetSign.ts';
import { bareTree } from './streetTree.ts';
import { winterAsked } from '../winter/season.ts';
import { hash2 } from '../districts/noise.ts';
import type { StreetlightSpot } from './streetlights.ts';
import { roadMaterials } from './roadMaterials.ts';
import { libraryParameters } from '../../scene/materials/sharedMaterial.ts';

export interface Part {
  readonly geometry: BufferGeometry;
  /** Its outline for a few strides off, where `PLAIN` does not know the shape. */
  readonly plain?: BufferGeometry;
  /** Under a hand's breadth across: not drawn down the street. */
  readonly small?: true;
  readonly material: Material;
  /** A colour per vertex, for the shared painted and foliage materials. */
  readonly colour?: string;
  /** Local placement: x along the kerb, y up from the footway, z towards the road. */
  readonly local: Matrix4;
}

const m4 = (
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
  rotY = 0,
  rotX = 0,
  rotZ = 0,
): Matrix4 =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion()
      .setFromAxisAngle(new Vector3(0, 1, 0), rotY)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rotX))
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rotZ)),
    new Vector3(sx, sy, sz),
  );

const BOX = new BoxGeometry(1, 1, 1);
const CYL = new CylinderGeometry(1, 1, 1, 14);
/* Posts a few centimetres thick, foot in the ground and top out of sight: eight sides, no ends. */
const POST = new CylinderGeometry(1, 1, 1, 8, 1, true);
const RING = new CylinderGeometry(1, 1, 1, 10, 1, true);
const BOLLARD = new CylinderGeometry(1, 1, 1, 10);
const BLOB = new IcosahedronGeometry(1, 1);
/*
 * A litter bin's body: a square that widens a little to the top, unit
 * half-width at the top. Square on purpose: a round bin with snow on its lid
 * read as a capsule raccoon on the pavement (15 December).
 */
const BIN = new CylinderGeometry(Math.SQRT2, Math.SQRT2 * 0.86, 1, 4, 1).rotateY(Math.PI / 4);
/* The lamp column's turned parts, and the lantern's dished hood. */
const COLUMN_FOOT = new CylinderGeometry(0.86, 1, 1, 10);
const COLUMN_BASE = new CylinderGeometry(0.62, 1, 1, 10, 1, true);
const HOOD = new SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
/* A box with its edges eased, a metre each way; and a bench slat a metre long. */
const SOFT = new RoundedBoxGeometry(1, 1, 1, 1, 0.12);
const SLAT = new RoundedBoxGeometry(1, BENCH_SLAT.thick, BENCH_SLAT.wide, 1, 0.012);
const HOOP = new TorusGeometry(K.hoops.radius, K.hoops.tube, 5, 12, Math.PI);

/** The street's tree out of leaf (`streetTree.ts`). */
const PLATES = signPlates(K.sign.clearM, 28);
const BARE = { near: bareTree('near'), far: bareTree('far') };

/** What stands for a shape once the camera is a few strides off: its outline, without the bevels. */
const PLAIN: ReadonlyMap<BufferGeometry, BufferGeometry> = new Map<BufferGeometry, BufferGeometry>([
  [BARE.near.bark, BARE.far.bark],
  [BARE.near.snow, BARE.far.snow],
  [SOFT, BOX],
  [PLATES, signPlates(K.sign.clearM, 14)],
  [SLAT, new BoxGeometry(1, BENCH_SLAT.thick, BENCH_SLAT.wide)],
  [CYL, new CylinderGeometry(1, 1, 1, 7)],
  [POST, new CylinderGeometry(1, 1, 1, 5, 1, true)],
  [BOLLARD, new CylinderGeometry(1, 1, 1, 6)],
  [RING, new CylinderGeometry(1, 1, 1, 6, 1, true)],
  [COLUMN_FOOT, new CylinderGeometry(0.86, 1, 1, 6)],
  [COLUMN_BASE, new CylinderGeometry(0.62, 1, 1, 6, 1, true)],
  [HOOD, new SphereGeometry(1, 7, 2, 0, Math.PI * 2, 0, Math.PI / 2)],
  [HOOP, new TorusGeometry(K.hoops.radius, K.hoops.tube, 3, 6, Math.PI)],
]);
/** Pieces are gathered in squares this far across, small enough that few are near at once. */
const LEVEL_TILE_M = 12;

const steel = new MeshStandardMaterial(libraryParameters('black-steel'));
/** The kit's shared steel and painted materials, for parts merged in from elsewhere. */
export const KIT_STEEL: Material = steel;
/*
 * Everything painted or natural shares two materials and carries its own
 * colour per vertex: one draw call for timber, cabinets, bands, bark and
 * housings, one for foliage.
 */
const painted = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.15 });
const foliage = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
export const KIT_PAINTED: Material = painted;
const tint = (material: Material, colour: string): { material: Material; colour: string } => ({
  material,
  colour,
});
const timber = tint(painted, '#8b6a48');
const cabinetPaint = tint(painted, '#5b665f');
const cabinetDoor = tint(painted, '#697569');
const binPaint = tint(painted, '#2f4a3b');
const binRib = tint(painted, '#3a5a49');
const mouth = tint(painted, '#141615');
const band = tint(painted, '#e8e6dc');
const bark = tint(painted, '#4d3d30');
const lying = tint(painted, '#eef2f6');
const leaves = tint(foliage, '#4f7a3a');
const leavesDeep = tint(foliage, '#3f6a31');

/** A round speed sign: a ring and a numeral, the one sign the kit carries words-free. */
function speedFace(kmh: number): MeshStandardMaterial {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#f2f1ec';
    g.fillRect(0, 0, size, size);
    g.strokeStyle = '#c4302b';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - 9, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#1b1c1e';
    g.font = `bold ${kmh >= 100 ? 40 : 54}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(kmh), size / 2, size / 2 + 3);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map: t, roughness: 0.4 });
}

function partsOf(kind: StreetPieceKind, sign: Material | null, winter: boolean): readonly Part[] {
  switch (kind) {
    case 'tree': {
      const t = K.tree;
      if (winter)
        return [
          {
            geometry: BOX,
            material: roadMaterials().grate,
            local: m4(0, 0.006, -K.treePit.inM, K.treePit.size, 0.012, K.treePit.deep),
          },
          { geometry: BARE.near.bark, ...bark, local: m4(0, 0, 0, 1, 1, 1) },
          { geometry: BARE.near.snow, ...lying, local: m4(0, 0, 0, 1, 1, 1) },
        ];
      return [
        {
          geometry: BOX,
          material: roadMaterials().grate,
          local: m4(0, 0.006, -K.treePit.inM, K.treePit.size, 0.012, K.treePit.deep),
        },
        {
          geometry: POST,
          ...bark,
          local: m4(0, t.trunkHeight / 2, 0, t.trunkRadius, t.trunkHeight, t.trunkRadius),
        },
        {
          geometry: BLOB,
          ...leaves,
          local: m4(0, t.crownHeight, 0, t.crown * 0.62, t.crown * 0.55, t.crown * 0.62),
        },
        {
          geometry: BLOB,
          ...leavesDeep,
          local: m4(0.55, t.crownHeight - 0.5, 0.3, t.crown * 0.45, t.crown * 0.4, t.crown * 0.45),
        },
        {
          geometry: BLOB,
          ...leaves,
          local: m4(
            -0.5,
            t.crownHeight - 0.35,
            -0.35,
            t.crown * 0.42,
            t.crown * 0.4,
            t.crown * 0.42,
          ),
        },
        {
          geometry: BLOB,
          ...leavesDeep,
          local: m4(0, t.crownHeight + 0.75, 0.1, t.crown * 0.38, t.crown * 0.34, t.crown * 0.38),
        },
      ];
    }
    case 'bench':
      return [
        ...benchPieces().map(({ role, at: [x, y, z], size: [w, h, d], tilt }): Part =>
          role === 'seat' || role === 'back'
            ? { geometry: SLAT, ...timber, local: m4(x, y, z, w, 1, 1, 0, tilt) }
            : { geometry: SOFT, material: steel, local: m4(x, y, z, w, h, d, 0, tilt) },
        ),
        ...(winter ? benchSnow() : []).map(({ at: [x, y, z], size: [w, h, d] }): Part => ({
          geometry: BOX,
          ...lying,
          local: m4(x, y, z, w, h, d),
        })),
      ];
    case 'bin': {
      const r = K.bin.radius;
      const h = K.bin.height;
      const body = h - 0.3;
      const post = (x: number, z: number): Part => ({
        geometry: SOFT,
        material: steel,
        small: true,
        local: m4(x * (r - 0.03), h - 0.17, z * (r - 0.03), 0.04, 0.24, 0.04),
      });
      return [
        {
          geometry: BOX,
          material: steel,
          small: true,
          local: m4(0, 0.03, 0, r * 1.8, 0.06, r * 1.8),
        },
        { geometry: BIN, ...binPaint, local: m4(0, 0.06 + body / 2, 0, r, body, r) },
        /* Ribs up the body, so it is pressed steel and not a block of colour. */
        ...[-0.5, 0, 0.5].flatMap((k): readonly Part[] =>
          [-1, 1].map((side) => ({
            geometry: SOFT,
            ...binRib,
            small: true as const,
            local: m4(k * r, 0.06 + body / 2, side * r * 0.94, 0.035, body - 0.08, 0.03),
          })),
        ),
        { geometry: BOX, ...band, local: m4(0, 0.06 + body, 0, r * 2.06, 0.035, r * 2.06) },
        /* The mouth: dark, open on every side, under a roof on four posts. */
        { geometry: BOX, ...mouth, local: m4(0, 0.075 + body, 0, r * 1.7, 0.03, r * 1.7) },
        post(-1, -1),
        post(1, -1),
        post(-1, 1),
        post(1, 1),
        { geometry: SOFT, ...binPaint, local: m4(0, h - 0.03, 0, r * 2.2, 0.075, r * 2.2) },
      ];
    }
    case 'bollard':
      return [
        {
          geometry: BOLLARD,
          material: steel,
          local: m4(
            0,
            K.bollard.height / 2,
            0,
            K.bollard.radius,
            K.bollard.height,
            K.bollard.radius,
          ),
        },
        {
          geometry: RING,
          ...band,
          local: m4(
            0,
            K.bollard.height - 0.14,
            0,
            K.bollard.radius + 0.004,
            K.bollard.band,
            K.bollard.radius + 0.004,
          ),
        },
      ];
    case 'cabinet': {
      const c = K.cabinet;
      return [
        {
          geometry: SOFT,
          ...cabinetPaint,
          local: m4(0, c.height / 2 + 0.05, 0, c.width, c.height, c.depth),
        },
        /* Two doors with a gap between, louvres, and a roof that sheds rain. */
        ...[-1, 1].flatMap((side): readonly Part[] => [
          {
            geometry: SOFT,
            ...cabinetDoor,
            local: m4(
              side * c.width * 0.235,
              c.height / 2 + 0.05,
              -c.depth / 2 - 0.004,
              c.width * 0.43,
              c.height * 0.84,
              0.03,
            ),
          },
          ...[0, 1, 2].map((k) => ({
            geometry: BOX,
            ...mouth,
            small: true as const,
            local: m4(
              side * c.width * 0.235,
              c.height * 0.76 + k * 0.05,
              -c.depth / 2 - 0.021,
              c.width * 0.26,
              0.018,
              0.006,
            ),
          })),
        ]),
        {
          geometry: SOFT,
          ...cabinetPaint,
          local: m4(0, c.height + 0.07, 0, c.width + 0.08, 0.06, c.depth + 0.1),
        },
        {
          geometry: BOX,
          material: steel,
          local: m4(0, 0.025, 0, c.width + 0.06, 0.05, c.depth + 0.06),
        },
      ];
    }
    case 'hydrant': {
      const h = K.hydrant;
      return [
        {
          geometry: CYL,
          material: steel,
          local: m4(0, h.height / 2, 0, h.radius, h.height, h.radius),
        },
        {
          geometry: CYL,
          ...cabinetPaint,
          local: m4(0, h.height + 0.04, 0, h.radius * 1.2, 0.08, h.radius * 1.2),
        },
        {
          geometry: CYL,
          ...band,
          local: m4(0, h.height * 0.6, 0, 0.05, h.radius * 3.2, 0.05, 0, Math.PI / 2),
        },
      ];
    }
    case 'hoops': {
      const parts: Part[] = [];
      for (let k = 0; k < K.hoops.count; k += 1) {
        const x = (k - (K.hoops.count - 1) / 2) * K.hoops.gap;
        parts.push({ geometry: HOOP, material: steel, local: m4(x, 0, 0, 1, 1.6, 1, Math.PI / 2) });
      }
      return parts;
    }
    case 'sign':
      return [
        {
          geometry: POST,
          material: steel,
          local: m4(0, K.sign.pole / 2, 0, K.sign.poleR, K.sign.pole, K.sign.poleR),
        },
        ...(sign
          ? [
              {
                geometry: PLATES,
                material: sign,
                local: m4(0, K.sign.pole - K.sign.face / 2, 0, K.sign.face / 2, K.sign.face / 2, 1),
              },
            ]
          : []),
      ];
  }
}

/** A piece's frame: x along the kerb, y up, z towards the road, on the footway. */
function frameOf(p: StreetPiece): Matrix4 {
  let ax = p.along.x;
  let az = p.along.z;
  /* Keep it a rotation: z = x cross y must point at the road. */
  if (-az * p.toRoad.x + ax * p.toRoad.z < 0) {
    ax = -ax;
    az = -az;
  }
  const basis = new Matrix4().makeBasis(
    new Vector3(ax, 0, az),
    new Vector3(0, 1, 0),
    new Vector3(-az, 0, ax),
  );
  basis.setPosition(p.at.x, 0.14, p.at.z);
  return basis;
}

/** The parts of a streetlight, in its own frame: x towards the road, y up. */
function lampParts(
  spot: StreetlightSpot,
  lens: Material,
): readonly { part: Part; frame: Matrix4 }[] {
  const yaw = Math.atan2(-spot.toRoad.z, spot.toRoad.x);
  const frame = new Matrix4().compose(
    new Vector3(spot.foot.x, 0.14, spot.foot.z),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
    new Vector3(1, 1, 1),
  );
  const h = spot.height - 0.14;
  const iron = (geometry: BufferGeometry, local: Matrix4): { part: Part; frame: Matrix4 } => ({
    part: { geometry, material: steel, local },
    frame,
  });
  const small = (geometry: BufferGeometry, local: Matrix4): { part: Part; frame: Matrix4 } => ({
    part: { geometry, material: steel, local, small: true },
    frame,
  });
  return [
    /* A cast column: a wide foot, a waisted base, a collar, then the shaft. */
    small(COLUMN_FOOT, m4(0, 0.09, 0, 0.2, 0.18, 0.2)),
    iron(COLUMN_BASE, m4(0, 0.58, 0, 0.13, 0.8, 0.13)),
    small(COLUMN_FOOT, m4(0, 1.02, 0, 0.12, 0.08, 0.12)),
    iron(POST, m4(0, h / 2, 0, 0.062, h, 0.062)),
    /* The arm, a stay under it, and the lantern: a dished hood over a flat lens. */
    iron(BOX, m4(spot.reach / 2, h - 0.08, 0, spot.reach + 0.1, 0.05, 0.05)),
    small(BOX, m4(spot.reach * 0.26, h - 0.32, 0, 0.035, spot.reach * 0.72, 0.035, 0, 0, -0.85)),
    iron(HOOD, m4(spot.reach, h - 0.06, 0, 0.33, 0.24, 0.33)),
    small(COLUMN_FOOT, m4(spot.reach, h - 0.19, 0, 0.345, 0.04, 0.345)),
    {
      part: {
        geometry: CYL,
        material: lens,
        local: m4(spot.reach, h - 0.215, 0, 0.27, 0.03, 0.27),
      },
      frame,
    },
  ];
}

/** One square's pieces of one material, at each level (`levelTiles.ts`). */
interface Square {
  readonly near: BufferGeometry[];
  readonly far: BufferGeometry[];
  readonly beyond: BufferGeometry[];
}

/** One square's pieces as one geometry, corners shared. */
function welded(list: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(list);
  for (const g of list) g.dispose();
  const [whole] = tileGeometry(merged, LEVEL_TILE_M, Infinity);
  /* Safe: a square is only made when a piece goes into it, so there is always one. */
  return whole as BufferGeometry;
}

/**
 * Every piece and lamp, merged by material and by square: one draw call a
 * material, bevelled where the camera is and plain everywhere else.
 */
export function StreetFurniture({
  pieces,
  lamps,
  on,
  extra = [],
}: {
  readonly pieces: readonly StreetPiece[];
  readonly lamps: readonly StreetlightSpot[];
  /** Parts already in world space (signal bodies, drains) to merge in. */
  readonly extra?: readonly Part[];
  /** 0 by day, 1 when the lamps are lit. */
  readonly on: number;
}): React.JSX.Element {
  const lens = useMemo(() => new MeshBasicMaterial({ color: '#fff6e8', toneMapped: false }), []);
  lens.color.set('#fff6e8').multiplyScalar(0.35 + on * 3.2);
  const winter = winterAsked();
  const merged = useMemo(() => {
    const signs = new Map<number, Material>();
    const cells = new Map<Material, Map<string, Square>>();
    const put = (part: Part, frame: Matrix4, geometry: BufferGeometry): BufferGeometry => {
      /* A copy either way: `toNonIndexed` hands an unindexed shape back as itself. */
      const g = geometry.index === null ? geometry.clone() : geometry.toNonIndexed();
      g.applyMatrix4(frame.clone().multiply(part.local));
      if (part.colour) {
        const c = new Color(part.colour);
        const n = g.getAttribute('position').count;
        const colours = new Float32Array(n * 3);
        for (let i = 0; i < n * 3; i += 3) {
          colours[i] = c.r;
          colours[i + 1] = c.g;
          colours[i + 2] = c.b;
        }
        g.setAttribute('color', new BufferAttribute(colours, 3));
      }
      return g;
    };
    /* A piece goes whole into the square it stands in, so no bench is half plain. */
    const add = (part: Part, frame: Matrix4, x: number, z: number): void => {
      const byCell = cells.get(part.material) ?? new Map<string, Square>();
      cells.set(part.material, byCell);
      const key = `${String(Math.floor(x / LEVEL_TILE_M))}:${String(Math.floor(z / LEVEL_TILE_M))}`;
      const cell = byCell.get(key) ?? { near: [], far: [], beyond: [] };
      byCell.set(key, cell);
      cell.near.push(put(part, frame, part.geometry));
      const plain = part.plain ?? PLAIN.get(part.geometry) ?? part.geometry;
      const simple = put(part, frame, plain);
      cell.far.push(simple);
      if (part.small !== true) cell.beyond.push(simple);
    };
    for (const p of pieces) {
      const kmh = ROAD_CLASSES[p.classId].speedKmh;
      let face: Material | null = null;
      if (p.kind === 'sign') {
        face = signs.get(kmh) ?? speedFace(kmh);
        signs.set(kmh, face);
      }
      const frame = frameOf(p);
      /* A sign turns to face the oncoming traffic: along the kerb, not across it. */
      const turned =
        p.kind === 'sign'
          ? frame.clone().multiply(new Matrix4().makeRotationY(Math.PI / 2))
          : p.kind === 'tree'
            ? /* One tree, turned: no two on a street hold their limbs out alike. */
              frame
                .clone()
                .multiply(new Matrix4().makeRotationY(hash2(p.at.x, p.at.z) * Math.PI * 2))
            : frame;
      for (const part of partsOf(p.kind, face, winter)) add(part, turned, p.at.x, p.at.z);
    }
    for (const spot of lamps)
      for (const { part, frame } of lampParts(spot, lens))
        add(part, frame, spot.foot.x, spot.foot.z);
    const identity = new Matrix4();
    const middle = new Vector3();
    for (const part of extra) {
      part.geometry.computeBoundingBox();
      part.geometry.boundingBox?.getCenter(middle).applyMatrix4(part.local);
      add(part, identity, middle.x, middle.z);
    }
    return [...cells.entries()].map(([material, byCell]) => ({
      material,
      tiles: [...byCell.values()].map(({ near, far, beyond }): LevelTile => ({
        near: welded(near),
        far: welded(far),
        beyond: beyond.length === 0 ? null : welded(beyond),
      })),
    }));
  }, [pieces, lamps, lens, extra, winter]);
  useEffect(
    () => () => {
      for (const { tiles } of merged)
        for (const tile of tiles) {
          tile.near.dispose();
          tile.far.dispose();
          tile.beyond?.dispose();
        }
    },
    [merged],
  );
  return (
    <group>
      {merged.map(({ material, tiles }) => (
        <LevelTileBatch
          key={material.id}
          tiles={tiles}
          material={material}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
