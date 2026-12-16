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
  type BufferGeometry,
  Euler,
  type InstancedMesh,
  Matrix4,
  type Material,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { AIRLINER_CABIN as C, SEATBELT_SIGN } from '@roomate/content';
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
  rowPlacards,
  seatbeltSigns,
  trayDown,
  trolley,
  type CabinSlot,
} from './cabinKit.ts';
import { CabinPeople, type CabinSeat } from './CabinPeople.tsx';
import {
  cabinBrandTexture,
  exitSignTexture,
  flightMapTexture,
  rowPlacardTexture,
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
];

/** How far an open bin's door swings up, radians, and the stuck one's bounce. */
const OPEN = 1.25;
const STUCK = 0.32;

export interface AirlinerCabinProps {
  /** On the ground the windows show the field; in the air, cloud. */
  readonly airborne: boolean;
  /** The player's own seat, left empty for him; none in the studio. */
  readonly free?: CabinSeat | null;
  /** The trolley and the crew out serving in the aisle; otherwise the crew greets at the door. */
  readonly service?: boolean;
  /** The entry, the galley and the jet bridge ahead of the forward bulkhead. */
  readonly entry?: boolean;
  /** Whether the seatbelt signs are lit, read every frame; unlit without it. */
  readonly signRef?: { readonly current: boolean };
}

function material(slot: CabinSlot, maps: ReturnType<typeof useMaps>): Material {
  switch (slot) {
    case 'cloth':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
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
        emissive: '#fff4e2',
        emissiveIntensity: 2,
        toneMapped: false,
      });
    case 'shell':
      return new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.6,
        emissive: '#fff8ee',
        emissiveIntensity: 0.12,
      });
    default:
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  }
}

function useMaps(airborne: boolean): {
  readonly map: ReturnType<typeof flightMapTexture>;
  readonly window: ReturnType<typeof windowTexture>;
  readonly brand: ReturnType<typeof cabinBrandTexture>;
  readonly placard: ReturnType<typeof rowPlacardTexture>;
  readonly exit: ReturnType<typeof exitSignTexture>;
} {
  const map = useMemo(() => flightMapTexture(), []);
  const window = useMemo(() => windowTexture(airborne), [airborne]);
  const brand = useMemo(() => cabinBrandTexture(), []);
  const placard = useMemo(() => rowPlacardTexture(), []);
  const exit = useMemo(() => exitSignTexture(), []);
  useEffect(() => () => map?.dispose(), [map]);
  useEffect(() => () => window?.dispose(), [window]);
  useEffect(() => () => brand?.dispose(), [brand]);
  useEffect(() => () => placard?.dispose(), [placard]);
  useEffect(() => () => exit?.dispose(), [exit]);
  return { map, window, brand, placard, exit };
}

export function AirlinerCabin({
  airborne,
  free = null,
  service = true,
  entry = false,
  signRef,
}: AirlinerCabinProps): React.JSX.Element {
  const maps = useMaps(airborne);
  /* The player's own seat is left bare: no blanket where he sits down. */
  const freeRow = free?.row ?? -1;
  const freeSeat = free?.seat ?? -1;
  const kit = useMemo(() => {
    const built = buildCabinKit();
    const rows = built.classes.flatMap((kit) =>
      SLOTS.flatMap((slot) => {
        const geometry = joinedCabinSlot(kit.row, slot);
        return geometry === null ? [] : [{ cls: kit.cls, at: kit.rows, slot, geometry }];
      }),
    );
    const shell = SLOTS.flatMap((slot) => {
      const geometry = joinedCabinSlot(built.shell, slot);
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

  /* Every row's instance: its class's row kit moved back a pitch a row. */
  const rowMeshes = useRef(new Map<string, { mesh: InstancedMesh; at: readonly number[] }>());
  useLayoutEffect(() => {
    const m = new Matrix4();
    for (const { mesh, at } of rowMeshes.current.values()) {
      at.forEach((r, i) => mesh.setMatrixAt(i, m.makeTranslation(0, 0, -r * C.pitch)));
      mesh.instanceMatrix.needsUpdate = true;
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
    <group>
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
      {plain !== undefined && (
        <instancedMesh ref={lids} args={[kit.lid, plain, C.rows * 2]} frustumCulled={false} />
      )}
      <Suspense fallback={null}>
        <CabinPeople free={free} service={service} />
      </Suspense>
    </group>
  );
}
