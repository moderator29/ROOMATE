/**
 * Where a player can go.
 *
 * Gate 1 has one open destination, the flat, and a handful of locked ones so
 * the screen tells the truth about what is coming. The destination screen
 * reads nothing but this array, so a later gate can swap it for real data
 * without touching a component.
 */

export type DestinationState = 'open' | 'locked';

/** Which icon the screen draws. Content holds the name, never the drawing. */
export type DestinationIcon =
  'home' | 'grocery' | 'restaurant' | 'park' | 'transport' | 'nightlife';

export interface DestinationDef {
  readonly id: string;
  /** Stable id for a future localisation layer to key the name off. */
  readonly nameId: string;
  readonly name: string;
  readonly lineId: string;
  /** One written line. Twelve words or fewer. Never "coming soon". */
  readonly line: string;
  readonly icon: DestinationIcon;
  readonly state: DestinationState;
  /** What the right-hand button says. */
  readonly actionId: string;
  readonly action: string;
}

export const DESTINATIONS: readonly DestinationDef[] = [
  {
    id: 'flat-3b',
    nameId: 'destination.flat3b.name',
    name: 'Flat 3B',
    lineId: 'destination.flat3b.line',
    line: 'Home. Four raccoons, one kitchen, rent every week.',
    icon: 'home',
    state: 'open',
    actionId: 'destination.action.enter',
    action: 'Enter',
  },
  {
    id: 'grocery',
    nameId: 'destination.grocery.name',
    name: 'Corner grocery',
    lineId: 'destination.grocery.line',
    line: 'Opens after the flat. Food you buy instead of food you steal.',
    icon: 'grocery',
    state: 'locked',
    actionId: 'destination.action.locked',
    action: 'Locked',
  },
  {
    id: 'restaurant',
    nameId: 'destination.restaurant.name',
    name: 'Noodle place',
    lineId: 'destination.restaurant.line',
    line: 'Opens after the flat. Eat out, or work the kitchen for rent.',
    icon: 'restaurant',
    state: 'locked',
    actionId: 'destination.action.locked',
    action: 'Locked',
  },
  {
    id: 'park',
    nameId: 'destination.park.name',
    name: 'The park',
    lineId: 'destination.park.line',
    line: 'Opens after the flat. Somewhere to argue that is not the hallway.',
    icon: 'park',
    state: 'locked',
    actionId: 'destination.action.locked',
    action: 'Locked',
  },
  {
    id: 'transport',
    nameId: 'destination.transport.name',
    name: 'Transport hub',
    lineId: 'destination.transport.line',
    line: 'Opens after the flat. The way out to everywhere else.',
    icon: 'transport',
    state: 'locked',
    actionId: 'destination.action.locked',
    action: 'Locked',
  },
  {
    id: 'nightlife',
    nameId: 'destination.nightlife.name',
    name: 'Nightlife strip',
    lineId: 'destination.nightlife.line',
    line: 'Opens after the flat. Late nights, worse mornings, better stories.',
    icon: 'nightlife',
    state: 'locked',
    actionId: 'destination.action.locked',
    action: 'Locked',
  },
];
