/** The sign of a food's kind, where there is no picture of it (`FOOD_UNPICTURED`). */

import type { FoodSign as Sign } from '@roomate/content';
import {
  Apple,
  BottleWine,
  Carrot,
  Cookie,
  Croissant,
  CupSoda,
  type IconComponent,
  Package,
  Salad,
  Soup,
} from '../ui/icons/index.ts';

const SIGNS: Readonly<Record<Sign, IconComponent>> = {
  fruit: Apple,
  vegetable: Carrot,
  leaves: Salad,
  bread: Croissant,
  sweet: Cookie,
  bottle: BottleWine,
  cup: CupSoda,
  packet: Package,
  hot: Soup,
};

export function FoodSign({
  sign,
  size,
}: {
  readonly sign: Sign;
  readonly size: number;
}): React.JSX.Element {
  const Icon = SIGNS[sign];
  return <Icon size={size} strokeWidth={2.2} />;
}
