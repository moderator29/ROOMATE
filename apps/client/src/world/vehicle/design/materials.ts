/**
 * The materials a designed vehicle is made of, one set per car.
 *
 * Paint follows the maker's tier: `mid` and `high` get a clearcoat layer
 * over the base coat, which is what makes a car read as a car and not as a
 * painted toy (the founder's brief: "PBR paint with a clearcoat look on mid
 * and high tiers"). Lamps are their own materials so each car can switch
 * its own head, brake and indicator lights.
 */

import {
  Color,
  DoubleSide,
  FrontSide,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three';
import {
  type MakerPaint,
  PAINT_COAT,
  PAINT_FINISHES,
  PLATE_STYLES,
  UPHOLSTERY,
  type MakerLook,
} from '@roomate/content';
import { plateTexture, vehicleTextures } from './textures.ts';

/** Every surface a builder can ask for. */
export type Slot =
  | 'paint'
  | 'glass'
  | 'trim'
  | 'chrome'
  | 'pillar'
  | 'under'
  | 'cabin'
  | 'headliner'
  | 'seam'
  | 'rubber'
  | 'rim'
  | 'rimDark'
  | 'disc'
  | 'caliper'
  | 'housing'
  | 'head'
  | 'drl'
  | 'tail'
  | 'brake'
  | 'indicatorLeft'
  | 'indicatorRight'
  | 'reverse'
  | 'lens'
  | 'plate'
  | 'grilleBack'
  | 'grilleLattice'
  | 'intakeMesh'
  | 'mirror'
  | 'seat'
  | 'dash'
  | 'accent'
  | 'screen'
  | 'shadow'
  | 'badgeLit'
  | 'badgeInlay'
  | 'sign';

export type VehicleMaterials = Readonly<Record<Slot, Material>>;

export type Detail = 'near' | 'mid' | 'far';

/** Lamp glow, off and on. Read by `lights.ts`. */
export const LAMP_GLOW = {
  head: { off: 0.25, on: 4.5 },
  drl: { off: 2.6, on: 3.2 },
  tail: { off: 0.35, on: 2.2 },
  brake: { off: 0.12, on: 5 },
  indicator: { off: 0.04, on: 4.5 },
  reverse: { off: 0.0, on: 3 },
} as const;

function physical(
  params: ConstructorParameters<typeof MeshPhysicalMaterial>[0],
): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial(params);
}

function standard(
  params: ConstructorParameters<typeof MeshStandardMaterial>[0],
): MeshStandardMaterial {
  return new MeshStandardMaterial(params);
}

function lamp(colour: string, glow: string, intensity: number): MeshStandardMaterial {
  return standard({
    color: colour,
    emissive: glow,
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.1,
    toneMapped: true,
  });
}

/**
 * The full set for one car. `detail` is the level of detail: the far set
 * drops the clearcoat and makes the glass opaque, which saves a sorted
 * transparent draw per car down the street.
 */
export function vehicleMaterials(
  maker: MakerLook,
  paintChoice: MakerPaint,
  detail: Detail,
  plateText: string,
  badgeInlay: string,
): VehicleMaterials {
  const finish = PAINT_FINISHES[paintChoice.finish];
  const lacquer = PAINT_COAT[maker.tier];
  const coat = lacquer.clearcoat > 0 && paintChoice.finish !== 'matte' && detail !== 'far';
  const textures = vehicleTextures();
  const paint = coat
    ? physical({
        color: paintChoice.hex,
        metalness: finish.metalness,
        roughness: Math.max(finish.roughness, lacquer.roughnessFloor),
        clearcoat: lacquer.clearcoat,
        clearcoatRoughness: lacquer.clearcoatRoughness,
        envMapIntensity: 1.1,
      })
    : standard({
        color: paintChoice.hex,
        metalness: finish.metalness,
        roughness: Math.max(finish.roughness, PAINT_COAT.entry.roughnessFloor),
        envMapIntensity: 1,
      });
  const glass =
    detail === 'far'
      ? standard({ color: '#151b20', metalness: 0.4, roughness: 0.08 })
      : physical({
          color: '#0a0f13',
          metalness: 0.2,
          roughness: 0.03,
          transparent: true,
          opacity: detail === 'near' ? 0.86 : 0.9,
          depthWrite: false,
          envMapIntensity: 2.2,
          side: DoubleSide,
        });
  const trimDark = new Color(maker.trimColour).getHSL({ h: 0, s: 0, l: 0 }).l < 0.5;
  const chrome = standard({ color: '#dfe2e6', metalness: 1, roughness: 0.1 });
  return {
    paint,
    glass,
    trim: standard({ color: '#101112', metalness: 0.2, roughness: 0.38 }),
    chrome,
    pillar: trimDark
      ? standard({ color: '#08090a', metalness: 0.3, roughness: 0.12 })
      : standard({ color: '#0a0b0c', metalness: 0.4, roughness: 0.1 }),
    under: standard({ color: '#0b0b0c', roughness: 0.92 }),
    cabin: standard({ color: maker.cabin.trim, roughness: 0.82 }),
    headliner: standard({ color: '#3a3836', roughness: 0.9, side: FrontSide }),
    seam: standard({ color: '#050506', roughness: 0.8 }),
    rubber: standard({ color: '#18191a', roughness: 0.88 }),
    rim: standard({ color: maker.rimColour, metalness: 0.85, roughness: 0.24, side: DoubleSide }),
    rimDark: standard({ color: '#1a1b1d', metalness: 0.5, roughness: 0.5, side: DoubleSide }),
    disc: standard({ color: '#3c3e42', metalness: 0.9, roughness: 0.5, side: DoubleSide }),
    caliper: standard({ color: maker.caliperColour, metalness: 0.2, roughness: 0.4 }),
    housing: standard({ color: '#0d0e10', metalness: 0.85, roughness: 0.18 }),
    head: lamp('#eef2ff', '#f4f6ff', LAMP_GLOW.head.off),
    drl: lamp('#f6f8ff', '#e8eeff', LAMP_GLOW.drl.off),
    tail: lamp('#5a0a0c', '#ff1622', LAMP_GLOW.tail.off),
    brake: lamp('#4a080a', '#ff0f1a', LAMP_GLOW.brake.off),
    indicatorLeft: lamp('#6a3a08', '#ff8412', LAMP_GLOW.indicator.off),
    indicatorRight: lamp('#6a3a08', '#ff8412', LAMP_GLOW.indicator.off),
    reverse: lamp('#d8dade', '#ffffff', LAMP_GLOW.reverse.off),
    lens: physical({
      color: '#ffffff',
      metalness: 0,
      roughness: 0.02,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
    }),
    plate: standard({ map: plateTexture(plateText, PLATE_STYLES[maker.plate]), roughness: 0.45 }),
    grilleBack: standard({ color: '#060607', metalness: 0.3, roughness: 0.3 }),
    grilleLattice: standard({
      color: maker.trimColour,
      metalness: 0.95,
      roughness: 0.18,
      alphaMap: textures.lattice,
      alphaTest: 0.5,
      side: DoubleSide,
    }),
    intakeMesh: standard({
      color: '#1a1b1d',
      metalness: 0.3,
      roughness: 0.5,
      alphaMap: textures.honeycomb,
      alphaTest: 0.5,
    }),
    mirror: standard({ color: '#c8ccd2', metalness: 1, roughness: 0.03 }),
    seat: physical({
      color: maker.cabin.seat,
      roughness: UPHOLSTERY[maker.upholstery].roughness,
      sheen: UPHOLSTERY[maker.upholstery].sheen,
      sheenColor: maker.cabin.seat,
    }),
    dash: standard({ color: maker.cabin.dash, roughness: 0.7 }),
    accent: standard({ color: maker.cabin.accent, metalness: 0.6, roughness: 0.35 }),
    screen: standard({
      color: '#05070a',
      emissive: maker.cabin.accent,
      emissiveIntensity: 0.35,
      roughness: 0.15,
    }),
    badgeLit: standard({
      color: maker.markColour,
      emissive: maker.markColour,
      emissiveIntensity: LAMP_GLOW.drl.off * 0.6,
      metalness: 0.4,
      roughness: 0.2,
    }),
    sign: lamp('#f3e2b0', '#ffc94a', 2.2),
    badgeInlay: standard({ color: badgeInlay, metalness: 0.1, roughness: 0.25 }),
    shadow: standard({
      color: '#000000',
      transparent: true,
      depthWrite: false,
      alphaMap: textures.shadow,
      opacity: 0.9,
      roughness: 1,
    }),
  };
}
