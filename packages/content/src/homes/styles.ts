/**
 * Interior styles, as surfaces and colours.
 *
 * The directive: "Do not make every house a luxury property. Do not make
 * every affordable property ugly. Each category should have its own visual
 * identity." The furniture list of each home does most of that; these do
 * the rest, because walls and floor are most of what the camera sees.
 *
 * The benchmark's modern interior (`docs/refs/benchmark/2026-12-14/05`) is
 * plain pale walls and pale timber, so the luxury and young-professional
 * styles are unpanelled. The flat's green panelling stays the flat's — it
 * has no new reference, and nobody restyles it on a guess (CLAUDE.md §5).
 * Every colour is matte and flat, like the rest of the game.
 */

import type { InteriorFinish } from '../apartment/types.js';
import type { HomeStyle } from './types.js';

export const STYLE_FINISH: Readonly<Record<HomeStyle, InteriorFinish>> = {
  /* Warm white plaster, pale oak, pale stone in the wet rooms. */
  'luxury-modern': {
    wallLower: '#ece6dc',
    wallUpper: '#ece6dc',
    panelled: false,
    groove: '#d8d0c2',
    trim: '#f7f4ee',
    board: '#cdb79a',
    boardJoint: '#b9a083',
    tile: '#e4e0d8',
    tileJoint: '#cdc7bb',
  },
  /* A cool sage-grey, mid timber: a first proper flat, bought new. */
  'young-professional': {
    wallLower: '#d3d9d2',
    wallUpper: '#d3d9d2',
    panelled: false,
    groove: '#bcc4bb',
    trim: '#f2f1ea',
    board: '#c2a98c',
    boardJoint: '#ab9074',
    tile: '#dfe3dc',
    tileJoint: '#c6cbc2',
  },
  /* Terracotta panelling under cream, darker boards: colour on purpose. */
  creative: {
    wallLower: '#d38a66',
    wallUpper: '#f0e2cc',
    panelled: true,
    groove: '#b46f4e',
    trim: '#f4ecdc',
    board: '#a98a6c',
    boardJoint: '#8f7155',
    tile: '#e6d9c3',
    tileJoint: '#cdbfa6',
  },
  /* Honey panelling and warm boards: a family's home, a bit worn in. */
  'cosy-family': {
    wallLower: '#c9b48f',
    wallUpper: '#efe6d2',
    panelled: true,
    groove: '#a8936e',
    trim: '#f4efe2',
    board: '#a7896b',
    boardJoint: '#8e7154',
    tile: '#dcd6c8',
    tileJoint: '#c4bdac',
  },
  /* Tired magnolia over scuffed boards: honest, not ugly. */
  'student-shared': {
    wallLower: '#ddd5c2',
    wallUpper: '#ddd5c2',
    panelled: false,
    groove: '#c7bea9',
    trim: '#eee8da',
    board: '#a39383',
    boardJoint: '#8c7d6d',
    tile: '#d6d6cc',
    tileJoint: '#bebdb1',
  },
};

/**
 * The colours the new home props are painted in that the flat's palette
 * does not already have. Pool water, a car's paint, the fan blades.
 */
export const HOME_PROPS = {
  poolWater: '#5fb6cc',
  poolEdge: '#e8e2d4',
  poolDeep: '#3f93ad',
  carPaint: ['#2f4f6f', '#b8402f', '#e8e4da', '#3b3f3a'],
  carGlass: '#26323a',
  tyre: '#2b2d2b',
  fanBlade: '#e9e3d4',
  fanWood: '#8a5a3b',
  acBody: '#f4f2ec',
  acVent: '#cfccc2',
  acLight: '#7fe0a4',
  ringGlow: '#fff3da',
  lounger: '#f2efe6',
  loungerFrame: '#8a5a3b',
  parasol: '#e8dcc0',
  parasolStripe: '#cf5a44',
  garageDoor: '#cfd2cb',
  garageRib: '#b3b7ae',
  easelCanvas: '#f6f1e4',
  paintDab: ['#cf5a44', '#f0a92b', '#5fb6cc', '#4f9a4a'],
  guitarBody: '#c47d3a',
  guitarNeck: '#5e3b26',
  islandTop: '#ece8de',
  islandBody: '#4a4f4a',
  chairMesh: '#3b3f3a',
  dressingWood: '#d8b183',
  bench: '#3b3f3a',
  benchPad: '#cf5a44',
  weight: '#4a4f4a',
} as const;
