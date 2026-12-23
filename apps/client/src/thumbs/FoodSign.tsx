/** The sign of a food's kind, where there is no picture of it (`FOOD_UNPICTURED`). */

import type { FoodSign as Sign } from '@roomate/content';
import {
  Apple,
  Boxes,
  BottleWine,
  Carrot,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Cylinder,
  IceCreamCone,
  type IconComponent,
  Loaf,
  Nut,
  Package,
  Salad,
  Shaker,
  Soup,
  Wheat,
} from '../ui/icons/index.ts';

const SIGNS: Readonly<Record<Sign, IconComponent>> = {
  fruit: Apple,
  vegetable: Carrot,
  leaves: Salad,
  loaf: Loaf,
  bread: Croissant,
  sweet: Cookie,
  cone: IceCreamCone,
  bottle: BottleWine,
  cup: CupSoda,
  tin: Cylinder,
  shaker: Shaker,
  cubes: Boxes,
  grain: Wheat,
  nuts: Nut,
  coffee: Coffee,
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
