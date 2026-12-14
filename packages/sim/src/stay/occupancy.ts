/**
 * Who is in a place at an hour: staff lead, seats first, never past the cap.
 *
 * The people-in-a-place rules of `docs/BUILD-FLOW.md` (Lane 1), run over the
 * Overnight's data in `packages/content/src/leisure/people.ts`:
 *
 * 1. **Staff lead.** A place's staff on duty are placed before any guest,
 *    and an area with nobody on duty in its place takes no guests at all.
 * 2. **Seat first.** In every area, guests are put on seats, loungers,
 *    steps and in the water before anybody is put standing.
 * 3. **A density cap.** An area never holds more than its cap, and at any
 *    hour holds its cap scaled by how near the hour is to its peak.
 *
 * Pure and deterministic: the same place and hour always give the same
 * people, on every device, with no randomness at all.
 */

import type { AreaDef, GuestSlotDef, StaffDef } from '@roomate/content';

/** Whether an hour falls inside a span that may run past midnight (`to` up to 48). */
export function withinHours(hour: number, from: number, to: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  if (to <= 24) return h >= from && h < to;
  return h >= from || h < to - 24;
}

/** The distance in hours between two hours of the day, the short way round. */
function hoursApart(a: number, b: number): number {
  const d = Math.abs((((a - b) % 24) + 24) % 24);
  return Math.min(d, 24 - d);
}

/**
 * How many guests an area holds at an hour: its cap at the peak, falling
 * off linearly to a quarter of it `spread` hours away, and none outside its
 * hours. Always a whole number, never above the cap.
 */
export function areaLoad(area: AreaDef, hour: number): number {
  if (!withinHours(hour, area.from, area.to)) return 0;
  const away = Math.min(1, hoursApart(hour, area.peak) / Math.max(1, area.spread));
  const share = 1 - 0.75 * away;
  return Math.min(area.cap, Math.max(1, Math.round(area.cap * share)));
}

/** The staff on duty in a place at an hour. */
export function staffOnDuty(
  staff: readonly StaffDef[],
  place: string,
  hour: number,
): readonly StaffDef[] {
  return staff.filter(
    (member) => member.place === place && withinHours(hour, member.from, member.to),
  );
}

export interface PlaceCrowd {
  readonly staff: readonly StaffDef[];
  readonly guests: readonly GuestSlotDef[];
}

/**
 * Everyone in a place at an hour.
 *
 * Staff first. Then, area by area, the area's load in guests, seats taken
 * before standing spots, each in the order the content lists them. A
 * private place (a guest room) holds nobody but the player.
 */
export function fillPlace(input: {
  readonly place: string;
  readonly hour: number;
  readonly areas: readonly AreaDef[];
  readonly staff: readonly StaffDef[];
  readonly slots: readonly GuestSlotDef[];
  readonly privatePlaces: readonly string[];
}): PlaceCrowd {
  if (input.privatePlaces.includes(input.place)) return { staff: [], guests: [] };
  const staff = staffOnDuty(input.staff, input.place, input.hour);
  if (staff.length === 0) return { staff, guests: [] };
  const guests = input.areas
    .filter((area) => area.place === input.place)
    .flatMap((area) => {
      const load = areaLoad(area, input.hour);
      const own = input.slots.filter((slot) => slot.area === area.id);
      const seated = own.filter((slot) => slot.spot.kind !== 'stand');
      const standing = own.filter((slot) => slot.spot.kind === 'stand');
      return [...seated, ...standing].slice(0, load);
    });
  return { staff, guests };
}
