/**
 * The glyph for each way on the pause map.
 *
 * Content names a way's icon; this is where the naming becomes a drawing.
 * One set, Lucide, the set the rest of the game already uses, and never a
 * pictograph. A way whose glyph is missing would be a tile with a hole in
 * it, so the record is exhaustive and the compiler keeps it that way.
 */

import {
  Archive,
  Backpack,
  Car,
  CalendarDays,
  ChartColumn,
  Coins,
  Flag,
  HeartPulse,
  Hammer,
  House,
  Map,
  PiggyBank,
  ReceiptText,
  Shirt,
  Store,
  Trophy,
  Users,
  Medal,
  ScrollText,
} from '../../ui/icons/index.ts';
import type { WayIcon } from '@roomate/content';

const SIZE = 22;
const STROKE = 2.4;

export const WAY_GLYPHS: Readonly<Record<WayIcon, React.JSX.Element>> = {
  jar: <Coins size={SIZE} strokeWidth={STROKE} aria-hidden />,
  trail: <ReceiptText size={SIZE} strokeWidth={STROKE} aria-hidden />,
  stash: <PiggyBank size={SIZE} strokeWidth={STROKE} aria-hidden />,
  papers: <ScrollText size={SIZE} strokeWidth={STROKE} aria-hidden />,
  work: <Hammer size={SIZE} strokeWidth={STROKE} aria-hidden />,
  larder: <Archive size={SIZE} strokeWidth={STROKE} aria-hidden />,
  life: <HeartPulse size={SIZE} strokeWidth={STROKE} aria-hidden />,
  events: <CalendarDays size={SIZE} strokeWidth={STROKE} aria-hidden />,
  map: <Map size={SIZE} strokeWidth={STROKE} aria-hidden />,
  kerb: <Car size={SIZE} strokeWidth={STROKE} aria-hidden />,
  shop: <Store size={SIZE} strokeWidth={STROKE} aria-hidden />,
  den: <House size={SIZE} strokeWidth={STROKE} aria-hidden />,
  mileposts: <Flag size={SIZE} strokeWidth={STROKE} aria-hidden />,
  bag: <Backpack size={SIZE} strokeWidth={STROKE} aria-hidden />,
  wardrobe: <Shirt size={SIZE} strokeWidth={STROKE} aria-hidden />,
  badges: <Medal size={SIZE} strokeWidth={STROKE} aria-hidden />,
  stats: <ChartColumn size={SIZE} strokeWidth={STROKE} aria-hidden />,
  flat: <Users size={SIZE} strokeWidth={STROKE} aria-hidden />,
  ranks: <Trophy size={SIZE} strokeWidth={STROKE} aria-hidden />,
};
