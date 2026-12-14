/**
 * Devices and room climate in a home: the rules.
 *
 * `docs/design/HOMES.md` §9. Pure: the clock comes in as minutes, the
 * outside temperature comes in as a number (the region's weather, Lane 5),
 * and nothing here reads a timer or rolls a die. The same state stepped
 * the same way gives the same room and the same bill on every device and on
 * the server.
 */

import {
  DEVICES,
  DEVICE_OF_KIND,
  HOME_COMFORT,
  HOME_COPY,
  type ComfortBand,
  type DeviceKind,
  type InteriorDef,
} from '@roomate/content';
import type { HouseholdState } from '../interact/interact.js';

export interface DeviceState {
  readonly objectId: string;
  readonly kind: DeviceKind;
  /** The room the device stands in, by the interior's room id. */
  readonly room: string;
  /** Index into the device's `settings`; 0 is off. */
  readonly setting: number;
  /** The AC's setting in degrees. Kept while it is off, as a unit does. */
  readonly targetC: number;
}

export interface RoomClimate {
  readonly room: string;
  readonly tempC: number;
}

/** What one device has used since the last bill. */
export interface DeviceUsage {
  readonly objectId: string;
  readonly wattMinutes: number;
  readonly onMinutes: number;
}

export interface HomeState {
  readonly homeId: string;
  /** 0 to 1: how slowly the rooms drift towards outside. */
  readonly insulation: number;
  readonly devices: readonly DeviceState[];
  readonly climate: readonly RoomClimate[];
  readonly usage: readonly DeviceUsage[];
}

/** A home as it is the first time anyone walks in: every device as listed. */
export function createHomeState(
  interior: InteriorDef,
  insulation: number,
  startOn: readonly string[] = [],
): HomeState {
  const devices: DeviceState[] = [];
  for (const object of interior.objects) {
    const kind = DEVICE_OF_KIND[object.kind];
    if (kind === undefined) continue;
    devices.push({
      objectId: object.id,
      kind,
      room: object.room,
      setting: startOn.includes(object.id) ? 1 : 0,
      targetC: HOME_COMFORT.acDefaultC,
    });
  }
  return {
    homeId: interior.id,
    insulation,
    devices,
    climate: interior.rooms.map((room) => ({ room: room.id, tempC: HOME_COMFORT.startRoomC })),
    usage: devices.map((device) => ({ objectId: device.objectId, wattMinutes: 0, onMinutes: 0 })),
  };
}

export type DeviceRefusal = 'no-such-device' | 'no-such-setting' | 'out-of-range';

export type SetDeviceResult =
  | { readonly ok: true; readonly home: HomeState }
  | { readonly ok: false; readonly reason: DeviceRefusal };

/**
 * Set a device. The setting must exist; an AC's degrees must be inside the
 * unit's range. A refusal changes nothing.
 */
export function setDevice(
  home: HomeState,
  objectId: string,
  setting: number,
  targetC?: number,
): SetDeviceResult {
  const device = home.devices.find((d) => d.objectId === objectId);
  if (device === undefined) return { ok: false, reason: 'no-such-device' };
  const def = DEVICES[device.kind];
  if (!Number.isInteger(setting) || setting < 0 || setting >= def.settings.length) {
    return { ok: false, reason: 'no-such-setting' };
  }
  if (
    targetC !== undefined &&
    (device.kind !== 'ac-split' ||
      !Number.isInteger(targetC) ||
      targetC < HOME_COMFORT.acMinC ||
      targetC > HOME_COMFORT.acMaxC)
  ) {
    return { ok: false, reason: 'out-of-range' };
  }
  const next: DeviceState = { ...device, setting, targetC: targetC ?? device.targetC };
  return {
    ok: true,
    home: { ...home, devices: home.devices.map((d) => (d.objectId === objectId ? next : d)) },
  };
}

function towards(from: number, to: number, most: number): number {
  if (Math.abs(to - from) <= most) return to;
  return from + Math.sign(to - from) * most;
}

/**
 * Run the home for `simMinutes`: every room drifts towards outside through
 * its walls, an AC that is on pulls its room to its setting, and every
 * device's draw is counted for the bill.
 */
export function stepHome(home: HomeState, outsideC: number, simMinutes: number): HomeState {
  if (simMinutes <= 0) return home;
  const hours = simMinutes / 60;
  const drift = Math.min(1, HOME_COMFORT.driftPerSimHour * (1 - home.insulation) * hours);
  const climate = home.climate.map((room) => {
    let tempC = room.tempC + (outsideC - room.tempC) * drift;
    for (const device of home.devices) {
      if (device.kind === 'ac-split' && device.room === room.room && device.setting > 0) {
        tempC = towards(tempC, device.targetC, HOME_COMFORT.acPullCPerSimHour * hours);
      }
    }
    return { room: room.room, tempC };
  });
  const usage = home.usage.map((line) => {
    const device = home.devices.find((d) => d.objectId === line.objectId);
    if (device === undefined || device.setting === 0) return line;
    const watts = DEVICES[device.kind].wattsBySetting[device.setting] ?? 0;
    return {
      objectId: line.objectId,
      wattMinutes: line.wattMinutes + watts * simMinutes,
      onMinutes: line.onMinutes + simMinutes,
    };
  });
  return { ...home, climate, usage };
}

/** How warm a room feels: its air, the raccoons in it, less what the fans move. */
export function feltC(home: HomeState, room: string, occupants: number): number {
  const air = home.climate.find((r) => r.room === room)?.tempC ?? HOME_COMFORT.startRoomC;
  let cooling = 0;
  for (const device of home.devices) {
    if (device.room !== room) continue;
    cooling += DEVICES[device.kind].feltCoolingC[device.setting] ?? 0;
  }
  return air + occupants * HOME_COMFORT.occupantWarmthC - cooling;
}

/** Which band a felt temperature falls in. */
export function comfortBand(felt: number): ComfortBand {
  const { bands } = HOME_COMFORT;
  if (felt <= bands.cold) return 'cold';
  if (felt <= bands.cool) return 'cool';
  if (felt <= bands.justRight) return 'just-right';
  if (felt <= bands.warm) return 'warm';
  return 'hot';
}

export interface BillLine {
  readonly objectId: string;
  /** "AC, Bedroom A". */
  readonly name: string;
  /** Whole hours it ran, rounded down; the charge counts every minute. */
  readonly hours: number;
  readonly minor: number;
}

export interface HomeBill {
  readonly lines: readonly BillLine[];
  readonly totalMinor: number;
}

/**
 * The electricity since the last bill, one line per device that ran. Each
 * line is rounded to a whole minor unit on its own, and the total is the sum
 * of the lines, so the bill a player reads always adds up.
 */
export function homeBill(home: HomeState, interior: InteriorDef): HomeBill {
  const roomName = new Map(interior.rooms.map((room) => [room.id, room.name]));
  const lines: BillLine[] = [];
  for (const line of home.usage) {
    if (line.wattMinutes === 0) continue;
    const device = home.devices.find((d) => d.objectId === line.objectId);
    if (device === undefined) continue;
    const kwh = line.wattMinutes / 60_000;
    lines.push({
      objectId: line.objectId,
      name: `${DEVICES[device.kind].billName}, ${roomName.get(device.room) ?? device.room}`,
      hours: Math.floor(line.onMinutes / 60),
      minor: Math.round(kwh * HOME_COMFORT.perKwhMinor),
    });
  }
  return { lines, totalMinor: lines.reduce((sum, line) => sum + line.minor, 0) };
}

/** After the bill is paid: the meter starts again from zero. */
export function clearUsage(home: HomeState): HomeState {
  return {
    ...home,
    usage: home.usage.map((line) => ({ objectId: line.objectId, wattMinutes: 0, onMinutes: 0 })),
  };
}

export interface ElectricityCharge {
  readonly household: HouseholdState;
  readonly home: HomeState;
  readonly bill: HomeBill;
  /** True when the jar covered it and the meter was cleared. */
  readonly paid: boolean;
  readonly text: string | null;
}

/**
 * Settle the electricity out of the household jar, all or nothing.
 *
 * The rent rule, kept: the jar never goes below nothing. A jar that cannot
 * cover the bill is left alone and the meter keeps counting, so the next
 * bill carries what is owed and the player is told it is waiting.
 */
export function chargeElectricity(
  household: HouseholdState,
  home: HomeState,
  interior: InteriorDef,
): ElectricityCharge {
  const bill = homeBill(home, interior);
  if (bill.totalMinor === 0) return { household, home, bill, paid: true, text: null };
  if (household.balance < bill.totalMinor) {
    return { household, home, bill, paid: false, text: HOME_COPY.billWaiting };
  }
  return {
    household: { ...household, balance: household.balance - bill.totalMinor },
    home: clearUsage(home),
    bill,
    paid: true,
    text: HOME_COPY.billPaid,
  };
}
