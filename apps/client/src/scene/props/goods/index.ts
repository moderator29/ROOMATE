/**
 * The shop's goods as props: one maker for each row in `GOODS_PROPS`.
 *
 * Every thing is shaped once, near or far, in each of its colours, the
 * first time anything asks for it, and copied after that. On a shelf across
 * the room, ask for the far one: under 300 triangles.
 */

import { Box3 } from 'three';
import {
  GOODS_IDS,
  GOODS_PROPS,
  type GoodsId,
  type GoodsKind,
  type InteriorObjectDef,
} from '@roomate/content';
import type { Part } from '../shapes.tsx';
import { BATH } from './bath.ts';
import { BEDDING } from './bedding.ts';
import { DESK } from './desk.ts';
import { GADGETS } from './gadgets.ts';
import { GARDEN } from './garden.ts';
import { HOUSE } from './house.ts';
import { LARDER } from './larder.ts';
import { MACHINES } from './machines.ts';
import { ODDMENTS } from './oddments.ts';
import { PASTIMES } from './pastimes.ts';
import { SCRUB } from './scrub.ts';
import { STANDING } from './standing.ts';
import { TOOLS } from './tools.ts';
import { TRAVEL } from './travel.ts';
import * as cleaning from './cleaning.ts';
import * as home from './home.ts';
import * as kitchen from './kitchen.ts';
import type { GoodsMaker, Piece } from './piece.ts';
import * as plants from './plants.ts';
import * as soft from './soft.ts';
import * as tech from './tech.ts';

export const GOODS_MAKERS: Readonly<Record<GoodsId, GoodsMaker>> = {
  'mug-set': kitchen.mugs,
  'bowl-set': kitchen.bowls,
  'plate-set': kitchen.plates,
  'glass-set': kitchen.glasses,
  'kettle-fast': kitchen.kettle,
  'toaster-two': kitchen.toaster,
  'sauce-pan': kitchen.saucepan,
  'cook-pot-big': kitchen.pot,
  'frying-pan': kitchen.fryingPan,
  'lunch-flask': kitchen.flask,
  'washing-up-liquid': cleaning.washingUp,
  'surface-spray': cleaning.spray,
  'bleach-bottle': cleaning.bleach,
  'laundry-powder': cleaning.powder,
  'dish-sponges': cleaning.sponges,
  'candle-set': home.candles,
  'reed-diffuser': home.diffuser,
  'vase-tall': home.vase,
  'wall-clock-round': home.clock,
  'photo-frames': home.photoFrames,
  'framed-print': home.framedPrint,
  'bedside-lamp': home.bedsideLamp,
  'storage-boxes': home.storageBoxes,
  'cushion-pair': soft.cushions,
  'towel-set': soft.towels,
  'small-succulent': plants.succulent,
  'desk-cactus': plants.cactus,
  'herb-pots': plants.herbs,
  'plant-pot-clay': plants.clayPot,
  'watering-can': plants.wateringCan,
  'bluetooth-speaker-small': tech.speaker,
  'desk-radio-fm': tech.radio,
  ...BATH,
  ...BEDDING,
  ...DESK,
  ...GADGETS,
  ...GARDEN,
  ...HOUSE,
  ...LARDER,
  ...MACHINES,
  ...ODDMENTS,
  ...PASTIMES,
  ...SCRUB,
  ...STANDING,
  ...TOOLS,
  ...TRAVEL,
};

const shaped = new Map<string, readonly Piece[]>();

/** The pieces of a thing at its own size, standing on zero. `way` picks its colours. */
export function goodsPieces(id: GoodsId, fine = true, way = 0): readonly Piece[] {
  const ways = GOODS_PROPS[id].ways;
  const pick = ((way % ways.length) + ways.length) % ways.length;
  const key = `${id}|${String(fine)}|${String(pick)}`;
  const known = shaped.get(key);
  if (known !== undefined) return known;
  const made = GOODS_MAKERS[id](fine, ways[pick] ?? []);
  /* Whatever the maker did, it stands on zero in the middle of its own footprint. */
  const box = new Box3();
  for (const { shape } of made) {
    shape.computeBoundingBox();
    if (shape.boundingBox !== null) box.union(shape.boundingBox);
  }
  const shift: [number, number, number] = [
    -(box.min.x + box.max.x) / 2,
    -box.min.y,
    -(box.min.z + box.max.z) / 2,
  ];
  for (const { shape } of made) shape.translate(...shift);
  shaped.set(key, made);
  return made;
}

/** The parts of a thing, `scale` times its own size (1 is how it is sold). */
export function goodsParts(id: GoodsId, fine = true, way = 0, scale = 1): Part[] {
  return goodsPieces(id, fine, way).map(({ surface, colour, shape }) => ({
    shape: { form: 'made', geometry: shape },
    colour,
    surface,
    at: [0, 0, 0],
    scale: [scale, scale, scale],
  }));
}

const builder =
  (id: GoodsId) =>
  (object: InteriorObjectDef): Part[] =>
    goodsParts(id, true, 0, object.height / GOODS_PROPS[id].height);

export const GOODS_BUILDERS = Object.fromEntries(
  GOODS_IDS.map((id) => [GOODS_PROPS[id].kind, builder(id)]),
) as Record<GoodsKind, ReturnType<typeof builder>>;
