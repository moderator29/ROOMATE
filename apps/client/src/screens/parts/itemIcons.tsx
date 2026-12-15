import {
  Armchair,
  Backpack,
  Bed,
  Brush,
  Package,
  PencilRuler,
  Shirt,
  ShoppingBasket,
  BatteryFull,
  Camera,
  Cap,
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
  Footprints,
  Soup,
  Speaker,
  Sprout,
  Sparkles,
  Ticket,
  TrafficCone,
  Umbrella,
  Wrench,
} from '../../ui/icons/index.ts';
import {
  catalogueItem,
  getShopItem,
  type CatalogueCategory,
  type ShopItemDef,
} from '@roomate/content';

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
  cap: Cap,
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

/**
 * The world catalogue's drawings, by what kind of thing it is.
 *
 * The corner shop names its own glyph on every line; the five hundred items
 * in `packages/content/src/catalogue/` do not, and could not — `icon` on a
 * `ShopItemDef` is a closed union with an exhaustive table here, so until
 * now a thing from the catalogue could not be drawn at all without editing
 * this screen. That is why a wardrobe full of garments had nothing to show.
 *
 * A category is enough: a tile carries the thing's own written name beside
 * the glyph, so the glyph says which drawer it came out of rather than
 * which exact jumper it is. Still Lucide, still one icon set.
 */
const CATEGORY_GLYPH: Record<
  CatalogueCategory,
  React.ComponentType<{ size: number; strokeWidth: number }>
> = {
  produce: ShoppingBasket,
  pantry: Soup,
  readymade: Pizza,
  drink: Coffee,
  clothing: Shirt,
  footwear: Footprints,
  headwear: Cap,
  accessory: Glasses,
  furniture: Armchair,
  homeware: Lamp,
  kitchen: CookingPot,
  bedding: Bed,
  plants: Sprout,
  tech: Speaker,
  tools: Wrench,
  cleaning: Brush,
  hobby: Dice5,
  beauty: Sparkles,
  stationery: PencilRuler,
  travel: Backpack,
  oddment: Package,
};

/**
 * The glyph for anything that can be bought, whichever list sold it.
 *
 * The shop is asked first, because its lines name an exact drawing; a
 * catalogue line falls back to its category. Something neither list knows
 * gets the plain parcel rather than an empty square.
 */
export function ThingIcon({
  itemId,
  size = 26,
}: {
  readonly itemId: string;
  readonly size?: number;
}): React.JSX.Element {
  const shelf = getShopItem(itemId);
  if (shelf !== undefined) return <ItemIcon icon={shelf.icon} size={size} />;
  const listed = catalogueItem(itemId);
  /* The accessory drawer holds frames, chains and bags alike, so where the
     category cannot tell them apart the slot does: a backpack drawn as a
     pair of glasses is a tile a player has to read twice. */
  const Glyph =
    listed === undefined
      ? Package
      : listed.wearSlot === 'back'
        ? Backpack
        : CATEGORY_GLYPH[listed.category];
  return <Glyph size={size} strokeWidth={2.2} />;
}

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
