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
} from '../../ui/icons/index.ts';
import type { PlaceCategory } from '@roomate/content';

const SIZE = 18;

const GLYPHS: Readonly<Record<string, React.JSX.Element>> = {
  home: <House size={SIZE} />,
  market: <ShoppingBasket size={SIZE} />,
  food: <Carrot size={SIZE} />,
  goods: <Store size={SIZE} />,
  clothes: <Shirt size={SIZE} />,
  tools: <Hammer size={SIZE} />,
  homeware: <Sofa size={SIZE} />,
  wheels: <Bike size={SIZE} />,
  care: <HeartPulse size={SIZE} />,
  night: <Martini size={SIZE} />,
  green: <Trees size={SIZE} />,
  plane: <Plane size={SIZE} />,
  loop: <Bus size={SIZE} />,
  metro: <TrainFront size={SIZE} />,
  intercity: <TrainFront size={SIZE} />,
  glide: <TramFront size={SIZE} />,
  bus: <Bus size={SIZE} />,
  ferry: <Ship size={SIZE} />,
  district: <MapGlyph size={SIZE} />,
  city: <Building2 size={SIZE} />,
};

export function MarkGlyph({ mark }: { readonly mark: string }): React.JSX.Element {
  return GLYPHS[mark] ?? <MapPin size={SIZE} />;
}

/** The accent custom property a filter is drawn in, defined in `CityMap.module.css`. */
export function accentOf(filter: PlaceCategory): string {
  return `var(--m-accent-${filter})`;
}
