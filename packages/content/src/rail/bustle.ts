/**
 * Riverside Central, busy (the founder, 16 December, after Film 2 v1:
 * "city vibes busy people around"). The numbers behind the commuters the
 * station adds to its seated and waiting few (`world/rail/stationBustle.ts`):
 * people walking in off the forecourt, through the hall and the gates and
 * down to the platforms, and back up and out; people coming up onto the
 * platforms to wait, boarding the train when its doors open and riding
 * out in it; and the people it brings, stepping off and going down.
 *
 * Metres, real seconds and sim hours.
 */

export const STATION_BUSTLE = {
  /** The most people the station draws at once, the calm few included: the crowd's instance count. */
  capacity: 240,
  /** Walkers through the hall at the busiest hour. */
  hallWalkers: 48,
  /** Waiting for each train on each face of a platform, at the busiest. */
  boarders: 12,
  /** Stepping off each train, at the busiest. */
  alighters: 10,
  /** Walking pace, metres a second, picked per person between these. */
  pace: { min: 1.05, max: 1.45 },
  /** Of the hall walkers, the share who stop at a ticket machine on the way in. */
  machineShare: 0.3,
  /** Seconds at a ticket machine. */
  machineSeconds: 6,
  /** Seconds a hall walker spends below, on the platforms, between going down and coming up. */
  belowSeconds: { min: 30, max: 90 },
  /** Seconds between one alighting passenger and the next at the same door. */
  alightGapSeconds: 0.9,
  /** Standing back from the platform edge: past the safety line by this much. */
  waitBackM: 0.6,
  /** Either side of a doorway, waiting for it to open. */
  waitAsideM: 1.1,
  /** Inside the car, standing in the vestibule, from the side wall. */
  insideM: 0.7,
  /**
   * The share of the busiest, hour by hour: the morning and evening rush,
   * a lunchtime bump, and never empty while the trains run.
   */
  busyByHour: [
    0.1, 0.08, 0.06, 0.06, 0.1, 0.25, 0.55, 0.9, 1, 0.75, 0.5, 0.45, 0.55, 0.5, 0.45, 0.5, 0.7,
    0.95, 1, 0.8, 0.6, 0.45, 0.3, 0.18,
  ],
} as const;

/** How busy the station is at a sim hour, 0 to 1. */
export function stationBusyAt(hour: number): number {
  const index = ((Math.floor(hour) % 24) + 24) % 24;
  return STATION_BUSTLE.busyByHour[index] ?? 0;
}
