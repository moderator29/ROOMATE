/**
 * The render foundation on one plaza, for review (`/render.html`).
 *
 *   /render.html?district=downtown&hour=18.5
 *   /render.html?district=downtown&hour=18.5&sky=physical
 *   /render.html?district=downtown&hour=21&wet=0.8
 *   /render.html?district=downtown&hour=13&plants=1   (Larkhill's planting behind the plaza)
 *
 * Every PBR set on the ground, a mirror ball, a lacquer ball, a matte ball
 * and a few plaster blocks with shadows, lit by the district's sky at that
 * hour, fogged and graded the way a real scene would be. Developer tool.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { MeshStandardMaterial, PCFShadowMap, PlaneGeometry } from 'three';
import { LOOK_DISTRICTS, PBR_SETS, type LookDistrict, type PbrSetId } from '@roomate/content';
import { PostStack } from '../../PostStack.tsx';
import { Planting } from '../../../world/landscape/Planting.tsx';
import { SCENES } from '../../../world/landscape/preview/scenes.ts';
import { useGraphicsTier } from '../../graphicsTier.ts';
import { FarGround } from '../FarGround.tsx';
import { RenderFoundation } from '../RenderFoundation.tsx';
import { useAnisotropy, useGradeLut, useLook, usePbrSet } from '../hooks.ts';
import { usePhysicalSky } from '../usePhysicalSky.ts';
import { wearPbr } from '../pbr.ts';
import { makeWetSurface } from '../wetSurface.ts';

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

const SLAB = 8;

/** `&wet=0.8` soaks the slabs (`wetSurface.ts`); 0 to 1. */
const WETNESS = Number(query('wet') ?? '0') || 0;
/** Larkhill's planting, so leaf edges can be checked through the post stack. */
const PLANTS = query('plants') === '1' ? SCENES.larkhill('temperate').plants : [];

function Slab({ id, x }: { readonly id: PbrSetId; readonly x: number }): React.JSX.Element {
  const maps = usePbrSet(id);
  const anisotropy = useAnisotropy();
  const geometry = useMemo(() => new PlaneGeometry(SLAB, SLAB * 3), []);
  const material = useMemo(() => {
    const made = new MeshStandardMaterial({ color: '#b9b4ad', roughness: 0.8 });
    if (maps !== null) wearPbr(made, id, maps, { metres: [SLAB, SLAB * 3], anisotropy });
    if (WETNESS > 0) makeWetSurface(made).setWetness(WETNESS);
    return made;
  }, [id, maps, anisotropy]);
  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[x, 0, -SLAB]}
      receiveShadow
    />
  );
}

interface PlazaProps {
  readonly district: LookDistrict;
  readonly hour: number;
  readonly physical: boolean;
}

function Plaza({ district, hour, physical }: PlazaProps) {
  const focus = useRef<readonly [number, number, number]>([0, 0, -6]);
  const { settings } = useGraphicsTier();
  const look = useLook(district, hour);
  const lut = useGradeLut(look.grade);
  const sky = usePhysicalSky(hour, look.band, physical && settings.post);
  const sets = Object.keys(PBR_SETS) as PbrSetId[];
  return (
    <>
      <RenderFoundation
        district={district}
        hour={hour}
        focusRef={focus}
        parts={{ backdrop: district !== 'interior' && sky === undefined }}
      />
      {sky === undefined ? null : <FarGround />}
      <hemisphereLight args={['#dfe8ff', '#5a5048', 0.25]} />
      {sets.map((id, i) => (
        <Slab key={id} id={id} x={(i - (sets.length - 1) / 2) * SLAB} />
      ))}
      <mesh position={[-3, 1, -4]} castShadow>
        <sphereGeometry args={[1, 64, 32]} />
        <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.05} />
      </mesh>
      <mesh position={[0, 1, -4]} castShadow>
        <sphereGeometry args={[1, 64, 32]} />
        <meshPhysicalMaterial color="#6b1f2a" roughness={0.25} clearcoat={1} />
      </mesh>
      <mesh position={[3, 1, -4]} castShadow>
        <sphereGeometry args={[1, 64, 32]} />
        <meshStandardMaterial color="#e9e1d3" roughness={0.9} />
      </mesh>
      {[-9, -4, 4, 9].map((x, i) => (
        <mesh key={x} position={[x, 2 + i, -18 - i * 6]} castShadow receiveShadow>
          <boxGeometry args={[4, 4 + i * 2, 4]} />
          <meshStandardMaterial color="#d8cfc2" roughness={0.85} />
        </mesh>
      ))}
      {PLANTS.length === 0 ? null : (
        <group position={[0, 0, -14]}>
          <Planting plants={PLANTS} />
        </group>
      )}
      {settings.post ? <PostStack settings={settings} lut={lut} sky={sky} /> : null}
    </>
  );
}

/**
 * `&still=1` draws a frame every half second instead of every frame, so a
 * software renderer leaves the page idle long enough for the sky's tables
 * to be built (they are built in idle moments).
 */
function Slow(): null {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const timer = window.setInterval(() => invalidate(), 500);
    return () => window.clearInterval(timer);
  }, [invalidate]);
  return null;
}

export function FoundationHarness(): React.JSX.Element {
  const still = query('still') === '1';
  const asked = query('district');
  const district = LOOK_DISTRICTS.find((d) => d === asked) ?? 'downtown';
  const hour = Number(query('hour') ?? '11');
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 2]}
      frameloop={still ? 'demand' : 'always'}
      camera={{ position: [0, 3.2, 6], fov: 50, near: 0.1, far: 600 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.8, -8)}
    >
      <Plaza
        district={district}
        hour={Number.isFinite(hour) ? hour : 11}
        physical={query('sky') === 'physical'}
      />
      {still ? <Slow /> : null}
    </Canvas>
  );
}
