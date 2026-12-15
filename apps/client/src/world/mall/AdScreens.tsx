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
import {
  CanvasTexture,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import {
  MALL_AD,
  MALL_AD_SCREENS,
  MALL_KIOSKS,
  MALL_UNITS,
  mallLetBrands,
  type Brand,
} from '@roomate/content';

const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';
const CELL_W = 512;
const CELL_H = Math.round((CELL_W * MALL_AD.height) / MALL_AD.width);

/** One ad: the brand's colour field, a sweep of its accent, its name and its line. */
function paintAd(g: CanvasRenderingContext2D, brand: Brand, top: number): void {
  const { primary, secondary, accent } = brand.palette;
  const field = g.createLinearGradient(0, top, CELL_W, top + CELL_H);
  field.addColorStop(0, primary);
  field.addColorStop(1, secondary);
  g.fillStyle = field;
  g.fillRect(0, top, CELL_W, CELL_H);
  g.fillStyle = accent;
  g.globalAlpha = 0.85;
  g.beginPath();
  g.arc(CELL_W * 0.86, top + CELL_H * 0.5, CELL_H * 0.62, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = '#fffaf0';
  g.textBaseline = 'middle';
  g.font = `800 ${String(Math.round(CELL_H * 0.26))}px ${TYPE}`;
  g.fillText(brand.name, CELL_W * 0.07, top + CELL_H * 0.4, CELL_W * 0.7);
  g.font = `600 ${String(Math.round(CELL_H * 0.12))}px ${TYPE}`;
  g.fillText(brand.tagline, CELL_W * 0.07, top + CELL_H * 0.66, CELL_W * 0.68);
}

function adStrip(brands: readonly Brand[]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W;
  canvas.height = CELL_H * brands.length;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  brands.forEach((brand, i) => {
    paintAd(g, brand, i * CELL_H);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.repeat.set(1, 1 / brands.length);
  return texture;
}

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
  const brands = useMemo(() => mallLetBrands([...MALL_UNITS, ...MALL_KIOSKS]), []);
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
