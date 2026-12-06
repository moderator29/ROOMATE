import {
  Armchair,
  BatteryFull,
  Camera,
  Clock,
  Coffee,
  Cookie,
  CookingPot,
  Dice5,
  Flashlight,
  Glasses,
  Hand,
  Headphones,
  IceCreamCone,
  Image,
  Key,
  Lamp,
  Lightbulb,
  Link,
  Milk,
  PaintBucket,
  Pizza,
  Radio,
  Rows3,
  Sandwich,
  Shirt,
  Footprints,
  Soup,
  Speaker,
  Sprout,
  Sparkles,
  Ticket,
  TrafficCone,
  Umbrella,
  Wrench,
} from 'lucide-react';
import type { ShopItemDef } from '@roomate/content';

/**
 * The shop's drawings.
 *
 * Content holds the name of an icon, never the icon itself, so this is the
 * one place a stock item is turned into a glyph. One icon set, Lucide, as
 * the house rules require.
 */
const GLYPH: Record<
  ShopItemDef['icon'],
  React.ComponentType<{ size: number; strokeWidth: number }>
> = {
  noodles: Soup,
  coffee: Coffee,
  snack: Cookie,
  lamp: Lamp,
  plant: Sprout,
  rug: Rows3,
  cap: Shirt,
  shades: Glasses,
  chain: Link,
  gloves: Hand,
  speaker: Speaker,
  toolbox: Wrench,
  kettle: CookingPot,
  radio: Radio,
  torch: Flashlight,
  battery: BatteryFull,
  camera: Camera,
  headphones: Headphones,
  cone: TrafficCone,
  key: Key,
  ticket: Ticket,
  clock: Clock,
  dice: Dice5,
  umbrella: Umbrella,
  bucket: PaintBucket,
  soap: Sparkles,
  bulb: Lightbulb,
  cushion: Armchair,
  poster: Image,
  bottle: Milk,
  cheese: Sandwich,
  pizza: Pizza,
  icecream: IceCreamCone,
  slippers: Footprints,
};

export function ItemIcon({
  icon,
  size = 26,
}: {
  readonly icon: ShopItemDef['icon'];
  readonly size?: number;
}): React.JSX.Element {
  const Glyph = GLYPH[icon];
  return <Glyph size={size} strokeWidth={2.2} />;
}
