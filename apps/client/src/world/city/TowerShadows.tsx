/**
 * The towers' long shadows across the street at a low sun.
 *
 * The sun's shadow map (`render/foundation`) covers the few dozen metres
 * round the player, so by itself a tower two blocks away throws no shadow,
 * and golden hour loses the long dark stripes across the boulevard that
 * make ref 12 of 15 December. So the towers' ground shadows
 * (`towerShadows` in `@roomate/world`) are painted into one picture, laid
 * on the ground as a single soft dark sheet, and faded out near the player
 * where the real shadow map takes over. Repainted when the sun moves a step,
 * a few towers a frame (`shadowPainter.ts`), and blended in; not at all while
 * nobody could see them. One draw call.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { CITY_SKY_VEIL, TOWER_SHADOW } from '@roomate/content';
import type { TowerBox } from '@roomate/world';
import { outdoorSun } from '../../scene/lighting/outdoorSun.ts';
import { createShadowPainter, type ShadowPainter, type Sheet } from './shadowPainter.ts';

type Vec3 = readonly [number, number, number];

interface TowerShadowsProps {
  readonly boxes: readonly TowerBox[];
  readonly hour: number;
  /** How much cloud is over the sun, 0 to 1. */
  readonly cloud?: number;
  readonly focusRef: { readonly current: Vec3 };
}

function sheet(): Sheet & { readonly canvas: HTMLCanvasElement } {
  const canvas = document.createElement('canvas');
  canvas.width = TOWER_SHADOW.texels;
  canvas.height = TOWER_SHADOW.texels;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('No canvas to paint the shadows on.');
  return { canvas, context };
}

/** The picture on the ground and the one that takes over from it, turn about. */
function pictures() {
  const pair = [sheet(), sheet()] as const;
  const textures = [new CanvasTexture(pair[0].canvas), new CanvasTexture(pair[1].canvas)] as const;
  return { pair, textures, now: 0 as 0 | 1, share: { value: 0 } };
}

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function TowerShadows({
  boxes,
  hour,
  cloud = 0,
  focusRef,
}: TowerShadowsProps): React.JSX.Element {
  const step = Math.round(hour / TOWER_SHADOW.stepHours) * TOWER_SHADOW.stepHours;
  const toSun = useMemo(() => outdoorSun(step).toLight, [step]);

  const drawn = useMemo(() => pictures(), []);
  const painter = useMemo(() => createShadowPainter(boxes, sheet()), [boxes]);
  const geometry = useMemo(() => new PlaneGeometry(TOWER_SHADOW.span, TOWER_SHADOW.span), []);
  const focus = useMemo(() => ({ value: new Vector3() }), []);
  const material = useMemo(() => {
    const made = new MeshBasicMaterial({
      color: new Color('#0b1020'),
      alphaMap: drawn.textures[0],
      transparent: true,
      depthWrite: false,
    });
    /* Faded out round the player, where the sun's shadow map draws the real thing. */
    made.onBeforeCompile = (shader) => {
      shader.uniforms.uFocus = focus;
      shader.uniforms.uOther = { value: drawn.textures[1] };
      shader.uniforms.uShare = drawn.share;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'varying vec3 vGround;\nvoid main() {')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          'void main() {',
          'uniform vec3 uFocus;\nuniform sampler2D uOther;\nuniform float uShare;\nvarying vec3 vGround;\nvoid main() {',
        )
        .replace(
          '#include <alphamap_fragment>',
          `diffuseColor.a *= mix(texture2D(alphaMap, vAlphaMapUv).g, texture2D(uOther, vAlphaMapUv).g, uShare);\ndiffuseColor.a *= smoothstep(${TOWER_SHADOW.fadeFrom.toFixed(1)}, ${TOWER_SHADOW.fadeTo.toFixed(1)}, distance(vGround.xz, uFocus.xz));`,
        );
    };
    return made;
  }, [drawn, focus]);

  useEffect(
    () => () => {
      for (const texture of drawn.textures) texture.dispose();
      geometry.dispose();
      material.dispose();
    },
    [drawn, geometry, material],
  );

  const height = toSun[1] / Math.hypot(toSun[0], toSun[1], toSun[2]);
  const opacity =
    TOWER_SHADOW.strength *
    (1 - cloud * (1 - CITY_SKY_VEIL.sunlight)) *
    smoothstep(TOWER_SHADOW.lowSun, TOWER_SHADOW.fullSun, height);
  useEffect(() => {
    material.opacity = opacity;
  }, [material, opacity]);

  const visible = opacity > 0.01;
  const painted = useRef<ShadowPainter | null>(null);
  useEffect(() => {
    if (!visible) return;
    painter.aim(toSun);
    /* The first one is wanted at once: nobody is looking yet. */
    if (painted.current === painter) return;
    painted.current = painter;
    painter.finish(drawn.pair[drawn.now]);
    drawn.textures[drawn.now].needsUpdate = true;
  }, [painter, drawn, toSun, visible]);

  useFrame((_, delta) => {
    const [x, y, z] = focusRef.current;
    focus.value.set(x, y, z);
    const { share, now } = drawn;
    if (share.value !== now) {
      const by = delta / TOWER_SHADOW.blendSeconds;
      share.value = now === 1 ? Math.min(1, share.value + by) : Math.max(0, share.value - by);
      return;
    }
    const other = now === 0 ? 1 : 0;
    if (!painter.step(drawn.pair[other])) return;
    drawn.textures[other].needsUpdate = true;
    drawn.now = other;
  });

  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, TOWER_SHADOW.lift, 0]}
      visible={visible}
      renderOrder={1}
    />
  );
}
