/**
 * What the ticket machine's sheet shows, worked out once, for Cloud E's
 * Lane 36 components to draw (they own the look; this owns the data).
 *
 * A pure view model: from the station, the minute, the tickets already held
 * and the Jar's balance, every destination the network reaches from here,
 * nearest first, each with the honest price (the day cap applied), the
 * route in plain words, the platform and the next departure, and whether
 * the Jar can cover it. No price on this sheet is ever a guess: each is the
 * same quote the sale will make.
 */

import {
  RAIL_COPY,
  TAILWAY_STOPS,
  formatCoins,
  tailwayLine,
  tailwayStop,
  type TailwayClass,
} from '@roomate/content';
import {
  clockAt,
  quoteTailwayTicket,
  tailwaySpentToday,
  tailwayWalkMetres,
  type TailwayTicket,
} from '@roomate/sim';

export interface RailSheetRow {
  readonly toStop: string;
  readonly name: string;
  /** Plain coins, as the Jar shows them; "0" once the day cap is reached. */
  readonly price: string;
  readonly priceMinor: number;
  readonly capReached: boolean;
  /** "Moss Line, then the Glide". */
  readonly route: string;
  readonly platform: string | null;
  /** "08:14". */
  readonly departs: string;
  readonly minutesToGo: number;
  readonly affordable: boolean;
}

export interface RailSheet {
  readonly fromStop: string;
  readonly title: string;
  readonly idle: string;
  readonly rows: readonly RailSheetRow[];
}

export interface RailSheetInput {
  readonly fromStop: string;
  /** Absolute sim minutes. */
  readonly minute: number;
  readonly tickets: readonly TailwayTicket[];
  readonly balanceMinor: number;
  readonly cls?: TailwayClass;
}

export function railTicketSheet(input: RailSheetInput): RailSheet {
  const from = tailwayStop(input.fromStop);
  const spent = tailwaySpentToday(input.tickets, Math.floor(input.minute / 1440));
  const rows: RailSheetRow[] = [];
  const order = TAILWAY_STOPS.filter((stop) => stop.id !== input.fromStop && stop.kind !== 'bus-stop')
    .map((stop) => ({ stop, metres: from === undefined ? 0 : tailwayWalkMetres(from.at, stop.at) }))
    .sort((a, b) => a.metres - b.metres);
  for (const { stop } of order) {
    const quoted = quoteTailwayTicket(input.fromStop, stop.id, input.minute, {
      cls: input.cls ?? 'standard',
      spentTodayMinor: spent,
    });
    if (!quoted.ok) continue;
    const { quote } = quoted;
    const first = quote.rides[0];
    const lines = [...new Set(quote.rides.map((ride) => tailwayLine(ride.lineId)?.name ?? ride.lineId))];
    rows.push({
      toStop: stop.id,
      name: stop.name,
      price: formatCoins(quote.fareMinor),
      priceMinor: quote.fareMinor,
      capReached: quote.capReached,
      route: lines.join(', then '),
      platform: first === undefined ? null : (tailwayLine(first.lineId)?.platforms[input.fromStop]?.[first.direction] ?? null),
      departs: clockAt(quote.departs),
      minutesToGo: Math.max(0, Math.ceil(quote.departs - input.minute)),
      affordable: quote.fareMinor <= input.balanceMinor,
    });
  }
  return {
    fromStop: input.fromStop,
    title: RAIL_COPY['machine.choose'],
    idle: RAIL_COPY['machine.idle'],
    rows,
  };
}
