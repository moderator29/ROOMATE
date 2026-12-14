/**
 * The mark each kind of destination wears, and the accent of each filter.
 *
 * Content names the mark (`DestinationRecord.mark`); this file is the only
 * place that knows which drawing goes with the name. One icon set (Lucide),
 * 18 px, and no two kinds of place share a glyph: the market hall and the
 * grocer both sell food and still read apart (directive §8).
 *
 * Place colour is the accent layer only (BUILD-FLOW ruling 4): it tints the
 * mark's disc and the selected outline, never a surface.
 */

import {
  Bike,
  CarTaxiFront,
  Footprints,
  Building2,
  Bus,
  Carrot,
  Hammer,
  HeartPulse,
  House,
  Map as MapGlyph,
  MapPin,
  Plane,
  Ship,
  TramFront,
  Martini,
  Shirt,
  ShoppingBasket,
  Sofa,
  Store,
  TrainFront,
  Trees,
} from './icons.ts';
import type { PlaceCategory } from '@roomate/content';

const SIZE = 18;
const STROKE = 2.2;

const GLYPHS: Readonly<Record<string, React.JSX.Element>> = {
  home: <House size={SIZE} strokeWidth={STROKE} />,
  market: <ShoppingBasket size={SIZE} strokeWidth={STROKE} />,
  food: <Carrot size={SIZE} strokeWidth={STROKE} />,
  goods: <Store size={SIZE} strokeWidth={STROKE} />,
  clothes: <Shirt size={SIZE} strokeWidth={STROKE} />,
  tools: <Hammer size={SIZE} strokeWidth={STROKE} />,
  homeware: <Sofa size={SIZE} strokeWidth={STROKE} />,
  wheels: <Bike size={SIZE} strokeWidth={STROKE} />,
  care: <HeartPulse size={SIZE} strokeWidth={STROKE} />,
  night: <Martini size={SIZE} strokeWidth={STROKE} />,
  green: <Trees size={SIZE} strokeWidth={STROKE} />,
  plane: <Plane size={SIZE} strokeWidth={STROKE} />,
  walk: <Footprints size={SIZE} strokeWidth={STROKE} />,
  taxi: <CarTaxiFront size={SIZE} strokeWidth={STROKE} />,
  loop: <Bus size={SIZE} strokeWidth={STROKE} />,
  metro: <TrainFront size={SIZE} strokeWidth={STROKE} />,
  intercity: <TrainFront size={SIZE} strokeWidth={STROKE} />,
  glide: <TramFront size={SIZE} strokeWidth={STROKE} />,
  bus: <Bus size={SIZE} strokeWidth={STROKE} />,
  ferry: <Ship size={SIZE} strokeWidth={STROKE} />,
  district: <MapGlyph size={SIZE} strokeWidth={STROKE} />,
  city: <Building2 size={SIZE} strokeWidth={STROKE} />,
};

export function MarkGlyph({ mark }: { readonly mark: string }): React.JSX.Element {
  return GLYPHS[mark] ?? <MapPin size={SIZE} strokeWidth={STROKE} />;
}

/** The accent custom property a filter is drawn in, defined in `CityMap.module.css`. */
export function accentOf(filter: PlaceCategory): string {
  return `var(--m-accent-${filter})`;
}
