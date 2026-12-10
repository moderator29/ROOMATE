/**
 * Owning a vehicle: what it costs, who it belongs to and where it is kept.
 *
 * The founder asked to be able to buy vehicles — "cars and bikes, several
 * kinds, small ones cheap and big ones dear, and affordable according to
 * what you have". `docs/VEHICLE-CONTRACT.md` is the seam this answers: the
 * screen sends an id and nothing else, and everything that decides whether
 * a purchase may happen is here.
 *
 * Four rules, from that contract and from `items/purchase.ts` before it:
 *
 * 1. **The price is resolved here, from the catalogue.** It never travels
 *    on a client message. A client that can name the price it pays is a
 *    client that buys a lorry for one coin.
 * 2. **Money and ownership move together or not at all.** The wallet is
 *    debited and the garage written in one value; a refusal leaves the
 *    player exactly as they were.
 * 3. **The same request charges once.** A purchase carries the id of the
 *    request that made it, so a button pressed twice returns the first
 *    result rather than buying a second van.
 * 4. **A refusal is a sentence.** Not a code, not a greyed-out button: the
 *    player is told what is wrong and, when they are short, by how much.
 *
 * Pure and seeded, like everything else in this package: no `Math.random`,
 * no `Date.now`, no timers. The day comes in from the sim clock and the
 * colour from the garage's own sequence.
 */

import {
  GARAGE,
  formatCoins,
  vehicleKind,
  VEHICLE_KINDS,
  type VehicleKind,
  type VehicleKindId,
} from '@roomate/content';
import { canAfford, credit, debit, type WalletClock } from '../economy/wallet.js';
import type { Holdings } from '../items/purchase.js';

/** Where a vehicle lives when nobody is driving it. */
export type VehicleKeep = 'home-kerb';

/** One vehicle in a player's name. */
export interface OwnedVehicle {
  /** Stable for the life of the save: the garage's own sequence. */
  readonly id: string;
  readonly kindId: VehicleKindId;
  /** The paint it was bought in. Chosen here so every device agrees. */
  readonly colour: string;
  readonly boughtOnDay: number;
  readonly paidMinor: number;
  readonly keptAt: VehicleKeep;
  /**
   * The request that bought it.
   *
   * Empty for a vehicle that was granted rather than bought. A repeat of
   * the same request finds this and charges nothing.
   */
  readonly requestId: string;
}

/** Everything a player owns that has wheels. */
export interface Garage {
  readonly vehicles: readonly OwnedVehicle[];
  readonly nextId: number;
}

export const EMPTY_GARAGE: Garage = { vehicles: [], nextId: 1 };

/** Refusals, as real sentences. No codes reach a screen. */
export const VEHICLE_REFUSAL = {
  unknown: 'Nobody sells that.',
  notForSale: 'That one is not for sale.',
  short: 'Not enough coins in the jar.',
  owned: 'You already keep one of those.',
  shut: 'The forecourt is shut.',
  full: 'There is nowhere to keep another one.',
} as const;

export interface VehicleRefusal {
  readonly ok: false;
  readonly reason: string;
  /** How far short, when that is why. Zero otherwise. */
  readonly shortByMinor: number;
}

export interface VehicleBought {
  readonly ok: true;
  readonly holdings: Holdings;
  readonly garage: Garage;
  readonly vehicle: OwnedVehicle;
  readonly paidMinor: number;
  readonly leftMinor: number;
  /** True when this request had already been paid for. Nothing moved. */
  readonly repeat: boolean;
}

export type VehiclePurchaseResult = VehicleBought | VehicleRefusal;

/** Whether this kind can be bought at all, or only hired. */
export function forSale(kind: VehicleKind): boolean {
  return kind.priceMinor > 0;
}

/** Everything the dealer has on the forecourt, cheapest first. */
export const VEHICLES_FOR_SALE: readonly VehicleKind[] = [...VEHICLE_KINDS]
  .filter(forSale)
  .sort((a, b) => a.priceMinor - b.priceMinor);

/** Whether this player already keeps one of these. */
export function keepsVehicle(garage: Garage, kindId: VehicleKindId): boolean {
  return garage.vehicles.some((vehicle) => vehicle.kindId === kindId);
}

/**
 * The paint a vehicle comes in, decided from the garage's own sequence.
 *
 * Not random: two players who buy the fourth hatchback of their lives get
 * the same colour, and a replay of the same save gives the same street.
 */
function colourFor(kind: VehicleKind, sequence: number): string {
  const first = kind.colours[0];
  if (first === undefined) return '#d9cdbc';
  return kind.colours[sequence % kind.colours.length] ?? first;
}

/**
 * Buy one vehicle.
 *
 * `requestId` is the client's own id for the press. The same id twice
 * returns the purchase that already happened, with `repeat` true and
 * nothing moved — which is how a double tap costs one van.
 */
export function buyVehicle(
  holdings: Holdings,
  garage: Garage,
  kindId: string,
  at: WalletClock,
  requestId: string,
  open = true,
): VehiclePurchaseResult {
  const already = garage.vehicles.find(
    (vehicle) => vehicle.requestId !== '' && vehicle.requestId === requestId,
  );
  if (already !== undefined) {
    return {
      ok: true,
      holdings,
      garage,
      vehicle: already,
      paidMinor: already.paidMinor,
      leftMinor: holdings.wallet.balanceMinor,
      repeat: true,
    };
  }

  const kind = VEHICLE_KINDS.find((candidate) => candidate.id === kindId);
  if (kind === undefined) {
    return { ok: false, reason: VEHICLE_REFUSAL.unknown, shortByMinor: 0 };
  }
  if (!forSale(kind)) {
    return { ok: false, reason: VEHICLE_REFUSAL.notForSale, shortByMinor: 0 };
  }
  if (!open) return { ok: false, reason: VEHICLE_REFUSAL.shut, shortByMinor: 0 };
  if (keepsVehicle(garage, kind.id)) {
    return { ok: false, reason: VEHICLE_REFUSAL.owned, shortByMinor: 0 };
  }
  if (garage.vehicles.length >= GARAGE.keptLimit) {
    return { ok: false, reason: VEHICLE_REFUSAL.full, shortByMinor: 0 };
  }

  const price = kind.priceMinor;
  if (!canAfford(holdings.wallet, price)) {
    return {
      ok: false,
      reason: VEHICLE_REFUSAL.short,
      shortByMinor: Math.max(0, price - holdings.wallet.balanceMinor),
    };
  }

  const paid = debit(holdings.wallet, price, 'spend', kind.label, at);
  /* Unreachable: `canAfford` ran on the same wallet and the same amount.
     Refusing with the holdings untouched rather than asserting means that
     if a debit ever grows a second condition, this refuses cleanly instead
     of giving a lorry away. */
  if (!paid.ok) return { ok: false, reason: paid.reason, shortByMinor: 0 };

  const vehicle: OwnedVehicle = {
    id: `v${garage.nextId}`,
    kindId: kind.id,
    colour: colourFor(kind, garage.nextId),
    boughtOnDay: at.day,
    paidMinor: price,
    keptAt: 'home-kerb',
    requestId,
  };

  return {
    ok: true,
    holdings: { wallet: paid.wallet, inventory: holdings.inventory },
    garage: { vehicles: [...garage.vehicles, vehicle], nextId: garage.nextId + 1 },
    vehicle,
    paidMinor: price,
    leftMinor: paid.wallet.balanceMinor,
    repeat: false,
  };
}

/** Sell one back, for a share of what it cost. */
export function sellVehicle(
  holdings: Holdings,
  garage: Garage,
  vehicleId: string,
  at: WalletClock,
): VehiclePurchaseResult | { readonly ok: false; readonly reason: string } {
  const vehicle = garage.vehicles.find((candidate) => candidate.id === vehicleId);
  if (vehicle === undefined) {
    return { ok: false, reason: VEHICLE_REFUSAL.unknown, shortByMinor: 0 };
  }
  const back = Math.max(1, Math.floor(vehicle.paidMinor * GARAGE.resaleShare));
  const paid = credit(holdings.wallet, back, 'refund', vehicle.kindId, at);
  if (!paid.ok) return { ok: false, reason: paid.reason, shortByMinor: 0 };
  return {
    ok: true,
    holdings: { wallet: paid.wallet, inventory: holdings.inventory },
    garage: {
      vehicles: garage.vehicles.filter((candidate) => candidate.id !== vehicleId),
      nextId: garage.nextId,
    },
    vehicle,
    paidMinor: back,
    leftMinor: paid.wallet.balanceMinor,
    repeat: false,
  };
}

/** How a vehicle is grouped on the forecourt. The screen's icon and sort. */
export type VehicleGroup = 'bike' | 'car' | 'van';

export function groupOf(kind: VehicleKind): VehicleGroup {
  if (kind.wheels === 2) return 'bike';
  return kind.class === 'utility' ? 'van' : 'car';
}

export type VehicleSize = 'small' | 'medium' | 'large';

export function sizeOf(kind: VehicleKind): VehicleSize {
  if (kind.length < GARAGE.smallUnderM) return 'small';
  return kind.length < GARAGE.largeOverM ? 'medium' : 'large';
}

/** Whether this player may buy this one right now, and what to say if not. */
export type OfferState =
  | { readonly kind: 'ready' }
  | { readonly kind: 'short'; readonly line: string; readonly shortByMinor: number }
  | { readonly kind: 'owned'; readonly line: string }
  | { readonly kind: 'unavailable'; readonly line: string };

/** One vehicle on the forecourt, as the screen reads it. */
export interface VehicleOffer {
  readonly id: VehicleKindId;
  readonly name: string;
  readonly kind: VehicleGroup;
  readonly size: VehicleSize;
  readonly line: string;
  readonly priceMinor: number;
  readonly state: OfferState;
  readonly facts: readonly { readonly label: string; readonly value: string }[];
}

export interface Forecourt {
  readonly dealerName: string;
  readonly open: boolean;
  readonly closedLine: string | null;
  readonly offers: readonly VehicleOffer[];
  readonly owned: readonly OwnedVehicle[];
}

function factsOf(kind: VehicleKind): readonly { label: string; value: string }[] {
  return [
    { label: 'Wheels', value: `${kind.wheels}` },
    { label: 'Top speed', value: `${kind.topSpeedKph} kph` },
    { label: 'Length', value: `${kind.length.toFixed(1)} m` },
  ];
}

function stateOf(
  kind: VehicleKind,
  holdings: Holdings,
  garage: Garage,
  open: boolean,
): OfferState {
  if (keepsVehicle(garage, kind.id)) return { kind: 'owned', line: VEHICLE_REFUSAL.owned };
  if (!open) return { kind: 'unavailable', line: VEHICLE_REFUSAL.shut };
  if (garage.vehicles.length >= GARAGE.keptLimit) {
    return { kind: 'unavailable', line: VEHICLE_REFUSAL.full };
  }
  const gap = kind.priceMinor - holdings.wallet.balanceMinor;
  if (gap > 0) {
    return { kind: 'short', line: `Short by ${formatCoins(gap)}.`, shortByMinor: gap };
  }
  return { kind: 'ready' };
}

/**
 * The whole forecourt, for the screen.
 *
 * Everything is listed, cheapest first: what a player cannot afford yet is
 * shown with the reason rather than hidden, because the car you want is
 * the reason to go to work. `docs/VEHICLE-CONTRACT.md` §5.
 */
export function forecourt(
  holdings: Holdings,
  garage: Garage,
  open = true,
  dealerName = GARAGE.dealerName,
): Forecourt {
  return {
    dealerName,
    open,
    closedLine: open ? null : VEHICLE_REFUSAL.shut,
    offers: VEHICLES_FOR_SALE.map((kind) => ({
      id: kind.id,
      name: kind.label,
      kind: groupOf(kind),
      size: sizeOf(kind),
      line: GARAGE.lines[kind.id] ?? '',
      priceMinor: kind.priceMinor,
      state: stateOf(kind, holdings, garage, open),
      facts: factsOf(kind),
    })),
    owned: garage.vehicles,
  };
}

/** The kind record behind an owned vehicle, for drawing it. */
export function kindOfOwned(vehicle: OwnedVehicle): VehicleKind {
  return vehicleKind(vehicle.kindId);
}
