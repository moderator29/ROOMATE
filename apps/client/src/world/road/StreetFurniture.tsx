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
  BufferGeometry,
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
  TorusGeometry,
  Vector3,
} from 'three';
import { MERGED_TILES, ROAD_CLASSES, STREET_KIT as K } from '@roomate/content';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { TileBatch } from '../../render/TileBatch.tsx';
import type { StreetPiece, StreetPieceKind } from './furnish.ts';
import type { StreetlightSpot } from './streetlights.ts';
import { roadMaterials } from './roadMaterials.ts';
import { libraryParameters } from '../../scene/materials/sharedMaterial.ts';

export interface Part {
  readonly geometry: BufferGeometry;
  readonly material: Material;
  /** A colour per vertex, for the shared painted and foliage materials. */
  readonly colour?: string;
  /** Local placement: x along the kerb, y up from the footway, z towards the road. */
  readonly local: Matrix4;
}

const m4 = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rotY = 0, rotX = 0): Matrix4 =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion()
      .setFromAxisAngle(new Vector3(0, 1, 0), rotY)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rotX)),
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
const HOOP = new TorusGeometry(K.hoops.radius, K.hoops.tube, 5, 12, Math.PI);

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
const binPaint = tint(painted, '#2f4a3b');
const band = tint(painted, '#e8e6dc');
const bark = tint(painted, '#4d3d30');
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

function partsOf(kind: StreetPieceKind, sign: Material | null): readonly Part[] {
  switch (kind) {
    case 'tree': {
      const t = K.tree;
      return [
        {
          geometry: BOX,
          material: roadMaterials().grate,
          local: m4(0, 0.006, 0, K.treePit.size, 0.012, K.treePit.size),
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
    case 'bench': {
      const b = K.bench;
      return [
        { geometry: BOX, ...timber, local: m4(0, b.seatY, 0, b.length, 0.06, b.depth) },
        {
          geometry: BOX,
          ...timber,
          local: m4(0, b.backY, b.depth / 2 - 0.03, b.length, 0.3, 0.05, 0, -0.18),
        },
        {
          geometry: BOX,
          material: steel,
          local: m4(-b.length * 0.4, b.seatY / 2, 0, 0.06, b.seatY, b.depth * 0.9),
        },
        {
          geometry: BOX,
          material: steel,
          local: m4(b.length * 0.4, b.seatY / 2, 0, 0.06, b.seatY, b.depth * 0.9),
        },
      ];
    }
    case 'bin': {
      const r = K.bin.radius;
      const h = K.bin.height;
      const slot = (z: number): Part => ({
        geometry: BOX,
        material: steel,
        local: m4(0, h - 0.22, z, r * 1.1, 0.07, 0.03),
      });
      return [
        { geometry: BOX, material: steel, local: m4(0, 0.03, 0, r * 1.8, 0.06, r * 1.8) },
        { geometry: BIN, ...binPaint, local: m4(0, 0.06 + (h - 0.14) / 2, 0, r, h - 0.14, r) },
        /* The lid, proud of the body all round: the lip that says bin. */
        { geometry: BOX, material: steel, local: m4(0, h - 0.04, 0, r * 2.2, 0.08, r * 2.2) },
        slot(r * 1.02),
        slot(-r * 1.02),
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
          geometry: BOX,
          ...cabinetPaint,
          local: m4(0, c.height / 2 + 0.05, 0, c.width, c.height, c.depth),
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
          local: m4(0, K.sign.pole / 2, 0, 0.04, K.sign.pole, 0.04),
        },
        ...(sign
          ? [
              {
                geometry: CYL,
                material: sign,
                local: m4(
                  0,
                  K.sign.pole - K.sign.face / 2,
                  0,
                  K.sign.face / 2,
                  0.02,
                  K.sign.face / 2,
                  0,
                  Math.PI / 2,
                ),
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
  return [
    { part: { geometry: POST, material: steel, local: m4(0, h / 2, 0, 0.07, h, 0.07) }, frame },
    {
      part: {
        geometry: BOX,
        material: steel,
        local: m4(spot.reach / 2, h - 0.08, 0, spot.reach + 0.2, 0.06, 0.06),
      },
      frame,
    },
    {
      part: {
        geometry: BOX,
        material: steel,
        local: m4(spot.reach, h - 0.15, 0, 0.62, 0.09, 0.26),
      },
      frame,
    },
    {
      part: { geometry: BOX, material: lens, local: m4(spot.reach, h - 0.2, 0, 0.5, 0.01, 0.18) },
      frame,
    },
  ];
}

/**
 * Every piece and lamp, merged into one geometry per material: a street's
 * whole kit is about nine draw calls, and a few more where a material is
 * heavy enough to be cut into tiles.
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
  const merged = useMemo(() => {
    const signs = new Map<number, Material>();
    const byMaterial = new Map<Material, BufferGeometry[]>();
    const add = (part: Part, frame: Matrix4): void => {
      const g = part.geometry.toNonIndexed();
      g.applyMatrix4(frame.clone().multiply(part.local));
      if (part.colour) {
        const c = new Color(part.colour);
        const n = g.getAttribute('position').count;
        const colours = new Float32Array(n * 3);
        for (let i = 0; i < n; i += 1) colours.set([c.r, c.g, c.b], i * 3);
        g.setAttribute('color', new BufferAttribute(colours, 3));
      }
      const list = byMaterial.get(part.material) ?? [];
      list.push(g);
      byMaterial.set(part.material, list);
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
          : frame;
      for (const part of partsOf(p.kind, face)) add(part, turned);
    }
    for (const spot of lamps) for (const { part, frame } of lampParts(spot, lens)) add(part, frame);
    const identity = new Matrix4();
    for (const part of extra) add(part, identity);
    return [...byMaterial.entries()].map(([material, list]) => {
      const geometry = mergeGeometries(list) ?? new BufferGeometry();
      for (const g of list) g.dispose();
      const tiles = tileGeometry(geometry, MERGED_TILES.tileM, MERGED_TILES.wholeUnder);
      return { material, tiles };
    });
  }, [pieces, lamps, lens, extra]);
  useEffect(
    () => () => {
      for (const { tiles } of merged) for (const tile of tiles) tile.dispose();
    },
    [merged],
  );
  return (
    <group>
      {merged.map(({ material, tiles }) => (
        <TileBatch key={material.id} tiles={tiles} material={material} castShadow receiveShadow />
      ))}
    </group>
  );
}
