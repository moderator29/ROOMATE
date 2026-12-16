/**
 * Fabric banners hung down the atrium from the roof (`MALL_BANNERS`): two
 * lines of wayfinding each, painted into one small atlas and drawn as one
 * merged mesh, both faces readable. A breath of their own light so they
 * read against the skylight's glare by day and glow softly at night.
 */

import { useEffect, useMemo } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import {
  MALL_BANNERS,
  MALL_BANNER_SIZE,
  MALL_ROOF_Y,
  MALL_STOREY,
  type MallBanner,
} from '@roomate/content';

/** One cell per banner across the atlas, tall like the banner. */
const CELL_W = 128;
const CELL_H = 512;

function paintBanner(context: CanvasRenderingContext2D, banner: MallBanner, x: number): void {
  context.fillStyle = banner.ground;
  context.fillRect(x, 0, CELL_W, CELL_H);
  /* The pole pocket at the top, the hem band at the foot. */
  context.fillStyle = banner.accent;
  context.fillRect(x, 0, CELL_W, 14);
  context.fillRect(x, CELL_H - 46, CELL_W, 30);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = banner.ink;
  const [first, second] = banner.lines;
  context.font = `800 ${String(first.length > 6 ? 22 : 30)}px sans-serif`;
  context.fillText(first, x + CELL_W / 2, 120, CELL_W - 16);
  context.fillStyle = banner.accent;
  context.fillRect(x + 30, 146, CELL_W - 60, 5);
  context.fillStyle = banner.ink;
  context.font = `700 ${String(second.length > 6 ? 18 : 24)}px sans-serif`;
  context.fillText(second, x + CELL_W / 2, 178, CELL_W - 16);
  /* A large soft ring lower down: a graphic, not a logo. */
  context.strokeStyle = banner.accent;
  context.lineWidth = 9;
  context.beginPath();
  context.arc(x + CELL_W / 2, 320, 34, 0, Math.PI * 2);
  context.stroke();
}

function bannerAtlas(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W * MALL_BANNERS.length;
  canvas.height = CELL_H;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const context = canvas.getContext('2d');
  if (context === null) return texture;
  MALL_BANNERS.forEach((banner, i) => {
    paintBanner(context, banner, i * CELL_W);
  });
  texture.needsUpdate = true;
  return texture;
}

/** Every banner as a quad facing along the mall, so both galleries read it. */
function bannerGeometry(): BufferGeometry {
  const { width, drop, gap } = MALL_BANNER_SIZE;
  const top = MALL_ROOF_Y - MALL_STOREY.slab - gap;
  const position: number[] = [];
  const uv: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const cells = MALL_BANNERS.length;
  MALL_BANNERS.forEach((banner, i) => {
    const u0 = i / cells;
    const u1 = (i + 1) / cells;
    /* Two faces a hair apart, each wound and mapped to read the right way round. */
    for (const side of [1, -1]) {
      const start = position.length / 3;
      const corners: readonly (readonly [number, number, number, number])[] = [
        [-width / 2, top - drop, u0, 0],
        [width / 2, top - drop, u1, 0],
        [width / 2, top, u1, 1],
        [-width / 2, top, u0, 1],
      ];
      for (const [along, y, u, v] of corners) {
        /* The length of the atrium runs along X, so a banner faces up and down it. */
        position.push(banner.x + side * 0.004, y, banner.z - side * along);
        uv.push(u, v);
        normal.push(side, 0, 0);
      }
      index.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

export function MallBanners({ night }: { readonly night: number }): React.JSX.Element {
  const geometry = useMemo(() => bannerGeometry(), []);
  const map = useMemo(() => bannerAtlas(), []);
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        map,
        emissiveMap: map,
        roughness: 0.85,
      }),
    [map],
  );
  material.emissive.setScalar(0.22 + Math.min(1, Math.max(0, night)) * 0.4);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
    [geometry, material, map],
  );
  return <mesh geometry={geometry} material={material} />;
}
