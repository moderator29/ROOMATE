import { t, tl, tt, tw } from '@roomate/content';
import {
  Backpack,
  CalendarDays,
  Car,
  ChartColumn,
  Coins,
  Hammer,
  HeartPulse,
  House,
  Map,
  Store,
  Trophy,
  Users,
} from '../ui/icons/index.ts';
import type { TabItem } from '../ui/index.ts';
import type { Route } from '../state/router.ts';

const ICON_SIZE = 22;
const ICON_STROKE = 2.4;

/**
 * The bottom bar outside the flat: the four on the app board, plus the
 * leaderboard, which Home links to and which otherwise left the bar with
 * nothing lit while the player stood on it. Five is the phone limit, so
 * nothing moves into a More sheet.
 * Tab ids are route names, so selecting a tab is a route change.
 */
export const SHELL_TABS: readonly TabItem[] = [
  { id: 'home', label: t('tab.home'), icon: <House size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'friends',
    label: t('tab.friends'),
    icon: <Users size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  {
    id: 'stats',
    label: t('tab.stats'),
    icon: <ChartColumn size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  { id: 'shop', label: t('tab.shop'), icon: <Store size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'leaderboard',
    label: t('tab.leaderboard'),
    icon: <Trophy size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
];

/**
 * The bottom bar inside the flat: the seven from the HUD board. On a phone
 * TabBar keeps the first four and moves the rest into a More sheet.
 * Exported for the HUD, which arranges the in-flat screen.
 */
export const FLAT_TABS: readonly TabItem[] = [
  { id: 'home', label: t('tab.home'), icon: <House size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  { id: 'shop', label: t('tab.shop'), icon: <Store size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'inventory',
    label: t('tab.inventory'),
    icon: <Backpack size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  { id: 'map', label: t('tab.map'), icon: <Map size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'friends',
    label: t('tab.friends'),
    icon: <Users size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  {
    id: 'leaderboard',
    label: t('tab.leaderboard'),
    icon: <Trophy size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  {
    id: 'events',
    label: t('tab.events'),
    icon: <CalendarDays size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
];

/**
 * The seven screens that are not on the board's four rows and not in the
 * bottom bar either. Without this strip they are only reachable from inside
 * the flat, which leaves finished screens behind a door.
 *
 * It lives here rather than inside the Home screen because this file is the
 * one place every navigation system is declared, and `navigationNames.test.ts`
 * reads all of them to prove no feature wears two names.
 */
export interface QuickLink {
  readonly route: Route;
  readonly label: string;
  readonly icon: React.JSX.Element;
}

/**
 * The rail's doors as hotbar keys, for Home below 1180 px where the rail is
 * not drawn. Ranks is not here: Home already has its row.
 */
export const RAIL_DOORS: readonly QuickLink[] = [
  {
    route: 'friends',
    label: t('tab.friends'),
    icon: <Users size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'stats',
    label: t('tab.stats'),
    icon: <ChartColumn size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'shop',
    label: t('tab.shop'),
    icon: <Store size={20} strokeWidth={2.6} aria-hidden />,
  },
];

export const QUICK_LINKS: readonly QuickLink[] = [
  {
    route: 'work',
    label: tw('work.door'),
    icon: <Hammer size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'life',
    label: tl('life.door'),
    icon: <HeartPulse size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'jar',
    label: t('jar.title'),
    icon: <Coins size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'inventory',
    label: t('tab.inventory'),
    icon: <Backpack size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'events',
    label: t('tab.events'),
    icon: <CalendarDays size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'map',
    label: t('destinations.title'),
    icon: <Map size={20} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'kerb',
    label: tt('kerb.title'),
    icon: <Car size={20} strokeWidth={2.6} aria-hidden />,
  },
];
