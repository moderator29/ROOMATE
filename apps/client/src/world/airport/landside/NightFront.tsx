/**
 * The terminal front after dark (`AIRPORT_NIGHT_FRONT`): a warm orange line
 * along the canopy's edge washing its underside, blue light in the glazing,
 * a wet kerb road with a coloured streak under every light, and a lit
 * clock hung under the canopy between the doors. By day the line is a
 * plain trim, the streaks are gone and the clock is a clock.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  type InstancedMesh,
} from 'three';
import { AIRPORT_NIGHT_FRONT } from '@roomate/content';
import { LANDSIDE } from '../buildings/landsidePlan.ts';
import { setLandsideNight } from '../buildings/structureMaterials.ts';
import { paintClockFace } from '../brand/airportSigns.ts';
import { frontSpan, nightStreaks } from './nightStreaks.ts';

const LOOK = AIRPORT_NIGHT_FRONT;
const CANOPY = LANDSIDE.canopy;
const UNDERSIDE_Y = CANOPY.y - 0.25;
const ROAD_Y = 0.086;

/** A canvas texture, painted once by `paint`. */
function painted(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g !== null) paint(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A streak of light on wet asphalt: bright at the kerb, broken into ripples, gone by the far lane. */
function streakTexture(): CanvasTexture {
  return painted(32, 128, (g) => {
    for (let y = 0; y < 128; y += 1) {
      const t = y / 128;
      const fade = Math.pow(1 - t, 1.6);
      const ripple = 0.65 + 0.35 * Math.sin(y * 0.9) * Math.sin(y * 0.23);
      const across = g.createLinearGradient(0, 0, 32, 0);
      const a = fade * ripple;
      across.addColorStop(0, 'rgba(255,255,255,0)');
      across.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`);
      across.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = across;
      g.fillRect(0, y, 32, 1);
    }
  });
}

/** The soft wash the canopy line throws on the underside: bright at the edge, fading in. */
function washTexture(): CanvasTexture {
  return painted(4, 64, (g) => {
    const wash = g.createLinearGradient(0, 0, 0, 64);
    wash.addColorStop(0, 'rgba(255,255,255,1)');
    wash.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = wash;
    g.fillRect(0, 0, 4, 64);
  });
}

function Streaks(): React.JSX.Element {
  const streaks = useMemo(nightStreaks, []);
  const kit = useMemo(() => {
    const geometry = new PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    const map = streakTexture();
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    });
    return { geometry, material, map };
  }, []);
  useEffect(
    () => () => {
      kit.geometry.dispose();
      kit.material.dispose();
      kit.map.dispose();
    },
    [kit],
  );
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const o = new Object3D();
    const colour = new Color();
    const s = LOOK.streaks;
    const lanes = [
      { z: LANDSIDE.kerbRoad[0], share: 1 },
      { z: LANDSIDE.throughRoad[0], share: s.farShare },
    ];
    lanes.forEach((lane, l) => {
      streaks.forEach((streak, i) => {
        /* The plane's v runs -z to +z after the turn; flip it so the bright end sits nearest the light. */
        o.position.set(streak.x, ROAD_Y, lane.z + s.lengthM / 2);
        o.scale.set(s.widthM, 1, -s.lengthM);
        o.updateMatrix();
        const at = l * streaks.length + i;
        mesh.setMatrixAt(at, o.matrix);
        mesh.setColorAt(
          at,
          colour.set(streak.colour).multiplyScalar(s.strength * streak.weight * lane.share),
        );
      });
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [streaks, kit]);
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geometry, kit.material, streaks.length * 2]}
      renderOrder={1}
      name="airport-wet-streaks"
    />
  );
}

function CanopyLine({ night }: { readonly night: boolean }): React.JSX.Element {
  const [x0, x1] = frontSpan();
  const line = LOOK.canopyLine;
  const wash = useMemo(washTexture, []);
  useEffect(() => () => wash.dispose(), [wash]);
  const mid = (x0 + x1) / 2;
  const span = x1 - x0;
  return (
    <group name="airport-canopy-line">
      <mesh position={[mid, UNDERSIDE_Y + line.heightM / 2, CANOPY.z1 + 0.03]}>
        <boxGeometry args={[span, line.heightM, 0.06]} />
        <meshBasicMaterial color={night ? line.colour : line.dayColour} toneMapped={false} />
      </mesh>
      {night ? (
        <mesh
          position={[mid, UNDERSIDE_Y - 0.01, CANOPY.z1 - line.glowDepthM / 2]}
          rotation-x={Math.PI / 2}
        >
          <planeGeometry args={[span, line.glowDepthM]} />
          <meshBasicMaterial
            map={wash}
            color={new Color(line.colour).multiplyScalar(0.8)}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ) : null}
    </group>
  );
}

/** The station clock under the canopy, both faces lit at night, telling the sim's time. */
function KerbClock({
  night,
  minute,
}: {
  readonly night: boolean;
  readonly minute: () => number;
}): React.JSX.Element {
  const c = LOOK.clock;
  const texture = useMemo(() => painted(256, 256, () => undefined), []);
  useEffect(() => () => texture.dispose(), [texture]);
  const shown = useRef(-1);
  useFrame(() => {
    const now = Math.floor(minute());
    if (now === shown.current || !(texture.image instanceof HTMLCanvasElement)) return;
    shown.current = now;
    paintClockFace(texture.image, now, c.face, c.ink);
    texture.needsUpdate = true;
  });
  const rod = UNDERSIDE_Y - c.at[1] - c.radiusM;
  return (
    <group position={[c.at[0], c.at[1], c.at[2]]} name="airport-kerb-clock">
      <mesh position={[0, c.radiusM + rod / 2, 0]}>
        <cylinderGeometry args={[0.025, 0.025, rod, 8]} />
        <meshStandardMaterial color="#8d949b" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[c.radiusM + 0.05, c.radiusM + 0.05, 0.14, 32]} />
        <meshStandardMaterial color="#25282c" metalness={0.5} roughness={0.4} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position={[0, 0, side * 0.075]} rotation-y={side > 0 ? 0 : Math.PI}>
          <circleGeometry args={[c.radiusM, 40]} />
          <meshBasicMaterial
            map={texture}
            toneMapped={false}
            color={night ? '#ffffff' : '#dcd8cf'}
          />
        </mesh>
      ))}
    </group>
  );
}

export function NightFront({
  hour,
  minute,
}: {
  readonly hour: number;
  readonly minute: () => number;
}): React.JSX.Element {
  const night = hour < 7 || hour >= 17.5;
  useEffect(() => {
    setLandsideNight(night);
  }, [night]);
  return (
    <group name="airport-night-front">
      <CanopyLine night={night} />
      <KerbClock night={night} minute={minute} />
      {night ? <Streaks /> : null}
    </group>
  );
}
