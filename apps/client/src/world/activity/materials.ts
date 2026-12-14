/**
 * The sports centre's materials: physically based, one per finish, made once
 * and shared. Metals read against the room environment the harness sets, so
 * chrome looks like chrome and powder-coat looks like powder-coat.
 *
 * The palette follows the clubhouse reference: charcoal frames and dark
 * roofs, warm timber, pale stone and concrete, and one accent, a pool teal,
 * as the place colour the build flow allows. No brand colours, no logos.
 */

import {
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Material,
} from 'three';
import type { Finish } from './equipmentParts.ts';
import { concrete, deckTile, lawn, poolTile, ripples, rubberFloor, timber } from './surfaces.ts';

/** The sports centre's own colours, declared once. */
export const CENTRE_COLOURS = {
  frame: '#2b2e33',
  chrome: '#d9dde2',
  rubber: '#1d1f22',
  upholstery: '#26292e',
  accent: '#2f8f8a',
  screen: '#7fd3e0',
  plastic: '#e9e7e2',
  foam: '#3d5f8a',
  locker: '#56707a',
  water: '#2fa6b8',
  glass: '#b9d4dc',
  sky: { day: '#bcd6e4', night: '#0c1422' },
  fixture: '#fff4e0',
} as const;

const finishes = new Map<Finish, Material>();

function standard(colour: string, roughness: number, metalness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(colour), roughness, metalness });
}

/** The shared material for one finish. */
export function finishMaterial(finish: Finish): Material {
  const held = finishes.get(finish);
  if (held !== undefined) return held;
  let made: MeshStandardMaterial;
  switch (finish) {
    case 'frame':
      made = standard(CENTRE_COLOURS.frame, 0.45, 0.6);
      break;
    case 'chrome':
      made = standard(CENTRE_COLOURS.chrome, 0.12, 1);
      break;
    case 'rubber':
      made = standard(CENTRE_COLOURS.rubber, 0.85, 0);
      break;
    case 'upholstery':
      made = standard(CENTRE_COLOURS.upholstery, 0.55, 0);
      break;
    case 'accent':
      made = standard(CENTRE_COLOURS.accent, 0.4, 0.2);
      break;
    case 'screen':
      made = standard('#0e1a1f', 0.2, 0);
      made.emissive = new Color(CENTRE_COLOURS.screen);
      made.emissiveIntensity = 0.9;
      break;
    case 'plastic':
      made = standard(CENTRE_COLOURS.plastic, 0.35, 0);
      break;
    case 'foam':
      made = standard(CENTRE_COLOURS.foam, 0.9, 0);
      break;
    case 'timber':
      made = new MeshStandardMaterial({ map: timber(), roughness: 0.6, metalness: 0 });
      break;
    case 'locker':
      made = standard(CENTRE_COLOURS.locker, 0.4, 0.5);
      break;
  }
  finishes.set(finish, made);
  return made;
}

const shell = new Map<string, Material>();

function shellOnce(key: string, build: () => Material): Material {
  const held = shell.get(key);
  if (held !== undefined) return held;
  const made = build();
  shell.set(key, made);
  return made;
}

/** Rubber gym floor, tiled at one metre. */
export function gymFloorMaterial(width: number, depth: number): Material {
  return shellOnce(`gym-${String(width)}-${String(depth)}`, () => {
    const map = rubberFloor().clone();
    map.repeat.set(width / 4, depth / 4);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  });
}

/** Deck tile round the pool. */
export function deckMaterial(): Material {
  return shellOnce('deck', () => {
    const map = deckTile().clone();
    map.repeat.set(9, 6);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.7, metalness: 0 });
  });
}

/** Pool tile for the tank: one texture per 3.2 m. */
export function poolTileMaterial(): Material {
  return shellOnce('tile', () => {
    const map = poolTile().clone();
    map.repeat.set(4, 3);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.25, metalness: 0, side: DoubleSide });
  });
}

/** Board-marked concrete for the back wall and ceiling. */
export function concreteMaterial(): Material {
  return shellOnce('concrete', () => {
    const map = concrete().clone();
    map.repeat.set(6, 2);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 });
  });
}

/** Timber cladding for the side walls and the soffit. */
export function claddingMaterial(): Material {
  return shellOnce('cladding', () => {
    const map = timber().clone();
    map.repeat.set(8, 2);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.65, metalness: 0 });
  });
}

/** Lawn outside. */
export function lawnMaterial(): Material {
  return shellOnce('lawn', () => {
    const map = lawn().clone();
    map.repeat.set(30, 20);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  });
}

/** The pool water: clear, a little teal, rippled, the tank visible through it. */
export function waterMaterial(): MeshPhysicalMaterial {
  const held = shell.get('water');
  if (held instanceof MeshPhysicalMaterial) return held;
  const normalMap = ripples().clone();
  normalMap.repeat.set(4, 3);
  normalMap.needsUpdate = true;
  const made = new MeshPhysicalMaterial({
    color: new Color(CENTRE_COLOURS.water),
    roughness: 0.06,
    metalness: 0,
    transparent: true,
    opacity: 0.62,
    normalMap,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });
  shell.set('water', made);
  return made;
}

/** Window glass: thin, slightly blue, reflective. */
export function glassMaterial(): Material {
  return shellOnce(
    'glass',
    () =>
      new MeshPhysicalMaterial({
        color: new Color(CENTRE_COLOURS.glass),
        roughness: 0.04,
        metalness: 0,
        transparent: true,
        opacity: 0.18,
        clearcoat: 1,
        depthWrite: false,
        side: DoubleSide,
      }),
  );
}

/** Mirror on the gym's back wall. */
export function mirrorMaterial(): Material {
  return shellOnce('mirror', () => standard('#e8eef0', 0.03, 1));
}

/** Ceiling light strips: lit at night, faint by day. */
export function fixtureMaterial(night: boolean): Material {
  return shellOnce(`fixture-${night ? 'night' : 'day'}`, () => {
    const made = standard('#f4f1ea', 0.4, 0);
    made.emissive = new Color(CENTRE_COLOURS.fixture);
    made.emissiveIntensity = night ? 2.2 : 0.6;
    return made;
  });
}

/** Lane lines and markings on the tank floor. */
export function laneMarkMaterial(): Material {
  return shellOnce('lane-mark', () => standard('#1f3f66', 0.3, 0));
}

/** Floating lane ropes. */
export function ropeMaterial(): Material {
  return shellOnce('rope', () => standard('#c43d3d', 0.5, 0));
}
