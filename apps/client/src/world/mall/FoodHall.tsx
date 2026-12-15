/**
 * The food hall's light: the lit menu boxes along the feature wall, each the
 * menu of one of the hall's own counters, and the warm pools the pendant
 * clusters throw on the floor and the tables under them. The pools are soft
 * additive discs rather than real lamps, so thirty lamps cost two draw
 * calls and light every tier alike; the hall is lit in pools, not evenly.
 */

import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from 'three';
import {
  MALL_FOOD_COURT,
  MALL_FOOD_HALL,
  MALL_UNITS,
  foodHallClusters,
  foodHallMenuSpots,
  formatCoins,
  mallLevelY,
  mallTenantById,
  type Brand,
} from '@roomate/content';

const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';
const CELL_W = 512;
const CELL_H = Math.round(
  (CELL_W * MALL_FOOD_HALL.menuBoxes.height) / MALL_FOOD_HALL.menuBoxes.width,
);

/** The hall's counters that sell from a menu, in unit order. */
function menuBrands(): Brand[] {
  const out: Brand[] = [];
  for (const unit of MALL_UNITS) {
    if (unit.category !== 'food-court' || unit.brandId === null) continue;
    const brand = mallTenantById(unit.brandId);
    if (brand?.menu !== undefined && brand.menu.length > 0) out.push(brand);
  }
  return out.slice(0, MALL_FOOD_HALL.menuBoxes.count);
}

/** One box: the brand's band and name over three lines of its menu, on a warm lit ground. */
function paintMenu(g: CanvasRenderingContext2D, brand: Brand, top: number): void {
  g.fillStyle = '#f7efe2';
  g.fillRect(0, top, CELL_W, CELL_H);
  const band = CELL_H * 0.3;
  g.fillStyle = brand.palette.primary;
  g.fillRect(0, top, CELL_W, band);
  g.fillStyle = '#fffaf0';
  g.textBaseline = 'middle';
  g.font = `800 ${String(Math.round(band * 0.62))}px ${TYPE}`;
  g.fillText(brand.name, CELL_W * 0.05, top + band / 2, CELL_W * 0.9);
  const lines = (brand.menu ?? []).slice(0, 3);
  const row = (CELL_H - band) / 3;
  g.font = `600 ${String(Math.round(row * 0.46))}px ${TYPE}`;
  lines.forEach((line, i) => {
    const y = top + band + row * (i + 0.5);
    g.fillStyle = '#2b2622';
    g.textAlign = 'left';
    g.fillText(line.name, CELL_W * 0.05, y, CELL_W * 0.7);
    g.textAlign = 'right';
    g.fillText(formatCoins(line.priceMinor), CELL_W * 0.95, y);
  });
  g.textAlign = 'left';
}

function menuStrip(brands: readonly Brand[]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W;
  canvas.height = CELL_H * Math.max(1, brands.length);
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  brands.forEach((brand, i) => {
    paintMenu(g, brand, i * CELL_H);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function softDisc(): Texture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const fall = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fall.addColorStop(0, 'rgba(255,255,255,1)');
  fall.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  fall.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fall;
  g.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

/** Warm pools on the floor round each cluster and on the table under it. */
function usePools(): InstancedMesh {
  const pools = useMemo(() => {
    const h = MALL_FOOD_HALL;
    const y = mallLevelY(MALL_FOOD_COURT.level);
    const clusters = foodHallClusters();
    const material = new MeshBasicMaterial({
      map: softDisc(),
      color: new Color(h.pool.colour).multiplyScalar(h.pool.strength),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const mesh = new InstancedMesh(plane, material, clusters.length * 2);
    const m = new Matrix4();
    clusters.forEach((c, i) => {
      const floor = h.pool.radius * 2;
      mesh.setMatrixAt(i * 2, m.makeScale(floor, 1, floor).setPosition(c.x, y + 0.02, c.z));
      mesh.setMatrixAt(
        i * 2 + 1,
        m.makeScale(0.9, 1, 0.9).setPosition(c.x, y + MALL_FOOD_COURT.tableTop + 0.012, c.z),
      );
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.renderOrder = 3;
    return mesh;
  }, []);
  useEffect(
    () => () => {
      pools.geometry.dispose();
      const material = pools.material;
      material.map?.dispose();
      material.dispose();
      pools.dispose();
    },
    [pools],
  );
  return pools;
}

export function FoodHall(): React.JSX.Element {
  const brands = useMemo(menuBrands, []);
  const strip = useMemo(() => menuStrip(brands), [brands]);
  const pools = usePools();
  const faces = useMemo(
    () =>
      brands.map((_, i) => {
        const texture = strip.clone();
        texture.repeat.set(1, 1 / brands.length);
        texture.offset.set(0, 1 - (i + 1) / brands.length);
        texture.needsUpdate = true;
        return new MeshBasicMaterial({ map: texture, color: '#e8e0d4', toneMapped: false });
      }),
    [brands, strip],
  );
  useEffect(
    () => () => {
      strip.dispose();
      for (const face of faces) {
        face.map?.dispose();
        face.dispose();
      }
    },
    [strip, faces],
  );
  const h = MALL_FOOD_HALL;
  const box = h.menuBoxes;
  const y = mallLevelY(MALL_FOOD_COURT.level) + box.y;
  const spots = foodHallMenuSpots(h.menuBoxes.count);
  return (
    <group>
      {faces.map((face, i) => (
        <mesh
          key={face.uuid}
          material={face}
          position={[h.wallX - 0.1 - box.depth - 0.002, y, spots[i] ?? 0]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <planeGeometry args={[box.width, box.height]} />
        </mesh>
      ))}
      <primitive object={pools} />
    </group>
  );
}
