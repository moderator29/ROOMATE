/**
 * The atrium's digital ad screens (`MALL_AD_SCREENS`): thin black-steel
 * frames hung from the slab edges, each showing the mall's own tenants' ads
 * in turn. All the ads are painted once into one tall canvas strip; a screen
 * shows one cell of it and slides to the next every few seconds, each screen
 * a step behind its neighbour so they never change together. Lit at full
 * strength and untouched by the tone map, like a real LED panel.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { type CanvasTexture, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { MALL_AD, MALL_AD_SCREENS } from '@roomate/content';
import { adBrands, adStrip } from './adStrip.ts';

function AdScreen({
  index,
  count,
  strip,
}: {
  readonly index: number;
  readonly count: number;
  readonly strip: CanvasTexture;
}): React.JSX.Element {
  const screen = MALL_AD_SCREENS[index];
  const texture = useMemo(() => {
    const own = strip.clone();
    own.needsUpdate = true;
    return own;
  }, [strip]);
  const material = useMemo(
    () => new MeshBasicMaterial({ map: texture, toneMapped: false }),
    [texture],
  );
  useEffect(
    () => () => {
      texture.dispose();
      material.dispose();
    },
    [texture, material],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 2.3;
    const step = Math.floor(t / MALL_AD.hold);
    const into = t - step * MALL_AD.hold;
    const ease = into < MALL_AD.slide ? 0.5 - 0.5 * Math.cos((Math.PI * into) / MALL_AD.slide) : 1;
    const cell = (step + index * 5 - 1 + ease) % count;
    /* Wrapping repeats the strip, so a fraction past the last cell is the first. */
    /* Rows run top to bottom on the canvas; UV v runs bottom up. */
    texture.offset.y = 1 - (cell + 1) / count;
  });
  if (screen === undefined) return <group />;
  const turn = screen.faces === 1 ? 0 : Math.PI;
  return (
    <group position={[screen.x, screen.y, screen.z]} rotation={[0, turn, 0]}>
      <mesh material={FRAME} position={[0, 0, -0.04]}>
        <boxGeometry args={[MALL_AD.width + 0.12, MALL_AD.height + 0.12, 0.08]} />
      </mesh>
      <mesh material={FRAME} position={[0, MALL_AD.height / 2 + 0.6, -0.04]}>
        <boxGeometry args={[0.04, 1.2, 0.04]} />
      </mesh>
      <mesh geometry={PANEL} material={material} position={[0, 0, 0.002]} />
    </group>
  );
}

const FRAME = new MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.35, metalness: 0.7 });
const PANEL = new PlaneGeometry(MALL_AD.width, MALL_AD.height);

export function AdScreens(): React.JSX.Element {
  const brands = useMemo(() => adBrands(), []);
  const strip = useMemo(() => adStrip(brands), [brands]);
  useEffect(() => () => strip.dispose(), [strip]);
  return (
    <group>
      {MALL_AD_SCREENS.map((screen, i) => (
        <AdScreen
          key={`${String(screen.x)}:${String(screen.z)}:${String(screen.y)}`}
          index={i}
          count={brands.length}
          strip={strip}
        />
      ))}
    </group>
  );
}
