/**
 * Every material at Gull Point, made once per day or night.
 *
 * Names are the seam for the CC0 sets: when Lane 34's material pass and Lane
 * 23's intake land, `asphalt`, `plate`, `platform`, `grating` and `paving`
 * take the approved maps (worn asphalt, grate, terrazzo, paving) and keep
 * their names, so no scene file changes (`docs/design/coast/STATION.md` §5).
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import { COAST_LINE } from '@roomate/content';
import { hasSharedMaps, surfaceMaterial } from '../districts/surfaceMaterial.ts';
import {
  armTexture,
  ballastSurface,
  crossingPlateSurface,
  gratingSurface,
  hazardTexture,
  paintTexture,
  tactileSurface,
  type Surface,
} from './coastTextures.ts';

function surface(
  s: Surface | null,
  colour: string,
  roughness: number,
  bumpScale: number,
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: s === null ? colour : '#ffffff', roughness });
  if (s !== null) {
    m.map = s.map;
    m.bumpMap = s.bump;
    m.bumpScale = bumpScale;
  }
  return m;
}

function plain(colour: string, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: colour, roughness, metalness });
}

function glow(colour: string, strength: number): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: colour,
    emissive: new Color(colour),
    emissiveIntensity: strength,
    roughness: 0.4,
  });
}

function textured(t: Texture | null, colour: string, roughness: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: t === null ? colour : '#ffffff', roughness });
  if (t !== null) m.map = t;
  return m;
}

export interface CoastMaterials {
  readonly asphalt: MeshStandardMaterial;
  readonly paintWhite: MeshStandardMaterial;
  readonly paintYellow: MeshStandardMaterial;
  readonly plate: MeshStandardMaterial;
  readonly ballast: MeshStandardMaterial;
  readonly sleeper: MeshStandardMaterial;
  readonly railHead: MeshStandardMaterial;
  readonly railWeb: MeshStandardMaterial;
  readonly concrete: MeshStandardMaterial;
  readonly kerb: MeshStandardMaterial;
  readonly seawall: MeshStandardMaterial;
  readonly paving: MeshStandardMaterial;
  readonly platform: MeshStandardMaterial;
  readonly tactile: MeshStandardMaterial;
  readonly grating: MeshStandardMaterial;
  readonly whiteLine: MeshStandardMaterial;
  readonly timber: MeshStandardMaterial;
  readonly timberDark: MeshStandardMaterial;
  readonly roofUnder: MeshStandardMaterial;
  readonly roofTop: MeshStandardMaterial;
  readonly galvanised: MeshStandardMaterial;
  readonly steelDark: MeshStandardMaterial;
  readonly hazard: MeshStandardMaterial;
  readonly arm: MeshStandardMaterial;
  readonly cabinet: MeshStandardMaterial;
  readonly cabinetYellow: MeshStandardMaterial;
  readonly lampOff: MeshStandardMaterial;
  readonly lampRed: MeshStandardMaterial;
  readonly lampGreen: MeshStandardMaterial;
  readonly lampAmber: MeshStandardMaterial;
  readonly stripLamp: MeshStandardMaterial;
  readonly streetLamp: MeshStandardMaterial;
  readonly wire: MeshStandardMaterial;
  readonly insulator: MeshStandardMaterial;
  readonly benchSlat: MeshStandardMaterial;
  readonly bin: MeshStandardMaterial;
  readonly tramLower: MeshStandardMaterial;
  readonly tramUpper: MeshStandardMaterial;
  readonly tramRoof: MeshStandardMaterial;
  readonly tramTrim: MeshStandardMaterial;
  readonly tramGlass: MeshStandardMaterial;
  readonly tramInterior: MeshStandardMaterial;
  readonly tramSeat: MeshStandardMaterial;
  readonly tramCeiling: MeshStandardMaterial;
  readonly tramFloor: MeshStandardMaterial;
  readonly rubber: MeshStandardMaterial;
  readonly headlamp: MeshStandardMaterial;
  readonly tailLamp: MeshStandardMaterial;
  readonly rust: MeshStandardMaterial;
  readonly render: MeshStandardMaterial;
  readonly renderWarm: MeshStandardMaterial;
  readonly roofTile: MeshStandardMaterial;
  readonly windowDark: MeshStandardMaterial;
  readonly windowLit: MeshStandardMaterial;
  readonly hedge: MeshStandardMaterial;
  readonly sand: MeshStandardMaterial;
}

function make(night: boolean): CoastMaterials {
  const n = (day: number, dark: number): number => (night ? dark : day);
  /* The real CC0 sets (`DISTRICT_SURFACES`), laid on in world metres. */
  const asphalt = surfaceMaterial('asphalt', { tint: '#c4c6ca', roughness: 1, macro: 0.7 });
  const plate = surface(crossingPlateSurface(), '#d9a72a', 0.7, 0.02);
  const ballast = surface(ballastSurface(), '#5a5550', 0.95, 0.06);
  const concrete = surfaceMaterial('concrete', { tint: '#d6d1c8' });
  const sleeper = surfaceMaterial('concrete', { tint: '#a8a49c', scale: 0.4 });
  const seawall = surfaceMaterial('concrete', { tint: '#d8cfbf', macro: 0.8 });
  const paving = surfaceMaterial('pavement', { tint: '#e4ddd0' });
  const kerb = surfaceMaterial('concrete', { tint: '#e6e2da', scale: 0.5 });
  const platform = surfaceMaterial('tiles', { tint: '#a9b4c2', macro: 0.4 });
  const tactile = surface(tactileSurface(), '#e2b52a', 0.7, 0.03);
  const grating = surface(gratingSurface(), '#8c9196', 0.45, 0.04);
  grating.metalness = 0.6;
  const timber = surfaceMaterial('deck', { tint: '#b08a6a', scale: 0.6 });
  const timberDark = surfaceMaterial('deck', { tint: '#6e5240', scale: 0.6 });
  const paint = paintTexture('#f2f1ec');
  const paintY = paintTexture('#e8b82c');
  const paintWhite = textured(paint, '#f2f1ec', 0.7);
  paintWhite.transparent = true;
  paintWhite.alphaTest = 0.3;
  paintWhite.polygonOffset = true;
  paintWhite.polygonOffsetFactor = -2;
  const paintYellow = textured(paintY, '#e8b82c', 0.7);
  paintYellow.transparent = true;
  paintYellow.alphaTest = 0.3;
  paintYellow.polygonOffset = true;
  paintYellow.polygonOffsetFactor = -2;
  const hazard = textured(hazardTexture(), '#e3b324', 0.6);
  const arm = textured(armTexture(), '#e8b81f', 0.5);
  const roofUnder = surfaceMaterial('deck', { tint: '#5a4636', scale: 0.6 });
  roofUnder.side = DoubleSide;
  return {
    asphalt,
    paintWhite,
    paintYellow,
    plate,
    ballast,
    sleeper,
    railHead: plain('#d9dcdf', 0.22, 0.95),
    railWeb: plain('#5b4134', 0.8, 0.35),
    concrete,
    kerb,
    seawall,
    paving,
    platform,
    tactile,
    grating,
    whiteLine: plain('#eeede8', 0.6),
    timber,
    timberDark,
    roofUnder,
    roofTop: plain('#4b4f55', 0.6, 0.4),
    galvanised: plain('#9aa0a6', 0.45, 0.7),
    steelDark: plain('#2c2e33', 0.5, 0.5),
    hazard,
    arm,
    cabinet: plain('#b9bdb8', 0.55, 0.3),
    cabinetYellow: plain('#d9a62a', 0.55, 0.2),
    lampOff: plain('#3a1614', 0.3),
    lampRed: glow('#ff2a1c', n(3.2, 4.5)),
    lampGreen: glow('#3cff9a', n(1.6, 2.4)),
    lampAmber: glow('#ffb23a', n(1.4, 2.2)),
    stripLamp: night ? glow('#fff6e6', 2.6) : plain('#f2f0ea', 0.3),
    streetLamp: night ? glow('#ffd9a0', 3) : plain('#f4f1ea', 0.25),
    wire: plain('#2a2522', 0.5, 0.6),
    insulator: plain('#a8432f', 0.35),
    benchSlat: timber,
    bin: plain('#3d4a46', 0.55, 0.3),
    tramLower: plain(COAST_LINE.colour, 0.32, 0.15),
    tramUpper: plain('#efe4c8', 0.34, 0.1),
    tramRoof: plain('#46304f', 0.42, 0.2),
    tramTrim: plain('#e3ad3c', 0.25, 0.7),
    tramGlass: new MeshStandardMaterial({
      color: '#a9c0cc',
      roughness: 0.04,
      metalness: 0.2,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    tramInterior: plain('#e6dfcd', 0.7),
    tramSeat: plain('#7a3e55', 0.8),
    tramCeiling: night ? glow('#fff2d8', 1.6) : plain('#f3efe6', 0.5),
    tramFloor: plain('#6c5a48', 0.8),
    rubber: plain('#1c1c1f', 0.85),
    headlamp: glow('#fff4d6', n(1.2, 4)),
    tailLamp: glow('#ff2a20', n(1.4, 3.4)),
    rust: plain('#5c3a2a', 0.9, 0.3),
    render: surfaceMaterial('render', { tint: '#efe7da', scale: 1.6 }),
    renderWarm: surfaceMaterial('plaster', { tint: '#e2c29c' }),
    roofTile: plain('#6b4a3e', 0.8),
    windowDark: plain('#2c3542', 0.15, 0.4),
    windowLit: night ? glow('#ffcf8a', 1.3) : plain('#3d4b5c', 0.15, 0.4),
    hedge: plain('#4b6a3e', 0.95),
    sand: plain('#d9c49b', 0.95),
  };
}

/** The place's materials, disposed when the time of day swaps them. */
export function useCoastMaterials(night: boolean): CoastMaterials {
  const materials = useMemo(() => make(night), [night]);
  useEffect(
    () => () => {
      const seen = new Set<MeshStandardMaterial>();
      for (const m of Object.values(materials) as MeshStandardMaterial[]) {
        if (seen.has(m)) continue;
        seen.add(m);
        if (!hasSharedMaps(m)) {
          m.map?.dispose();
          m.bumpMap?.dispose();
        }
        m.dispose();
      }
    },
    [materials],
  );
  return materials;
}
