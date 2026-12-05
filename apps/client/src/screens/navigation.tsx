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
 * The bottom bar outside the flat, exactly the four on the app board.
 * Tab ids are route names, so selecting a tab is a route change.
 */
export const SHELL_TABS: readonly TabItem[] = [
  { id: 'home', label: 'Home', icon: <House size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  { id: 'friends', label: 'Friends', icon: <Users size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'stats',
    label: 'Stats',
    icon: <ChartColumn size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  { id: 'shop', label: 'Shop', icon: <Store size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
];

/**
 * The bottom bar inside the flat: the seven from the HUD board. On a phone
 * TabBar keeps the first four and moves the rest into a More sheet.
 * Exported for the HUD, which arranges the in-flat screen.
 */
export const FLAT_TABS: readonly TabItem[] = [
  { id: 'home', label: 'Home', icon: <House size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  { id: 'shop', label: 'Shop', icon: <Store size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: <Backpack size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  { id: 'map', label: 'Map', icon: <Map size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  { id: 'friends', label: 'Friends', icon: <Users size={ICON_SIZE} strokeWidth={ICON_STROKE} /> },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    icon: <Trophy size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
  {
    id: 'events',
    label: 'Events',
    icon: <CalendarDays size={ICON_SIZE} strokeWidth={ICON_STROKE} />,
  },
];
