import type { InteractionVerb } from '@roomate/content';
import {
  Armchair,
  Bed,
  BookOpen,
  Brush,
  CookingPot,
  Coffee,
  DoorOpen,
  Droplets,
  Eye,
  Gamepad2,
  GlassWater,
  Laptop,
  MailCheck,
  Moon,
  Power,
  ShowerHead,
  Shirt,
  Sofa,
  Sprout,
  StickyNote,
  Toilet,
  Trash2,
  Tv,
  Utensils,
  Wind,
  type IconComponent,
} from '../ui/icons/index.ts';

/** A verb that means something else at one thing: the post is letters, not a look. */
const AT_ONE_THING: Readonly<Record<string, IconComponent>> = {
  'check-post': MailCheck,
  'pinboard-read': StickyNote,
};

export function markFor(id: string, verb: InteractionVerb): IconComponent {
  return AT_ONE_THING[id] ?? VERB_ICON[verb];
}

/** What the main key shows for each thing there is to do: the thing, not a hand. */
const VERB_ICON: Readonly<Record<InteractionVerb, IconComponent>> = {
  open: DoorOpen,
  watch: Tv,
  play: Gamepad2,
  sit: Armchair,
  nap: Moon,
  cook: CookingPot,
  prepare: CookingPot,
  eat: Utensils,
  drink: GlassWater,
  raid: Utensils,
  wash: Droplets,
  brew: Coffee,
  sleep: Bed,
  change: Shirt,
  shower: ShowerHead,
  toilet: Toilet,
  brush: Brush,
  chill: Sofa,
  lean: Armchair,
  dry: Wind,
  fold: Shirt,
  check: Eye,
  tidy: Trash2,
  read: BookOpen,
  work: Laptop,
  water: Sprout,
  sweep: Brush,
  'switch-on': Power,
  'switch-off': Power,
};
