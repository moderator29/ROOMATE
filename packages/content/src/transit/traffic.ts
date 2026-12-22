/**
 * Traffic, as tuning: how much of it there is, and how it behaves.
 *
 * A city street is not a carousel. The number of vehicles out follows the
 * hour — almost nothing at four in the morning, a thick stream at eight —
 * and they keep a gap, slow for the vehicle in front, and stop for a raccoon
 * in the road. The rules that do all that are pure and live in
 * `packages/sim/src/transit/traffic.ts`; these are the only numbers.
 *
 * Metres, seconds and sim hours.
 */

/**
 * How busy the road is, hour by hour, as a fraction of `maxVehicles`.
 *
 * Index is the sim hour, 0 to 23. Two humps: people leaving in the morning
 * and coming back in the evening, a lull in the small hours, and never quite
 * nothing, because a delivery van at three in the morning is a city.
 */
export const TRAFFIC_BY_HOUR: readonly number[] = [
  0.1, 0.07, 0.05, 0.05, 0.08, 0.2, 0.45, 0.8, 1, 0.85, 0.65, 0.6, 0.62, 0.6, 0.58, 0.62, 0.78,
  0.95, 1, 0.8, 0.6, 0.45, 0.3, 0.18,
];

export const TRAFFIC = {
  /**
   * The most vehicles in a district at the busiest hour.
   *
   * Not a draw-call budget, which is what this comment used to say and what
   * held the number down. `apps/client/src/world/transit/fleet.ts` draws the
   * whole fleet in five `InstancedMesh`es — hull, cabin, glass, wheel, lamp —
   * so one more van costs nine matrices a frame and no draw call at all.
   *
   * What really caps it is road. Market Row has nine drivable streets, two
   * lanes each: 3,388 lane metres. Sixteen vehicles is one every 212 m, which
   * is an empty city, and emptiness was the note. Forty is one every 85 m —
   * still seven times `slowGapM`, so nothing queues that would not have
   * queued before — and four times the morning stream on screen.
   *
   * Twenty-four since 14 December, the founder's "don't make it crowded…
   * make it organized neat street": one every 140 m at the busiest hour,
   * light traffic that keeps the road alive without filling it.
   *
   * Forty-two since 16 December, on the founder's newer word: "city vibes
   * busy people around… streets road… the flow cars moving". One every
   * 80 m at the busiest hour — still seven times `slowGapM`, so the road
   * flows rather than queues — and the same five draws as before.
   */
  maxVehicles: 42,
  /** Lanes are this far either side of a street's centre line. */
  laneOffsetM: 2.6,
  /** Nose to tail, at rest. A vehicle never comes closer than this. */
  stopGapM: 1.6,
  /** From this far back it is already braking for whatever is ahead. */
  slowGapM: 11,
  /** Metres a second squared. Unhurried, like everything else here. */
  accelMps2: 2.4,
  brakeMps2: 5.5,
  /** Crawling rather than stopped, so a queue does not look like a car park. */
  creepMps: 0.6,
  /** A vehicle stopped for a walker waits at least this long before moving. */
  walkerHoldSeconds: 0.8,
  /**
   * The forward corridor every vehicle keeps clear of characters
   * (`packages/sim/src/transit/yield.ts`, DECISIONS 92611891): its own
   * width plus `marginM` a side, from the nose out to `minAheadM` plus
   * `aheadSeconds` of its speed. A character inside it, as a circle of
   * `characterRadiusM`, stops the vehicle short; one stood there past
   * `hornAfterSeconds` gets the horn, once, and the driver's gesture.
   */
  yieldCorridor: {
    marginM: 0.6,
    characterRadiusM: 0.4,
    minAheadM: 5,
    aheadSeconds: 1.8,
    hornAfterSeconds: 1.5,
    /** Metres past the stop gap a character may stand and still get the horn. */
    hornWithinM: 1.5,
    /** The gesture: seconds of headlamp flashing with the horn, flashes a second, and how bright. */
    flashSeconds: 1.2,
    flashRate: 5,
    flashLevel: 1.6,
  },
  /**
   * The nudge (the founder, 16 December, from his reference clips): now and
   * then an impatient driver, held up by somebody crossing, rolls on at a
   * walking crawl until the bumper is a hand's width from them. They hop
   * back and give the car a piece of their mind (`world/life/nudge.ts`).
   * Comic, never violent: it creeps, it never touches, and only after it
   * has waited. `share` of the fleet drives like this.
   */
  nudge: {
    share: 0.15,
    /** Held up this long before the impatient ones creep on, seconds. */
    afterSeconds: 0.9,
    /** How close the bumper comes to the person, metres. */
    gapM: 0.2,
    creepMps: 0.3,
  },
  /**
   * Each street is a ring: a vehicle leaving one end comes back on at the
   * other, which is how a fleet this size reads as a city rather than as a
   * fleet. This is the gap it must find before it reappears.
   */
  reentryGapM: 14,
  /**
   * How far a street's lanes run on past the district's edge before they
   * wrap (approved 15 December). With the ring's ends at the edge a car was
   * seen to vanish at one end and appear at the other from the pavement;
   * this is further than `VEHICLE_LOOK.farM` (160 m), past which no moving
   * vehicle is drawn, so the wrap happens where nobody can see it. The cap
   * above counts the street, not the run-out: the fleet is scaled up so the
   * district keeps the same number in view (`targetVehicleCount`).
   */
  runOutM: 170,
  /**
   * A crossing, in three numbers.
   *
   * `junctionLookAheadM` is how far before a crossing a vehicle starts
   * watching it; `junctionGuardM` how close somebody on the greater street
   * has to be for the crossing to count as taken; `junctionClearM` how far
   * past it they must be before it is free again.
   */
  junctionLookAheadM: 16,
  junctionGuardM: 13,
  junctionClearM: 7,
  /** A plain zebra: how far short of the stripes a vehicle waits, and half their width along the road. */
  zebra: { lineBackM: 1, halfM: 2 },
  /** Speed limit on a district street, whatever the vehicle could do. */
  streetSpeedKph: 26,
  /** Streets shorter than this carry no traffic: a yard is not a road. */
  minStreetLengthM: 24,
} as const;

/** How busy the road is at a sim hour, 0 to 1. Wraps, and never negative. */
export function trafficDensityAt(hour: number): number {
  const wrapped = ((Math.floor(hour) % 24) + 24) % 24;
  return TRAFFIC_BY_HOUR[wrapped] ?? 0;
}

/**
 * Traffic lights: every crossroads of the street grid runs them.
 *
 * Where the junctions and stop lines are, and how traffic behaves at them.
 * The timing (green, amber, all-red, the walk) is Lane 21's `SIGNAL_TIMING`
 * in `road/signals.ts`, so the heads on the poles and the cars agree.
 * Seconds of sim time; metres.
 */
export const TRAFFIC_SIGNALS = {
  /** How far apart two crossings may be and still be one junction. */
  junctionMergeM: 14,
  /** How far before the first lane it crosses a vehicle stops on red. */
  stopLineBackM: 3.2,
  /** Slower than this on amber, a vehicle stops at the line, however close. */
  amberGoMps: 3,
  /**
   * A vehicle ahead slower than this, too close to leave room past the
   * junction, is a queue: wait at the line rather than block the box.
   */
  queueMps: 2.5,
} as const;
