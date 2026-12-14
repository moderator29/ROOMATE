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
import { CoinMark } from '../../ui/CoinMark.tsx';

const SIZE = 22;

export const WAY_GLYPHS: Readonly<Record<WayIcon, React.JSX.Element>> = {
  jar: <CoinMark size={SIZE} />,
  trail: <ReceiptText size={SIZE} aria-hidden />,
  stash: <PiggyBank size={SIZE} aria-hidden />,
  papers: <ScrollText size={SIZE} aria-hidden />,
  work: <Hammer size={SIZE} aria-hidden />,
  larder: <Archive size={SIZE} aria-hidden />,
  life: <HeartPulse size={SIZE} aria-hidden />,
  events: <CalendarDays size={SIZE} aria-hidden />,
  map: <Map size={SIZE} aria-hidden />,
  kerb: <Car size={SIZE} aria-hidden />,
  shop: <Store size={SIZE} aria-hidden />,
  den: <House size={SIZE} aria-hidden />,
  mileposts: <Flag size={SIZE} aria-hidden />,
  bag: <Backpack size={SIZE} aria-hidden />,
  wardrobe: <Shirt size={SIZE} aria-hidden />,
  badges: <Medal size={SIZE} aria-hidden />,
  stats: <ChartColumn size={SIZE} aria-hidden />,
  flat: <Users size={SIZE} aria-hidden />,
  ranks: <Trophy size={SIZE} aria-hidden />,
};
