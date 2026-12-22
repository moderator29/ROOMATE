/**
 * The driven car's exhaust and spray (`driveAir.ts`), and the light its lamps
 * throw on the road. Two draws, and only while somebody is driving.
 *
 * The fleet lights the road for every car it draws (`vehicle/glow.ts`), but
 * the hero car is not one of them: at night the player's own was the only
 * car on the street whose headlamps lit nothing. A wet road carries the same
 * light further and brighter.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  NormalBlending,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import { DRIVE_FEEL, HERO_CAR, vehicleKind } from '@roomate/content';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { VehicleGlow } from '../vehicle/glow.ts';
import { STREET_WET } from '../detailMap.ts';
import { createDriveAir } from './driveAir.ts';

const VERTEX = `
attribute float aSize;
attribute float aFade;
uniform float uPx;
varying float vFade;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = uPx * aSize / max(0.2, -view.z);
  vFade = aFade;
}`;

const FRAGMENT = `
uniform vec3 uTint;
varying float vFade;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.1, 1.0, d)) * vFade;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uTint, a);
}`;

const POOL = DRIVE_FEEL.air.pool;
const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const at = new Vector3();
const turn = new Quaternion();
const matrix = new Matrix4();

export interface DriveAirProps {
  readonly drivenRef: { readonly current: DrawnVehicle | null };
  /** Breath weather: exhaust shows. */
  readonly cold: boolean;
  /** How far up the night is, 0 to 1: vapour is not lit by a sun that has set. */
  readonly night: number;
}

export function DriveAir({ drivenRef, cold, night }: DriveAirProps): React.JSX.Element {
  const air = useMemo(() => createDriveAir(), []);
  const { geometry, material } = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(POOL * 3), 3));
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(POOL), 1));
    g.setAttribute('aFade', new BufferAttribute(new Float32Array(POOL), 1));
    const m = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: { uPx: { value: 900 }, uTint: { value: new Vector3(1, 1, 1) } },
    });
    return { geometry: g, material: m };
  }, []);
  const glow = useMemo(() => new VehicleGlow(1), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      glow.dispose();
    },
    [geometry, material, glow],
  );

  useFrame(({ size, viewport }, delta) => {
    const pose = drivenRef.current;
    const uPx = material.uniforms.uPx;
    if (uPx !== undefined) uPx.value = size.height * viewport.dpr * 0.9;
    const lit = 0.95 - 0.5 * night;
    (material.uniforms.uTint?.value as Vector3 | undefined)?.set(lit, lit, lit * 1.04);
    if (pose === null) {
      glow.hide(0);
      return;
    }
    const kind = vehicleKind(pose.kindId);
    const wet = STREET_WET.value;
    air.step(
      {
        x: pose.x,
        z: pose.z,
        facing: pose.facing,
        speedMps: pose.sound?.speedMps ?? 0,
        throttle: pose.sound?.throttle ?? 0,
        engine: pose.sound !== undefined,
        cold,
        wet,
      },
      kind,
      Math.min(delta, DRIVE_FEEL.frameMaxSeconds),
    );
    const position = geometry.getAttribute('position');
    const sizes = geometry.getAttribute('aSize');
    const fades = geometry.getAttribute('aFade');
    air.puffs.forEach((puff, i) => {
      const k = puff.life > 0 ? Math.min(1, puff.age / puff.life) : 1;
      position.setXYZ(i, puff.x, puff.y, puff.z);
      sizes.setX(i, puff.startM + (puff.endM - puff.startM) * Math.sqrt(k));
      fades.setX(i, puff.opacity * Math.min(1, k / 0.1) * (1 - k) * (1 - k));
    });
    position.needsUpdate = true;
    sizes.needsUpdate = true;
    fades.needsUpdate = true;

    /* The fleet lights the road for the kinds it draws; the hero car's is lit here. */
    if (pose.kindId !== HERO_CAR.street.kind) {
      glow.hide(0);
      return;
    }
    matrix.compose(at.set(pose.x, 0, pose.z), turn.setFromAxisAngle(UP, pose.facing), ONE);
    const carry = 1 + 0.35 * wet;
    glow.write(
      0,
      pose.kindId,
      matrix,
      Math.min(1, (pose.lamps?.head ?? 0) * carry),
      Math.min(1, (pose.lamps?.tail ?? 0) * carry),
    );
  });

  return (
    <group name="drive-air">
      <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />
      <primitive object={glow.mesh} />
    </group>
  );
}
