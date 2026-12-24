/**
 * The quarter's fabric: the buildings, the ground, and everything that
 * stands on the pavement — lamps, bollards, string-lit trees, palms,
 * benches, bins, the bus shelter, the rank, the terrace, the rope line,
 * the arch of bulbs over Late Lane — and every bulb on the street in one
 * instanced draw.
 */

import { useMemo } from 'react';
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OctahedronGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  MATERIAL_LIBRARY,
  QUARTER_BUILDINGS,
  QUARTER_PROPS,
  QUARTER_SKYLINE,
  REST,
} from '@roomate/content';
import { buildQuarterGeometry, facadeMaterial } from './facade.ts';
import { buildPavements, buildRoad, groundMaterial } from './ground.ts';
import { Instances, type Placement } from './Instances.tsx';
import {
  ARCH,
  CHAIR_DEPTH_M,
  KERB_TOP,
  PALMS,
  TREES,
  archBulbs,
  bollards,
  fillerBuildings,
  lampColumns,
  laneStringBulbs,
  palmBulbs,
  ropeLine,
  terrace,
  treeBulbs,
} from './layout.ts';
import type { QuarterMood, QuarterTier } from './mood.ts';
import type { LightSource } from './sources.ts';

/** Heights over the kerb of what is sat on and up to, metres. */
const SEAT_M = REST.seat.cut.cushionM;
const TABLE_M = REST.cutFor.tableM;

interface StreetProps {
  readonly mood: QuarterMood;
  readonly tier: QuarterTier;
  readonly sources: readonly LightSource[];
}

function lambert(colour: string, emissive?: string, emissiveIntensity = 1): MeshLambertMaterial {
  return new MeshLambertMaterial({
    color: colour,
    ...(emissive === undefined ? {} : { emissive: new Color(emissive), emissiveIntensity }),
  });
}

/** A crown of a plane tree: a few lumps, not a ball. */
function crownGeometry(): BufferGeometry {
  const lumps = [
    [0, 0, 0, 1],
    [0.55, 0.15, 0.2, 0.72],
    [-0.5, 0.1, -0.25, 0.7],
    [0.1, 0.42, -0.45, 0.66],
    [-0.15, -0.2, 0.55, 0.62],
  ] as const;
  const parts = lumps.map(([x, y, z, r]) => {
    const g = new IcosahedronGeometry(r, 1);
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  merged.scale(1, 0.78, 1);
  return merged;
}

/** A palm crown: eight drooping fronds as flattened boxes. */
function frondGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 9; i += 1) {
    const frond = new BoxGeometry(2.6, 0.04, 0.5);
    frond.translate(1.3, 0, 0);
    frond.rotateZ(-0.35);
    frond.rotateY((i / 9) * Math.PI * 2);
    parts.push(frond);
  }
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged;
}

export function QuarterStreet({ mood, tier, sources }: StreetProps): React.JSX.Element {
  const night = mood.night > 0.5;

  const buildings = useMemo(
    () =>
      buildQuarterGeometry(
        [...QUARTER_BUILDINGS, ...fillerBuildings(QUARTER_BUILDINGS, QUARTER_SKYLINE)],
        QUARTER_SKYLINE,
      ),
    [],
  );
  const facade = useMemo(() => facadeMaterial(mood), [mood]);
  const road = useMemo(() => buildRoad(), []);
  const pavements = useMemo(() => buildPavements(), []);
  const roadMaterial = useMemo(
    () => groundMaterial(mood, tier, sources, 'road'),
    [mood, tier, sources],
  );
  const pavementMaterial = useMemo(
    () => groundMaterial(mood, tier, sources, 'pavement'),
    [mood, tier, sources],
  );

  const shapes = useMemo(
    () => ({
      column: new CylinderGeometry(0.07, 0.11, 6.4, 8),
      arm: new BoxGeometry(0.08, 0.08, 1.5),
      head: new BoxGeometry(0.34, 0.16, 0.7),
      lens: new BoxGeometry(0.26, 0.03, 0.58),
      bollard: new CylinderGeometry(0.11, 0.13, 0.9, 10),
      bollardCap: new CylinderGeometry(0.115, 0.115, 0.12, 10),
      trunk: new CylinderGeometry(0.16, 0.26, 1, 7),
      crown: crownGeometry(),
      palmTrunk: new CylinderGeometry(0.16, 0.26, 1, 7),
      fronds: frondGeometry(),
      planter: new BoxGeometry(1.0, 0.7, 1.0),
      bulb: new OctahedronGeometry(0.06, 0),
      post: new CylinderGeometry(0.045, 0.06, 1, 8),
      rope: new CylinderGeometry(0.03, 0.03, 1, 6),
      rail: new BoxGeometry(1, 0.05, 0.05),
      table: new CylinderGeometry(0.38, 0.38, 0.04, 14),
      tableLeg: new CylinderGeometry(0.04, 0.04, 1, 6),
      chair: new BoxGeometry(0.44, 0.06, CHAIR_DEPTH_M),
      chairBack: new BoxGeometry(0.44, 0.48, 0.05),
      heater: new CylinderGeometry(0.05, 0.08, 2.2, 8),
      heaterHood: new CylinderGeometry(0.42, 0.12, 0.14, 12),
      archPost: new BoxGeometry(0.35, 1, 0.35),
      archBeam: new TorusGeometry(ARCH.half, 0.11, 6, 40, Math.PI),
      bin: new CylinderGeometry(0.26, 0.24, 0.95, 12),
      bench: new BoxGeometry(1.8, 0.08, 0.5),
      benchLeg: new BoxGeometry(0.08, 1, 0.44),
      shelterRoof: new BoxGeometry(4.2, 0.12, 1.7),
      shelterGlass: new BoxGeometry(4.0, 2.2, 0.03),
      shelterPost: new BoxGeometry(0.08, 2.4, 0.08),
      rankPole: new CylinderGeometry(0.05, 0.05, 3, 8),
      rankSign: new BoxGeometry(0.06, 0.55, 0.9),
      signalPole: new CylinderGeometry(0.07, 0.08, 3.4, 8),
      signalHead: new BoxGeometry(0.3, 0.9, 0.26),
      signalLamp: new BoxGeometry(0.18, 0.18, 0.04),
      cartBody: new BoxGeometry(2.2, 1.0, 1.1),
      cartRoof: new BoxGeometry(2.6, 0.08, 1.5),
      crate: new BoxGeometry(0.6, 0.35, 0.4),
      standingLeg: new CylinderGeometry(0.05, 0.05, 1, 6),
    }),
    [],
  );

  const materials = useMemo(
    () => ({
      metal: lambert('#22252b'),
      brass: lambert(MATERIAL_LIBRARY.brass.colour, '#3a2810', night ? 0.6 : 0),
      rope: lambert('#7c1424', '#3a0610', night ? 0.5 : 0),
      bark: lambert('#4a3a2e'),
      leaf: lambert(night ? '#2c3a24' : '#5b7a3c', night ? '#3a2210' : undefined, 0.35),
      palm: lambert(night ? '#2b3b26' : '#4f7a3a'),
      planter: lambert('#3a3a3e'),
      lens: new MeshBasicMaterial({
        color: night ? new Color('#ffcf94').multiplyScalar(3) : new Color('#d6d2c8'),
        toneMapped: !night,
      }),
      bulb: new MeshBasicMaterial({
        color: night ? new Color('#ffc477').multiplyScalar(2.6) : new Color('#e9dfc9'),
        toneMapped: !night,
      }),
      cap: new MeshBasicMaterial({
        color: night ? new Color('#ffdcaa').multiplyScalar(1.8) : new Color('#9a968c'),
        toneMapped: !night,
      }),
      wood: lambert('#7a5a3e'),
      glass: new MeshLambertMaterial({ color: '#9fb6c4', transparent: true, opacity: 0.25 }),
      table: lambert('#1e1f22'),
      heaterGlow: new MeshBasicMaterial({
        color: night ? new Color('#ff7a2e').multiplyScalar(1.6) : new Color('#555'),
        toneMapped: !night,
      }),
      red: new MeshBasicMaterial({
        color: night ? new Color('#ff3a2a').multiplyScalar(1.6) : '#5a1a14',
        toneMapped: !night,
      }),
      green: new MeshBasicMaterial({
        color: night ? new Color('#3dff8a').multiplyScalar(1.6) : '#174a2a',
        toneMapped: !night,
      }),
      rank: lambert('#e8e4da', night ? '#e8e4da' : undefined, 0.6),
      cart: lambert('#a8322a', night ? '#5a1810' : undefined, 0.5),
      crate: lambert('#2f6a5a'),
    }),
    [night],
  );

  const lamps = useMemo(() => lampColumns(), []);
  const placements = useMemo(() => {
    const rope = ropeLine();
    const t = terrace();
    const shelter = QUARTER_PROPS.busShelter;
    const rank = QUARTER_PROPS.taxiRank;
    const cart = QUARTER_PROPS.grillCart;
    const standing = QUARTER_PROPS.standing;
    const benches: Placement[] = [
      { x: -60, y: KERB_TOP + SEAT_M - 0.04, z: 9.6 },
      { x: 48, y: KERB_TOP + SEAT_M - 0.04, z: 9.6 },
      { x: 30, y: KERB_TOP + SEAT_M - 0.04, z: -9.6 },
    ];
    const bins: Placement[] = [
      { x: -27.5, y: KERB_TOP + 0.47, z: -7.0 },
      { x: 4.4, y: KERB_TOP + 0.47, z: -16 },
      { x: 12.0, y: KERB_TOP + 0.47, z: -24 },
      { x: -30, y: KERB_TOP + 0.47, z: 7.2 },
      { x: 26.5, y: KERB_TOP + 0.47, z: 7.2 },
    ];
    return {
      trunks: TREES.map((tree) => ({
        x: tree.x,
        y: KERB_TOP + tree.height / 2,
        z: tree.z,
        sy: tree.height,
      })),
      crowns: TREES.map((tree, i) => ({
        x: tree.x,
        y: tree.canopyY,
        z: tree.z,
        ry: i * 1.3,
        sx: tree.radius,
        sy: tree.radius,
        sz: tree.radius,
      })),
      palmTrunks: PALMS.map((palm) => ({
        x: palm.x,
        y: palm.height / 2 + 0.4,
        z: palm.z,
        sy: palm.height,
        rz: 0.04,
      })),
      fronds: PALMS.map((palm, i) => ({
        x: palm.x + 0.15,
        y: palm.height + 0.4,
        z: palm.z,
        ry: i,
      })),
      planters: PALMS.map((palm) => ({ x: palm.x, y: KERB_TOP + 0.35, z: palm.z })),
      bulbs: [...treeBulbs(), ...palmBulbs(), ...laneStringBulbs(), ...archBulbs()],
      posts: rope.posts.map((p) => ({ ...p, sy: 1 })),
      ropes: rope.ropes.map((p) => ({ ...p, rx: Math.PI / 2, sy: p.sz ?? 1, sz: 1 })),
      rails: t.rails,
      railPosts: t.rails
        .filter((p) => p.y < KERB_TOP + 0.5)
        .flatMap((p) => {
          const half = (p.sx ?? 1) / 2;
          const along = p.ry === undefined ? [1, 0] : [0, 1];
          return [-half, 0, half].map((d) => ({
            x: p.x + (along[0] ?? 0) * d,
            y: KERB_TOP + 0.5,
            z: p.z + (along[1] ?? 0) * d,
          }));
        }),
      tables: [
        ...t.tables.map((p) => ({ ...p, y: KERB_TOP + TABLE_M - 0.02 })),
        ...standing.map((p) => ({
          x: p.x,
          y: KERB_TOP + REST.cutFor.barM - 0.02,
          z: p.z,
          sx: 0.8,
          sz: 0.8,
        })),
      ],
      tableLegs: [...t.tables.map((p) => ({ ...p, y: KERB_TOP + TABLE_M / 2, sy: TABLE_M }))],
      standingLegs: standing.map((p) => ({
        x: p.x,
        y: KERB_TOP + REST.cutFor.barM / 2,
        z: p.z,
        sy: REST.cutFor.barM,
      })),
      chairs: t.chairs.map((p) => ({ ...p, y: KERB_TOP + SEAT_M - 0.03 })),
      chairBacks: t.chairs.map((p) => ({
        ...p,
        x: p.x + (p.ry !== undefined && p.ry > 0 ? -0.2 : 0.2),
        y: KERB_TOP + SEAT_M + 0.23,
      })),
      heaters: t.heaters.map((p) => ({ ...p, y: KERB_TOP + 1.1 })),
      heaterHoods: t.heaters.map((p) => ({ ...p, y: KERB_TOP + 2.2 })),
      archPosts: ARCH.postX.map((x) => ({ x, y: ARCH.springY / 2, z: ARCH.z, sy: ARCH.springY })),
      archBeam: [{ x: ARCH.centreX, y: ARCH.springY, z: ARCH.z }],
      bins,
      benches,
      benchLegs: benches.flatMap((b) => [
        { x: b.x - 0.75, y: KERB_TOP + (SEAT_M - 0.08) / 2, z: b.z, sy: SEAT_M - 0.08 },
        { x: b.x + 0.75, y: KERB_TOP + (SEAT_M - 0.08) / 2, z: b.z, sy: SEAT_M - 0.08 },
      ]),
      shelterRoof: [{ x: shelter.x, y: KERB_TOP + 2.45, z: shelter.z + 0.3 }],
      shelterGlass: [{ x: shelter.x, y: KERB_TOP + 1.2, z: shelter.z + 1.05 }],
      shelterPosts: [-2, 2].map((dx) => ({
        x: shelter.x + dx,
        y: KERB_TOP + 1.2,
        z: shelter.z + 1.05,
      })),
      rankPole: [{ x: rank.x[1] + 1, y: KERB_TOP + 1.5, z: -6.4 }],
      rankSign: [{ x: rank.x[1] + 1, y: KERB_TOP + 2.7, z: -6.4 }],
      signalPoles: [
        { x: -15.6, y: KERB_TOP + 1.7, z: -6.4 },
        { x: -10.4, y: KERB_TOP + 1.7, z: 6.4 },
        { x: 4.6, y: KERB_TOP + 1.7, z: -10.8 },
      ],
      signalHeads: [
        { x: -15.6, y: KERB_TOP + 3.2, z: -6.4 },
        { x: -10.4, y: KERB_TOP + 3.2, z: 6.4 },
        { x: 4.6, y: KERB_TOP + 3.2, z: -10.8 },
      ],
      cart: [{ x: cart.x, y: KERB_TOP + 0.75, z: cart.z }],
      cartRoof: [{ x: cart.x, y: KERB_TOP + 2.3, z: cart.z }],
      crates: [
        { x: -0.6, y: KERB_TOP + 0.18, z: -29.4, ry: 0.2 },
        { x: -0.6, y: KERB_TOP + 0.53, z: -29.4, ry: 0.1 },
        { x: 13.4, y: KERB_TOP + 0.18, z: -27.6 },
      ],
    };
  }, []);

  return (
    <group>
      <mesh geometry={buildings} material={facade} />
      <mesh geometry={road} material={roadMaterial} />
      <mesh geometry={pavements} material={pavementMaterial} />

      <Instances
        geometry={shapes.column}
        material={materials.metal}
        placements={lamps.map((l) => l.base)}
      />
      <Instances
        geometry={shapes.arm}
        material={materials.metal}
        placements={lamps.map((l) => l.arm)}
      />
      <Instances
        geometry={shapes.head}
        material={materials.metal}
        placements={lamps.map((l) => l.head)}
      />
      <Instances
        geometry={shapes.lens}
        material={materials.lens}
        placements={lamps.map((l) => ({ ...l.head, y: l.head.y - 0.09 }))}
      />
      <Instances geometry={shapes.bollard} material={materials.metal} placements={bollards()} />
      <Instances
        geometry={shapes.bollardCap}
        material={materials.cap}
        placements={bollards().map((b) => ({ ...b, y: b.y + 0.4 }))}
      />

      <Instances geometry={shapes.trunk} material={materials.bark} placements={placements.trunks} />
      <Instances geometry={shapes.crown} material={materials.leaf} placements={placements.crowns} />
      <Instances
        geometry={shapes.palmTrunk}
        material={materials.bark}
        placements={placements.palmTrunks}
      />
      <Instances
        geometry={shapes.fronds}
        material={materials.palm}
        placements={placements.fronds}
      />
      <Instances
        geometry={shapes.planter}
        material={materials.planter}
        placements={placements.planters}
      />
      <Instances geometry={shapes.bulb} material={materials.bulb} placements={placements.bulbs} />

      <Instances geometry={shapes.post} material={materials.brass} placements={placements.posts} />
      <Instances geometry={shapes.rope} material={materials.rope} placements={placements.ropes} />

      <Instances geometry={shapes.rail} material={materials.metal} placements={placements.rails} />
      <Instances
        geometry={shapes.post}
        material={materials.metal}
        placements={placements.railPosts}
      />
      <Instances
        geometry={shapes.table}
        material={materials.table}
        placements={placements.tables}
      />
      <Instances
        geometry={shapes.tableLeg}
        material={materials.metal}
        placements={placements.tableLegs}
      />
      <Instances
        geometry={shapes.standingLeg}
        material={materials.metal}
        placements={placements.standingLegs}
      />
      <Instances geometry={shapes.chair} material={materials.wood} placements={placements.chairs} />
      <Instances
        geometry={shapes.chairBack}
        material={materials.wood}
        placements={placements.chairBacks}
      />
      <Instances
        geometry={shapes.heater}
        material={materials.metal}
        placements={placements.heaters}
      />
      <Instances
        geometry={shapes.heaterHood}
        material={materials.heaterGlow}
        placements={placements.heaterHoods}
      />

      <Instances
        geometry={shapes.archPost}
        material={materials.metal}
        placements={placements.archPosts}
      />
      <Instances
        geometry={shapes.archBeam}
        material={materials.metal}
        placements={placements.archBeam}
      />

      <Instances geometry={shapes.bin} material={materials.metal} placements={placements.bins} />
      <Instances
        geometry={shapes.bench}
        material={materials.wood}
        placements={placements.benches}
      />
      <Instances
        geometry={shapes.benchLeg}
        material={materials.metal}
        placements={placements.benchLegs}
      />
      <Instances
        geometry={shapes.shelterRoof}
        material={materials.metal}
        placements={placements.shelterRoof}
      />
      <Instances
        geometry={shapes.shelterGlass}
        material={materials.glass}
        placements={placements.shelterGlass}
      />
      <Instances
        geometry={shapes.shelterPost}
        material={materials.metal}
        placements={placements.shelterPosts}
      />
      <Instances
        geometry={shapes.rankPole}
        material={materials.metal}
        placements={placements.rankPole}
      />
      <Instances
        geometry={shapes.rankSign}
        material={materials.rank}
        placements={placements.rankSign}
      />
      <Instances
        geometry={shapes.signalPole}
        material={materials.metal}
        placements={placements.signalPoles}
      />
      <Instances
        geometry={shapes.signalHead}
        material={materials.metal}
        placements={placements.signalHeads}
      />
      <Instances
        geometry={shapes.signalLamp}
        material={materials.green}
        placements={placements.signalHeads.map((p) => ({ ...p, y: p.y - 0.26, z: p.z + 0.14 }))}
      />
      <Instances
        geometry={shapes.signalLamp}
        material={materials.red}
        placements={placements.signalHeads.map((p) => ({ ...p, y: p.y + 0.26, z: p.z - 0.14 }))}
      />
      <Instances
        geometry={shapes.cartBody}
        material={materials.cart}
        placements={placements.cart}
      />
      <Instances
        geometry={shapes.cartRoof}
        material={materials.metal}
        placements={placements.cartRoof}
      />
      <Instances
        geometry={shapes.crate}
        material={materials.crate}
        placements={placements.crates}
      />
    </group>
  );
}
