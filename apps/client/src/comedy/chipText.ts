/**
 * A consequence chip in words and an icon. No chip carries a figure: money
 * is shown by the receipt itself, and only when money really moved.
 */

import { NEED_DISPLAY, buyable, t, type RippleChip } from '@roomate/content';
import {
  Heart,
  HeartCrack,
  Receipt,
  StickyNote,
  Tag,
  Timer,
  TrendingDown,
  TrendingUp,
  type IconComponent,
} from '../ui/icons/index.ts';
import { actorName } from './names.ts';

export interface ChipLook {
  readonly text: string;
  readonly icon: IconComponent;
  /** Up reads warm, down reads cool, news reads gold. */
  readonly mood: 'up' | 'down' | 'news';
}

export function chipLook(who: string, chip: RippleChip): ChipLook {
  const name = actorName(who);
  switch (chip.kind) {
    case 'need':
      return {
        text: t(chip.up ? 'comedy.chip.up' : 'comedy.chip.down', {
          who: name,
          what: NEED_DISPLAY[chip.need].label,
        }),
        icon: chip.up ? TrendingUp : TrendingDown,
        mood: chip.up ? 'up' : 'down',
      };
    case 'bond':
      return {
        text: t(chip.up ? 'comedy.chip.bond.up' : 'comedy.chip.bond.down', {
          who: name,
          other: actorName(chip.withId),
        }),
        icon: chip.up ? Heart : HeartCrack,
        mood: chip.up ? 'up' : 'down',
      };
    case 'patience':
      return {
        text: t(chip.up ? 'comedy.chip.patience.up' : 'comedy.chip.patience.down'),
        icon: Timer,
        mood: chip.up ? 'up' : 'down',
      };
    case 'nickname':
      return {
        text: t('comedy.chip.nickname', { who: name, name: chip.name }),
        icon: Tag,
        mood: 'news',
      };
    case 'scar':
      return { text: t(`comedy.scar.${chip.scar}`), icon: StickyNote, mood: 'news' };
    case 'receipt':
      return {
        text: t('comedy.chip.receipt', { who: name, item: buyable(chip.buyableId)?.name ?? '' }),
        icon: Receipt,
        mood: 'news',
      };
  }
}
