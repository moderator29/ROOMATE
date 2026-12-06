import { t } from '@roomate/content';
import {
  CalendarDays,
  ChartColumn,
  House,
  Map,
  Backpack,
  Store,
  Trophy,
  Users,
} from 'lucide-react';
import type { TabItem } from '../ui/index.ts';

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
