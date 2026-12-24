/**
 * The towers' long shadows across the street at a low sun.
 *
 * The sun's shadow map (`render/foundation`) covers the few dozen metres
 * round the player, so by itself a tower two blocks away throws no shadow,
 * and golden hour loses the long dark stripes across the boulevard that
 * make ref 12 of 15 December. So the towers' ground shadows
 * (`towerShadows` in `@roomate/world`) are painted into one picture, laid
 * on the ground as a single soft dark sheet, and faded out near the player
 * where the real shadow map takes over (`shadowSheet.ts`). Repainted only when the sun moves
 * a step; one draw call.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, MeshBasicMaterial, Vector3 } from 'three';
import { CITY_SKY_VEIL, TOWER_SHADOW } from '@roomate/content';
import { towerShadows, type TowerBox } from '@roomate/world';
import { taskEach } from '../../perf/taskEach.ts';
import { outdoorSun } from '../../scene/lighting/outdoorSun.ts';
import { FOLLOW_GLSL, openSheet } from './shadowSheet.ts';

/** The sun is re-aimed every five minutes of game time, not every frame. */
const HOUR_STEP = 1 / 12;

type Vec3 = readonly [number, number, number];

interface TowerShadowsProps {
  readonly boxes: readonly TowerBox[];
  readonly hour: number;
  /** How much cloud is over the sun, 0 to 1. */
  readonly cloud?: number;
  readonly focusRef: { readonly current: Vec3 };
}

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Towers whose shadows are worked out and painted in one go: a few milliseconds of work. */
const AT_ONCE = 200;

function spareCanvas(): HTMLCanvasElement {
  const made = document.createElement('canvas');
  made.width = TOWER_SHADOW.texels;
  made.height = TOWER_SHADOW.texels;
  return made;
}

/**
 * Paints the shadows white on clear, a few hundred towers at a time beside
 * the picture in use, which is swapped only when the new one is whole. All at
 * once it stopped the game for a quarter of a second every time the sun moved
 * a step, which by day is every few seconds. Each shadow is filled by itself,
 * solid, so where two overlap they are as dark as one.
 */
function paintShadows(
  canvas: HTMLCanvasElement,
  boxes: readonly TowerBox[],
  toSun: Vec3,
  done: () => void,
): () => void {
  const aside = spareCanvas();
  const [paint, shown] = [aside.getContext('2d'), canvas.getContext('2d')];
  if (paint === null || shown === null) return () => undefined;
  const scale = TOWER_SHADOW.texels / TOWER_SHADOW.span;
  const half = TOWER_SHADOW.span / 2;
  paint.fillStyle = '#ffffff';
  let wanted = true;
  const jobs = Array.from({ length: Math.ceil(boxes.length / AT_ONCE) }, (_, i) => () => {
    if (!wanted) return;
    const some = boxes.slice(i * AT_ONCE, (i + 1) * AT_ONCE);
    for (const shadow of towerShadows(some, toSun, TOWER_SHADOW.reach)) {
      paint.beginPath();
      for (const [x, z] of shadow) paint.lineTo((x + half) * scale, (z + half) * scale);
      paint.fill();
    }
  });
  taskEach([
    ...jobs,
    () => {
      if (!wanted) return;
      /* A texel and a half of blur: the shadow of a tower is soft at this distance. */
      shown.globalCompositeOperation = 'copy';
      shown.filter = 'blur(1.5px)';
      shown.drawImage(aside, 0, 0);
      done();
    },
  ]);
  return () => {
    wanted = false;
  };
}

export function TowerShadows({
  boxes,
  hour,
  cloud = 0,
  focusRef,
}: TowerShadowsProps): React.JSX.Element {
  const step = Math.round(hour / HOUR_STEP) * HOUR_STEP;
  const aim = outdoorSun(step).toLight;
  /* The moon stands still all night: the same light is the same picture. */
  const toSun = useMemo<Vec3>(() => [aim[0], aim[1], aim[2]], [aim[0], aim[1], aim[2]]);

  const canvas = useMemo(spareCanvas, []);
  const texture = useMemo(() => new CanvasTexture(canvas), [canvas]);
  const geometry = useMemo(openSheet, []);
  const focus = useMemo(() => ({ value: new Vector3() }), []);
  const material = useMemo(() => {
    const made = new MeshBasicMaterial({
      color: new Color('#0b1020'),
      alphaMap: texture,
      transparent: true,
      depthWrite: false,
    });
    /* Faded out round the player, where the sun's shadow map draws the real thing. */
    made.onBeforeCompile = (shader) => {
      shader.uniforms.uFocus = focus;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'uniform vec3 uFocus;\nvarying vec3 vGround;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FOLLOW_GLSL}`)
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform vec3 uFocus;\nvarying vec3 vGround;\nvoid main() {')
        .replace(
          '#include <alphamap_fragment>',
          `#include <alphamap_fragment>\ndiffuseColor.a *= smoothstep(${TOWER_SHADOW.fadeFrom.toFixed(1)}, ${TOWER_SHADOW.fadeTo.toFixed(1)}, distance(vGround.xz, uFocus.xz));`,
        );
    };
    return made;
  }, [texture, focus]);

  const height = toSun[1] / Math.hypot(toSun[0], toSun[1], toSun[2]);
  const opacity =
    TOWER_SHADOW.strength *
    (1 - cloud * (1 - CITY_SKY_VEIL.sunlight)) *
    smoothstep(TOWER_SHADOW.lowSun, TOWER_SHADOW.fullSun, height);
  /* A high sun and the night have no long shadows: nothing is painted that nobody sees. */
  const shown = opacity > 0.01;
  useEffect(() => {
    if (!shown) return undefined;
    return paintShadows(canvas, boxes, toSun, () => {
      texture.needsUpdate = true;
    });
  }, [canvas, texture, boxes, toSun, shown]);

  useEffect(
    () => () => {
      texture.dispose();
      geometry.dispose();
      material.dispose();
    },
    [texture, geometry, material],
  );

  useEffect(() => {
    material.opacity = opacity;
  }, [material, opacity]);

  useFrame(() => {
    const [x, y, z] = focusRef.current;
    focus.value.set(x, y, z);
  });

  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, TOWER_SHADOW.lift, 0]}
      visible={shown}
      renderOrder={1}
    />
  );
}
