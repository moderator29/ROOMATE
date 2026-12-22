/**
 * The airliner cabin, drawn (AP-14): one instanced mesh per material slot
 * for the rows, the shell once, and the row-by-row life apart.
 *
 * The bins swing open on their hinges and the stuck one keeps bouncing back
 * off its case; the blinds stand where `AIRLINER_CABIN.blindPattern` left
 * them; the windows look out on the field while on the ground and on cloud
 * once airborne.
 */

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  type BufferGeometry,
  Color,
  Euler,
  type Group,
  type InstancedMesh,
  Matrix4,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  type Texture,
  Vector3,
} from 'three';
import { AIRLINER_CABIN as C, SEATBELT_SIGN, cabinRowZ, type CrowdModelId } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { join } from '../../vehicles/build/geo.ts';
import {
  binCases,
  blanketAndPillow,
  binHinge,
  binLid,
  blind,
  buildCabinKit,
  buildEntryKit,
  joinedCabinSlot,
  readingLight,
  readingPool,
  rowPlacards,
  cabinFalloff,
  seatbeltSigns,
  trayDown,
  trolley,
  type CabinSlot,
} from './cabinKit.ts';
import { CabinPeople, type CabinSeat } from './CabinPeople.tsx';
import { Crowd } from '../../life/Crowd.tsx';
import { cabinCrowd, type CabinSitter } from './cabinCrowd.ts';
import {
  cabinBrandTexture,
  carpetTexture,
  exitSignTexture,
  flightMapTexture,
  lightPoolTexture,
  panelTexture,
  rowPlacardTexture,
  seatFabricTexture,
  seatbeltSignTexture,
  windowTexture,
} from './cabinTextures.ts';

const SLOTS: readonly CabinSlot[] = [
  'cloth',
  'cover',
  'brand',
  'plastic',
  'shell',
  'metal',
  'dark',
  'carpet',
  'screen',
  'sky',
  'lit',
  'path',
  'placard',
  'exit',
  'pool',
];

/** Each tiled surface's size, metres a repeat, for the box-projected texture. */
const TILE_M: Partial<Record<CabinSlot, number>> = { cloth: 0.16, carpet: 0.5, shell: C.pitch };

/**
 * Texture coordinates from position, projected on the face each triangle
 * looks along most, so one tiled texture lies at one size on every part.
 */
function boxProjected(geometry: BufferGeometry, metres: number): BufferGeometry {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    const x = position.getX(i) / metres;
    const y = position.getY(i) / metres;
    const z = position.getZ(i) / metres;
    const [u, v] = nx >= ny && nx >= nz ? [z, y] : ny >= nz ? [x, z] : [x, y];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}

/** A slot's joined geometry, with tiled coordinates where its surface is patterned. */
function slotGeometry(
  parts: Parameters<typeof joinedCabinSlot>[0],
  slot: CabinSlot,
): BufferGeometry | null {
  const geometry = joinedCabinSlot(parts, slot);
  const tile = TILE_M[slot];
  return geometry === null || tile === undefined ? geometry : boxProjected(geometry, tile);
}

/** How far an open bin's door swings up, radians, and the stuck one's bounce. */
const OPEN = 1.25;
const STUCK = 0.32;

export interface AirlinerCabinProps {
  /** On the ground the windows show the field; in the air, cloud. */
  readonly airborne: boolean;
  /** The player's own seat, left empty for him; none in the studio. */
  readonly free?: CabinSeat | null;
  /** Everybody the scene seats itself, so the crowd is not sat in their laps. */
  readonly seated?: readonly CabinSitter[];
  /** The trolley and the crew out serving in the aisle; otherwise the crew greets at the door. */
  readonly service?: boolean;
  /** The entry, the galley and the jet bridge ahead of the forward bulkhead. */
  readonly entry?: boolean;
  /** Whether the seatbelt signs are lit, read every frame; unlit without it. */
  readonly signRef?: { readonly current: boolean };
}

function material(slot: CabinSlot, maps: Maps): Material {
  switch (slot) {
    case 'cloth':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: maps.fabric });
    case 'carpet':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 1, map: maps.carpet });
    case 'pool':
      return new MeshBasicMaterial({
        color: new Color(C.mood.pool).multiplyScalar(C.mood.poolGlow),
        map: maps.pool,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
    case 'metal':
      return new MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.3 });
    case 'screen':
      return new MeshStandardMaterial({
        color: '#000000',
        emissive: '#ffffff',
        emissiveMap: maps.map,
        emissiveIntensity: 1,
      });
    case 'brand':
      return new MeshStandardMaterial({ map: maps.brand, roughness: 0.85 });
    case 'sky':
      return new MeshStandardMaterial({
        color: '#000000',
        emissive: '#ffffff',
        emissiveMap: maps.window,
        emissiveIntensity: 0.85,
      });
    case 'path':
      return new MeshStandardMaterial({
        color: '#000000',
        emissive: C.colours.pathLight,
        emissiveIntensity: 1.4,
      });
    case 'placard':
      return new MeshStandardMaterial({
        color: '#000000',
        emissive: '#ffffff',
        emissiveMap: maps.placard,
        emissiveIntensity: 1.1,
      });
    case 'exit':
      return new MeshStandardMaterial({
        color: '#000000',
        emissive: '#ffffff',
        emissiveMap: maps.exit,
        emissiveIntensity: 1.3,
      });
    case 'lit':
      return new MeshStandardMaterial({
        color: '#ffffff',
        emissive: C.mood.cove,
        emissiveIntensity: 2,
        toneMapped: false,
      });
    case 'shell':
      return new MeshStandardMaterial({
        vertexColors: true,
        map: maps.panel,
        roughness: 0.6,
        emissive: '#fff8ee',
        emissiveIntensity: 0.12,
      });
    default:
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  }
}

type Maps = Readonly<
  Record<
    'map' | 'window' | 'brand' | 'placard' | 'exit' | 'fabric' | 'carpet' | 'panel' | 'pool',
    Texture | null
  >
>;

function useMaps(airborne: boolean): Maps {
  const window = useMemo(() => windowTexture(airborne), [airborne]);
  const painted = useMemo(
    () => ({
      map: flightMapTexture(),
      brand: cabinBrandTexture(),
      placard: rowPlacardTexture(),
      exit: exitSignTexture(),
      fabric: seatFabricTexture(),
      carpet: carpetTexture(),
      panel: panelTexture(),
      pool: lightPoolTexture(),
    }),
    [],
  );
  useEffect(() => () => window?.dispose(), [window]);
  useEffect(
    () => () => {
      for (const texture of Object.values(painted)) texture?.dispose();
    },
    [painted],
  );
  return useMemo(() => ({ ...painted, window }), [painted, window]);
}

const NOBODY: readonly CabinSitter[] = [];

export function AirlinerCabin({
  airborne,
  free = null,
  seated = NOBODY,
  service = true,
  entry = false,
  signRef,
}: AirlinerCabinProps): React.JSX.Element {
  const maps = useMaps(airborne);
  /* The player's own seat is left bare: no blanket where he sits down. */
  const freeRow = free?.row ?? -1;
  const freeSeat = free?.seat ?? -1;
  /* Everybody else aboard, in the city's own crowd, the near ones in full. */
  const crowdRef = useRef<readonly CrowdPerson[]>([]);
  const castRef = useRef<ReadonlyMap<string, CrowdModelId>>(new Map());
  const crowd = useMemo(
    () => cabinCrowd(freeRow < 0 ? null : { row: freeRow, seat: freeSeat }, seated),
    [freeRow, freeSeat, seated],
  );
  crowdRef.current = crowd.people;
  castRef.current = crowd.models;
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  const viewerRef = useRef({ x: 0, z: cabinRowZ(0) });
  const root = useRef<Group>(null);
  const eye = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const group = root.current;
    if (group === null) return;
    eye.copy(camera.position);
    group.worldToLocal(eye);
    viewerRef.current = { x: eye.x, z: eye.z };
  });
  const kit = useMemo(() => {
    const built = buildCabinKit();
    const rows = built.classes.flatMap((kit) =>
      SLOTS.flatMap((slot) => {
        const geometry = slotGeometry(kit.row, slot);
        return geometry === null ? [] : [{ cls: kit.cls, at: kit.rows, slot, geometry }];
      }),
    );
    const shell = SLOTS.flatMap((slot) => {
      const geometry = slotGeometry(built.shell, slot);
      return geometry === null ? [] : [{ slot, geometry }];
    });
    /* The row-by-row life: cases in the open bins, trays down, blinds, lights, the trolley. */
    const life: BufferGeometry[] = [];
    for (const r of C.openBins) {
      for (const side of [1, -1] as const) {
        if (side === -1 && r !== C.stuckBin) continue;
        life.push(binCases(side, r, r === C.stuckBin));
      }
    }
    for (const [r, s] of C.trayDown) life.push(trayDown(r, s));
    for (const [r, s] of C.blankets) {
      if (freeRow === r && freeSeat === s) continue;
      life.push(blanketAndPillow(r, s));
    }
    for (let r = 0; r < C.rows; r += 1) {
      for (const side of [1, -1] as const) {
        const share = C.blindPattern[(r * 3 + (side === 1 ? 0 : 5)) % C.blindPattern.length] ?? 0;
        const piece = blind(side, r, share);
        if (piece !== null) life.push(piece);
      }
    }
    const lights = join(C.readingLights.map(([r, s]) => readingLight(r, s)));
    const pools = join(C.readingLights.map(([r, s]) => readingPool(r, s)));
    const entryParts = buildEntryKit();
    const way = SLOTS.flatMap((slot) => {
      const geometry = joinedCabinSlot(entryParts, slot);
      return geometry === null ? [] : [{ slot, geometry }];
    });
    return {
      rows,
      shell,
      way,
      life: join(life),
      trolley: trolley(C.trolleyRow),
      lights,
      lid: binLid(),
      signs: seatbeltSigns(),
      placards: rowPlacards(),
      pools,
    };
  }, [freeRow, freeSeat]);

  const materials = useMemo(() => {
    const out = new Map<CabinSlot, Material>();
    for (const slot of SLOTS) out.set(slot, material(slot, maps));
    return out;
  }, [maps]);

  useEffect(
    () => () => {
      for (const { geometry } of [...kit.rows, ...kit.shell, ...kit.way]) geometry.dispose();
      kit.life.dispose();
      kit.trolley.dispose();
      kit.signs.dispose();
      kit.lights.dispose();
      kit.lid.dispose();
      kit.placards.dispose();
      kit.pools.dispose();
    },
    [kit],
  );
  useEffect(
    () => () => {
      for (const m of materials.values()) m.dispose();
    },
    [materials],
  );

  /* The seatbelt signs: one material, its glow eased towards lit or dark. */
  const sign = useMemo(() => {
    const map = seatbeltSignTexture();
    return new MeshStandardMaterial({
      color: '#15181c',
      emissive: SEATBELT_SIGN.colour,
      emissiveMap: map,
      emissiveIntensity: SEATBELT_SIGN.offGlow,
    });
  }, []);
  useEffect(
    () => () => {
      sign.emissiveMap?.dispose();
      sign.dispose();
    },
    [sign],
  );
  useFrame((_, delta) => {
    const lit = signRef?.current === true;
    const target = lit ? SEATBELT_SIGN.litGlow : SEATBELT_SIGN.offGlow;
    const step = (SEATBELT_SIGN.litGlow * delta) / SEATBELT_SIGN.fadeSeconds;
    const now = sign.emissiveIntensity;
    sign.emissiveIntensity =
      now < target ? Math.min(target, now + step) : Math.max(target, now - step);
  });

  const readingPoolMaterial = useMemo(
    () =>
      new MeshBasicMaterial({
        color: new Color(C.mood.pool).multiplyScalar(C.mood.readingGlow),
        map: maps.pool,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [maps],
  );
  useEffect(() => () => readingPoolMaterial.dispose(), [readingPoolMaterial]);

  /* Every row's instance: its class's row kit moved back a pitch a row. */
  const rowMeshes = useRef(new Map<string, { mesh: InstancedMesh; at: readonly number[] }>());
  useLayoutEffect(() => {
    const m = new Matrix4();
    const shade = new Color();
    for (const { mesh, at } of rowMeshes.current.values()) {
      at.forEach((r, i) => {
        mesh.setMatrixAt(i, m.makeTranslation(0, 0, -r * C.pitch));
        mesh.setColorAt(i, shade.setScalar(cabinFalloff(cabinRowZ(r))));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [kit, materials]);

  /* The bin doors: one per row and side, each turned about its own hinge. */
  const lids = useRef<InstancedMesh | null>(null);
  const scratch = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      at: new Vector3(),
      one: new Vector3(1, 1, 1),
    }),
    [],
  );
  const clock = useRef(0);
  useFrame((_, delta) => {
    const mesh = lids.current;
    if (mesh === null) return;
    clock.current += delta;
    let i = 0;
    for (let r = 0; r < C.rows; r += 1) {
      for (const side of [1, -1] as const) {
        const open =
          (C.openBins as readonly number[]).includes(r) && (side === 1 || r === C.stuckBin);
        let swing = 0;
        if (r === C.stuckBin) {
          /* Somebody keeps shutting it; the case keeps pushing it back. */
          const beat = clock.current % 3.2;
          swing =
            beat < 0.25
              ? STUCK * (beat / 0.25)
              : STUCK * (0.85 + 0.15 * Math.cos((beat - 0.25) * 9) * Math.exp(-(beat - 0.25) * 3));
        } else if (open) {
          swing = OPEN;
        }
        const [x, y, z] = binHinge(side, r);
        /* Down the aisle face, swung up and over the aisle: z first, then the far side flipped. */
        scratch.e.set(0, side === 1 ? 0 : Math.PI, -swing);
        scratch.q.setFromEuler(scratch.e);
        scratch.m.compose(scratch.at.set(x, y, z), scratch.q, scratch.one);
        mesh.setMatrixAt(i, scratch.m);
        i += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const plain = materials.get('plastic');
  const lit = materials.get('lit');
  const placard = materials.get('placard');
  return (
    <group ref={root}>
      <Crowd
        peopleRef={crowdRef}
        capacity={C.rows * 6}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        castRef={castRef}
      />
      {kit.rows.map(({ cls, at, slot, geometry }) => {
        const mat = materials.get(slot);
        if (mat === undefined) return null;
        const key = `${cls}-${slot}`;
        return (
          <instancedMesh
            key={key}
            ref={(mesh: InstancedMesh | null) => {
              if (mesh === null) rowMeshes.current.delete(key);
              else rowMeshes.current.set(key, { mesh, at });
            }}
            args={[geometry, mat, at.length]}
            frustumCulled={false}
          />
        );
      })}
      {kit.shell.map(({ slot, geometry }) => {
        const mat = materials.get(slot);
        return mat === undefined ? null : (
          <mesh key={`shell-${slot}`} geometry={geometry} material={mat} />
        );
      })}
      {entry &&
        kit.way.map(({ slot, geometry }) => {
          const mat = materials.get(slot);
          return mat === undefined ? null : (
            <mesh key={`way-${slot}`} geometry={geometry} material={mat} />
          );
        })}
      {plain !== undefined && <mesh geometry={kit.life} material={plain} />}
      {plain !== undefined && service && <mesh geometry={kit.trolley} material={plain} />}
      <mesh geometry={kit.signs} material={sign} />
      {lit !== undefined && <mesh geometry={kit.lights} material={lit} />}
      {placard !== undefined && <mesh geometry={kit.placards} material={placard} />}
      <mesh geometry={kit.pools} material={readingPoolMaterial} />
      {plain !== undefined && (
        <instancedMesh ref={lids} args={[kit.lid, plain, C.rows * 2]} frustumCulled={false} />
      )}
      <Suspense fallback={null}>
        <CabinPeople free={free} service={service} />
      </Suspense>
    </group>
  );
}
