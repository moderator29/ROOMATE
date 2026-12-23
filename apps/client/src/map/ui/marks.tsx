/**
 * The mark each kind of destination wears, and the accent of each filter.
 *
 * Content names the mark (`DestinationRecord.mark`); this file is the only
 * place that knows which drawing goes with the name. One icon family, and no
 * two kinds of place share a glyph: the market hall and the grocer both sell
 * food and still read apart.
 */

import type { PlaceCategory } from '@roomate/content';
import type { IconComponent } from '../../ui/icons/index.ts';
import {
  Bike,
  Building2,
  Bus,
  CarTaxiFront,
  Carrot,
  Footprints,
  Hammer,
  HeartPulse,
  House,
  Map as MapGlyph,
  MapPin,
  Martini,
  Plane,
  Ship,
  Shirt,
  ShoppingBasket,
  Sofa,
  Store,
  TrainFront,
  TramFront,
  Trees,
} from './icons.ts';

const GLYPHS: Readonly<Record<string, IconComponent>> = {
  home: House,
  market: ShoppingBasket,
  food: Carrot,
  goods: Store,
  clothes: Shirt,
  tools: Hammer,
  homeware: Sofa,
  wheels: Bike,
  care: HeartPulse,
  night: Martini,
  green: Trees,
  plane: Plane,
  walk: Footprints,
  longwalk: Footprints,
  nextdoor: Footprints,
  taxi: CarTaxiFront,
  loop: Bus,
  bus: Bus,
  metro: TrainFront,
  intercity: TrainFront,
  glide: TramFront,
  ferry: Ship,
  district: MapGlyph,
  city: Building2,
};

export const markOf = (mark: string): IconComponent => GLYPHS[mark] ?? MapPin;

/** The accent custom property a filter is drawn in, defined in `styles/tokens.css`. */
export const accentOf = (filter: PlaceCategory): string => `var(--map-pin-${filter})`;
