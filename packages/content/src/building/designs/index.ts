/**
 * Every design in the building kit, by id. Lane 2's layouts and the homes
 * table name a design by its id; nothing else reaches into the files.
 */

import type { BuildingDesign } from '../kit.js';
import { BLOCK_SIX, CAR_PARK, TOWER_GLASS } from './city.js';
import { DUPLEX_CORNER, DUPLEX_SPLIT, DUPLEX_STACK } from './duplex.js';
import { AIRPORT_TERMINAL, CONTROL_TOWER } from './airport.js';
import { APARTMENT_TOWER } from './apartments.js';
import { NIGHT_GLASS, NIGHT_PALE, NIGHT_STONE } from './nightlife.js';
import { BOSS_DUPLEX, BUNGALOW_COURT, BUNGALOW_PAVILION, BUNGALOW_SLAB } from './homes.js';
import { TERN_HOUSE, TERN_HOUSE_STUDIO_FLOOR } from './tern-house.js';
import { LEAFY_BLOCK, LEAFY_EAVES, LEAFY_GABLE } from './leafy.js';
import { GLASSHOUSE_HOUSE, NUMBER_14_EXTERIOR, NUMBER_4_HOUSE } from './roommates.js';
import { ESTATE_GATEHOUSE, VILLA_BRONZE, VILLA_GLASS, VILLA_TIMBER } from './estate.js';

export const BUILDING_DESIGNS: Readonly<Record<string, BuildingDesign>> = Object.fromEntries(
  [
    DUPLEX_STACK,
    DUPLEX_SPLIT,
    DUPLEX_CORNER,
    BLOCK_SIX,
    TOWER_GLASS,
    CAR_PARK,
    VILLA_TIMBER,
    VILLA_GLASS,
    VILLA_BRONZE,
    ESTATE_GATEHOUSE,
    BOSS_DUPLEX,
    BUNGALOW_SLAB,
    BUNGALOW_COURT,
    BUNGALOW_PAVILION,
    APARTMENT_TOWER,
    AIRPORT_TERMINAL,
    CONTROL_TOWER,
    NIGHT_STONE,
    NIGHT_GLASS,
    NIGHT_PALE,
    TERN_HOUSE,
    LEAFY_GABLE,
    LEAFY_EAVES,
    LEAFY_BLOCK,
    NUMBER_4_HOUSE,
    GLASSHOUSE_HOUSE,
    NUMBER_14_EXTERIOR,
  ].map((design) => [design.id, design]),
);

export {
  AIRPORT_TERMINAL,
  APARTMENT_TOWER,
  CONTROL_TOWER,
  NIGHT_GLASS,
  NIGHT_PALE,
  NIGHT_STONE,
  BOSS_DUPLEX,
  BUNGALOW_COURT,
  BUNGALOW_PAVILION,
  BUNGALOW_SLAB,
  BLOCK_SIX,
  CAR_PARK,
  TOWER_GLASS,
  DUPLEX_CORNER,
  DUPLEX_SPLIT,
  DUPLEX_STACK,
  ESTATE_GATEHOUSE,
  VILLA_BRONZE,
  VILLA_GLASS,
  VILLA_TIMBER,
  TERN_HOUSE,
  TERN_HOUSE_STUDIO_FLOOR,
  LEAFY_GABLE,
  LEAFY_EAVES,
  LEAFY_BLOCK,
  NUMBER_4_HOUSE,
  GLASSHOUSE_HOUSE,
  NUMBER_14_EXTERIOR,
};
