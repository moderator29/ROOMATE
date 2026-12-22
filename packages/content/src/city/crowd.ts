/**
 * The city's crowd, as tuning.
 *
 * None of this is engine. It is the shape of a day on a street — how many
 * people are out at seven in the morning against how many at midnight, what
 * a role's hours look like, how far away a person stops being simulated
 * properly, and what the weather does to all three. `packages/sim` reads
 * these numbers and never holds any of its own (`CLAUDE.md` section 8).
 *
 * Every hour here is a sim hour and every distance a metre.
 */

import type { VenueKind } from './venues.js';
import type { VehicleKindId } from '../transit/vehicles.js';
import { CHARACTER_SIZE, PERSON_HEIGHT_M } from '../size.js';
import { MALL_CASTING } from '../mall/people.js';

/**
 * Where a person can be, in a routine. `home` and `work` are indoors.
 *
 * `cafe`, `transport`, `browse` and `photo` (Lane 2 for Lane 17, 14
 * December) are the street's other reasons to stop: a seat on a terrace, a
 * stop the bus comes to, a shop window and a view worth a photograph.
 * `packages/world`'s `crowdGround.ts` finds them in a district; each has its
 * own capacity in `CROWD.posts.capacity`.
 */
export type StopKind =
  'home' | 'work' | 'market' | 'green' | 'errand' | 'cafe' | 'transport' | 'browse' | 'photo';

/**
 * What a venue's own door is, as a place in a citizen's day.
 *
 * The crowd forms a queue at a `market` station and nowhere else, and until
 * now the only `market` stations in the district were the stalls at the
 * hall's own counters — so the grocer, the corner shop and the two street
 * stalls were served by a keeper nobody ever walked up to, and the hall's
 * door was not a station at all. A shop you can buy at is a shop somebody
 * else is buying at: these are the doors with a counter behind them, and a
 * queue falls out of code that was already written and tested.
 *
 * The showroom is an `errand`: nobody queues to look at a sofa.
 *
 * Tuning, not engine (`CLAUDE.md` §8). `packages/world` reads it to decide
 * what a door is and owns none of it.
 */
export const VENUE_STOP_KIND: Readonly<Record<VenueKind, StopKind>> = {
  market: 'market',
  stall: 'market',
  grocer: 'market',
  shop: 'market',
  showroom: 'errand',
  dealer: 'errand',
};

/**
 * The stop kind for a venue kind named as plain data, or null when the
 * district carries a venue kind this table has never heard of.
 */
export function stopKindForVenue(kind: string): StopKind | null {
  for (const [venueKind, stop] of Object.entries(VENUE_STOP_KIND)) {
    if (venueKind === kind) return stop;
  }
  return null;
}

/** One stop in a role's day: where they are, from this hour until the next. */
export interface RoutineStop {
  /** Sim hour the stop begins, 0 to 24. Stops are in order and may wrap. */
  readonly fromHour: number;
  readonly at: StopKind;
}

/**
 * The garments people wear for work, as colours and nothing else.
 *
 * A street where everybody is dressed the same whatever they are doing is
 * a street you cannot read. A trader behind a counter, somebody on the
 * early shift walking to a site and somebody doing the rounds at four in
 * the morning are all dressed for the job in life, and the founder's
 * acceptance test asks whether the world looks finished — a crowd in which
 * the person serving you is wearing the same coat as the person buying is
 * not.
 *
 * The ids are occupations and the colours are the colours work clothes
 * come in. Deliberately as neutral as `CROWD_LOOKS.skins` and
 * `CROWD_LOOKS.hairs`, and for the same reason: a garment list is an easy
 * place to put one country's idea of a uniform. No national dress, no
 * insignia, no badge, nothing with a logo on it — `CLAUDE.md` §5 and §12.
 */
export type WorkwearId = 'hi-vis' | 'trade-apron' | 'service-coat' | 'porter-tabard' | 'night-vest';

export const WORKWEAR: Readonly<Record<WorkwearId, string>> = {
  'hi-vis': '#d8c23f',
  'trade-apron': '#b9ae9c',
  'service-coat': '#4f6f86',
  'porter-tabard': '#8c9a7b',
  'night-vest': '#e07a33',
};

/** The garment a keeper wears behind their own counter. */
export const KEEPER_WORKWEAR: WorkwearId = 'trade-apron';

/**
 * When a role is at work, and what it wears while it is.
 *
 * `at` is the stop in that role's own day that is the job: a trader's work
 * is a `market` stop, a shift worker's is a `work` stop. Everything else in
 * their day is their own time, and they wear their own coat for it.
 */
export interface RoleWorkwear {
  readonly at: StopKind;
  readonly wear: WorkwearId;
}

/**
 * A role is a shape of day, not a person. The seed gives a citizen a role,
 * and the role gives them somewhere to be at every hour, which is what makes
 * the street know it is morning.
 */
export interface CitizenRole {
  readonly id: string;
  /** How common this role is in the crowd. */
  readonly weight: number;
  /** Metres a second on the flat, before personality and weather. */
  readonly pace: number;
  readonly stops: readonly RoutineStop[];
  /** What they wear for the job, or null for a role that wears its own. */
  readonly workwear: RoleWorkwear | null;
}

/*
 * **Where the benches went.**
 *
 * Seventy-two bench stations stood on the Row and the simulation put one
 * person on one of them: every `green` stop in the eight roles below fell
 * after four in the afternoon or in the small hours, so at eleven in the
 * morning — which is the hour the proof pack photographs — nobody in the
 * district had any reason to sit down. Reference lesson 4 is that a place
 * where everybody does the same thing reads as a screensaver, and a street
 * of walkers and queuers is exactly that however many walkers it has.
 *
 * Four roles now take a `green` stop in daylight as well, at four
 * different hours, so there is somebody on a bench from half past ten
 * until the lamps come on. Nothing else moved: these are breaks inserted
 * into gaps the timetables already had, not a new routine.
 */
export const CITIZEN_ROLES: readonly CitizenRole[] = [
  {
    id: 'early-shift',
    workwear: { at: 'work', wear: 'hi-vis' },
    weight: 18,
    pace: 1.35,
    stops: [
      { fromHour: 5, at: 'work' },
      { fromHour: 13.5, at: 'market' },
      { fromHour: 14.5, at: 'home' },
      { fromHour: 17, at: 'green' },
      { fromHour: 18, at: 'errand' },
      { fromHour: 19, at: 'home' },
      { fromHour: 21, at: 'green' },
      { fromHour: 22, at: 'home' },
    ],
  },
  {
    id: 'stall-trade',
    workwear: { at: 'market', wear: 'trade-apron' },
    weight: 22,
    pace: 1.15,
    stops: [
      { fromHour: 6.5, at: 'market' },
      { fromHour: 10, at: 'errand' },
      { fromHour: 10.75, at: 'market' },
      { fromHour: 13, at: 'home' },
      { fromHour: 14.5, at: 'market' },
      /*
       * Off the stall for half an hour in the late afternoon. Not in the
       * morning, where this break was first put: `crowd.test.ts` in
       * `packages/sim` reads the apron at eleven, and a trader who has
       * stepped away from the counter is a trader with no apron on, so the
       * morning break emptied the one window that test can see. The
       * morning bench is `desk-hours` instead, which wears nothing.
       */
      { fromHour: 16.5, at: 'green' },
      { fromHour: 18.5, at: 'errand' },
      { fromHour: 19.5, at: 'home' },
    ],
  },
  {
    id: 'desk-hours',
    /* The one job on this street with no garment: a desk wears its own coat. */
    workwear: null,
    weight: 26,
    pace: 1.3,
    stops: [
      { fromHour: 8, at: 'work' },
      /* Out of the office for air, which is when a bench gets used. */
      { fromHour: 10.5, at: 'green' },
      { fromHour: 12.5, at: 'errand' },
      { fromHour: 13, at: 'green' },
      { fromHour: 14, at: 'work' },
      { fromHour: 17.5, at: 'market' },
      { fromHour: 18.5, at: 'errand' },
      { fromHour: 19.5, at: 'home' },
      { fromHour: 21, at: 'green' },
      { fromHour: 22, at: 'home' },
    ],
  },
  {
    id: 'odd-jobs',
    workwear: { at: 'work', wear: 'porter-tabard' },
    weight: 16,
    pace: 1.2,
    stops: [
      { fromHour: 9, at: 'errand' },
      { fromHour: 10, at: 'work' },
      { fromHour: 13, at: 'market' },
      { fromHour: 14, at: 'work' },
      { fromHour: 16, at: 'green' },
      { fromHour: 17, at: 'errand' },
      { fromHour: 18, at: 'market' },
      { fromHour: 20, at: 'home' },
      { fromHour: 22, at: 'errand' },
      { fromHour: 23, at: 'home' },
    ],
  },
  {
    id: 'late-trade',
    workwear: { at: 'market', wear: 'trade-apron' },
    weight: 12,
    pace: 1.1,
    stops: [
      { fromHour: 11, at: 'errand' },
      { fromHour: 12, at: 'home' },
      { fromHour: 14.5, at: 'green' },
      { fromHour: 17, at: 'market' },
      { fromHour: 19, at: 'errand' },
      { fromHour: 21, at: 'green' },
      { fromHour: 23, at: 'market' },
      /* Home at half past midnight: somebody is always coming home late. */
      { fromHour: 0.5, at: 'home' },
    ],
  },
  {
    id: 'long-shift',
    workwear: { at: 'work', wear: 'service-coat' },
    weight: 6,
    pace: 1.4,
    stops: [
      { fromHour: 7.5, at: 'work' },
      { fromHour: 12.5, at: 'market' },
      { fromHour: 13.5, at: 'work' },
      { fromHour: 19.5, at: 'green' },
      { fromHour: 20.5, at: 'market' },
      { fromHour: 21.5, at: 'errand' },
      { fromHour: 22.5, at: 'home' },
    ],
  },
  /*
   * The rush (the founder, 16 December: "city vibes, busy people around…
   * the flow"). Somebody who rides to work: out of the door, a wait at the
   * stop, the ride, and the same again at six. These are the people who
   * make eight in the morning and six at night look like eight and six,
   * and the only role that ever waits at a `transport` stop.
   */
  {
    id: 'commuter',
    workwear: null,
    weight: 24,
    pace: 1.45,
    stops: [
      { fromHour: 7.9, at: 'transport' },
      { fromHour: 8.5, at: 'work' },
      { fromHour: 12.4, at: 'cafe' },
      { fromHour: 13.1, at: 'work' },
      { fromHour: 17.8, at: 'transport' },
      { fromHour: 18.3, at: 'browse' },
      { fromHour: 18.6, at: 'errand' },
      { fromHour: 19.3, at: 'home' },
    ],
  },
  /*
   * Out for the evening: a coffee, a look in the windows, a photograph of
   * the fountain, a chat on the square, home before midnight. Low weight;
   * it is what keeps the Row from emptying the moment the shops shut.
   */
  {
    id: 'evening-out',
    workwear: null,
    weight: 12,
    pace: 1.05,
    stops: [
      { fromHour: 10, at: 'home' },
      { fromHour: 15.5, at: 'browse' },
      { fromHour: 16.5, at: 'cafe' },
      { fromHour: 18, at: 'photo' },
      { fromHour: 19, at: 'green' },
      { fromHour: 20.5, at: 'cafe' },
      { fromHour: 22, at: 'browse' },
      { fromHour: 23.2, at: 'home' },
    ],
  },
  /*
   * The two night roles.
   *
   * Measured, not guessed: with the six day roles above, every citizen in
   * the district is at a `home` stop from half past midnight until half past
   * six, so the street was empty by construction through exactly the hours
   * the night references are about. A lamp over nobody is a car park.
   *
   * These two are the people a city actually has out at four in the morning
   * — somebody doing the rounds of a block, and somebody who starts work
   * before the rest of us wake — and they are low weight on purpose: a
   * night street is one or two figures and long gaps, never a crowd.
   */
  {
    id: 'night-round',
    workwear: { at: 'work', wear: 'night-vest' },
    weight: 7,
    pace: 1.25,
    stops: [
      /* On at half nine, and the small hours are the quiet part of the job. */
      { fromHour: 21.5, at: 'work' },
      { fromHour: 1, at: 'green' },
      { fromHour: 1.5, at: 'work' },
      /* Shutters and bins before the street wakes up. */
      { fromHour: 4.5, at: 'errand' },
      { fromHour: 5.5, at: 'market' },
      { fromHour: 6.5, at: 'home' },
    ],
  },
  {
    id: 'small-hours',
    workwear: { at: 'market', wear: 'trade-apron' },
    weight: 7,
    pace: 1.2,
    stops: [
      /* At the hall while everyone else is asleep: the day's first trade. */
      { fromHour: 2, at: 'market' },
      { fromHour: 6, at: 'errand' },
      { fromHour: 7, at: 'market' },
      { fromHour: 11, at: 'home' },
      { fromHour: 16, at: 'green' },
      { fromHour: 17.5, at: 'home' },
    ],
  },
] as const;

/**
 * How full the pavements get, hour by hour: the share of the district's
 * people who may be out of doors at once. It is a cap and a shape, not a
 * spawner — the roles decide who wants to be out, and this decides how many
 * of them the street can hold before the rest stay in.
 */
export const CROWD_DENSITY_BY_HOUR: readonly number[] = [
  /*
   * One in to half past six was 0.09 down to 0.03: a share tuned when every
   * role in the table was asleep through those hours, so it suppressed
   * ninety-seven times in a hundred the only people who had any business
   * being out. With `night-round` and `small-hours` in the table the share
   * is lifted just enough that the handful who work nights are drawn — at
   * 0.06 and about thirty night-role citizens that is one figure on a
   * district 236 by 150 metres, which is what three in the morning is.
   */
  0.11, 0.08, 0.06, 0.06, 0.09, 0.22, 0.4, 0.68, 0.84, 0.78, 0.76, 0.82, 0.9, 0.9, 0.84, 0.78, 0.8,
  0.86, 0.84, 0.78, 0.7, 0.56, 0.36, 0.18,
];

export const CROWD = {
  /**
   * People the district knows about. Most of them are indoors most of the day.
   *
   * Measured, not guessed. At 140 the Row put **one** person inside fifteen
   * metres of the doorstep at the default hour, over a district 236 by 150
   * metres: the camera frames about twenty metres of pavement, so every
   * screenshot this project has taken of the street has honestly contained
   * nobody.
   *
   * Doubled from 300 on 8 December, on a measurement rather than a feeling.
   * Stepped headless at the busiest stall at one in the afternoon, 600
   * ticks a run, with `nearBudget` at 24: 300 draws **127** figures for
   * 0.42 ms a tick, 450 draws 183 for 0.57, and **600 draws 234 for
   * 0.78 ms**. So the whole city costs about a third of a millisecond more
   * than half a city — a fortieth of a thirtieth of a second — for about
   * a hundred and twelve thousand triangles and **no draw call at all**,
   * because the crowd is a handful of instanced meshes however many of
   * them are out.
   *
   * (The first pass at this measurement built its clock by hand and left
   * `minuteOfDay` undefined, which pinned every citizen to one span and
   * reported 48 and 96. Corrected here against the real clock: the
   * conclusion held, the figures did not.)
   */
  /*
   * Cut to 210 from 600 on 14 December, on the founder's word: "don't make
   * it crowded in street no much characters and stuffs... make it organized
   * neat street". A handful of passers-by per view, spaced out, somebody at
   * a table, a keeper at a door; the hour curve keeps its shape, and busy
   * moments stay local and short. Measured per street view in
   * `packages/world/src/district/crowdSpacing.test.ts`: on average one to
   * two people within twelve metres of a door, at most fourteen at the
   * busiest stall at six in the evening.
   *
   * Raised to 450 on 16 December, on the founder's newer word after Film 2
   * v1: "city vibes busy people around… streets road… not everywhere
   * though like home". Measured in the same test: people in a street view
   * on average 1.2/2.6/3.2 at eight, one and six (from 0.9/1.4/1.7), still
   * nobody in a standing knot and every pair its own gap. The commuter and
   * evening-out roles above are what put the extra people on the pavement
   * at the rush rather than all day. The furthest are the welded far
   * figure (`CITY_CROWD_LITE`), so the triangles stay about where they were.
   */
  population: 450,
  /**
   * The three tiers, by metres from the player. Near is a handful of people
   * with a mind; middle is everyone you can make out, walking their routine;
   * past `middleMetres` a person is a number in a flow count and nothing else.
   * `hysteresisMetres` is how far past a line a person keeps their old tier,
   * so standing on a boundary does not promote and demote them every frame.
   */
  tiers: {
    nearMetres: 34,
    middleMetres: 88,
    hysteresisMetres: 9,
    /**
     * Most people with a full mind at once.
     *
     * Ten, and saturated: twenty-five people stand within twenty metres at
     * the evening peak and queueing, sitting and talking are all near-tier
     * decisions, so fifteen of them were walking past a queue they could
     * not join. Measured at the busiest stall, 600 ticks a run: the whole
     * crowd step costs 0.73 ms a tick with twenty-four minds and 0.20 ms
     * with none, so **a mind is 21 to 22 microseconds a tick** — which
     * puts the twenty-four at about half a millisecond, under two per cent
     * of a thirtieth of a second.
     */
    nearBudget: 24,
  },
  /** Going round a block back to a walk: this close to a corner, on to the next, metres (`pavement.ts`). */
  wayBack: { cornerMetres: 0.05 },
  /** The room a body needs between its middle and a building's wall, metres. */
  wallRoomM: 0.25,
  /** Seconds a demoted person takes to rejoin their routine's own line. */
  rejoinSeconds: 1.6,
  /** Paces, metres a second, multiplied by the role and the weather. */
  pace: { stroll: 0.82, hurry: 1.42 },
  /** Standing at a stall, waiting your turn. */
  queue: {
    maxLength: 3,
    spacingMetres: 1.3,
    serveMinutes: 7,
    /** How near a stall a near-tier person has to be to join the back. */
    joinMetres: 9,
  },
  /**
   * Room between people, the last word on where anybody is drawn.
   *
   * The founder's street, 9 December, was a solid queue along the kerb with
   * bodies inside bodies. Nobody stands closer than `minGapMetres` to
   * anybody else, centre to centre; people standing within `knotMetres` of
   * each other turn in to talk; and anybody standing on their own looks
   * somewhere of their own within `idleTurnRadians` of their routine's way.
   */
  spacing: {
    /** Between two people standing still, centre to centre. */
    minGapMetres: 1.5,
    /**
     * Between a walker and anybody else, and between anybody and a person
     * at a fixed post (a keeper, somebody seated). Two shoulders and a
     * little air: people pass closer than they stand, and a pavement is
     * two and a half metres wide.
     */
    passingGapMetres: 0.8,
    /**
     * Most rounds of pushing apart a tick. Each round stops early once
     * nobody is too close, so a quiet street pays for one.
     */
    passes: 6,
    /**
     * Most rounds of the preferred spacing (`spaceOut`). Fewer than `passes`:
     * it is a target eased towards at walking pace, so a gap it leaves for
     * next tick costs nothing anybody can see, and `passes` of the kept
     * spacing after it is what guarantees the gap.
     */
    preferencePasses: 3,
    /** Most rounds of the final separation, after the stalls have had their say. */
    settlePasses: 8,
    /**
     * A gap this close to whole is whole. Without it a pair pushed exactly to
     * its gap came out a rounding error short and was pushed again, so every
     * tick ran all the passes: 8 of 8 measured, 2 with it (22 December).
     */
    settledMetres: 0.002,
    knotMetres: 2.6,
    idleTurnRadians: 1.4,
    /** How fast a gap opens: no faster than a slow walk. */
    easeMetresPerSecond: 0.9,
    /**
     * Below this speed, in metres a second, somebody counts as standing
     * still and may be turned to face whoever they are standing with. A
     * walker is never turned, because a turn that fights the walk reads as
     * a stumble.
     */
    stillSpeedMps: 0.05,
    /**
     * How far off the line between two people they are pushed apart, in
     * radians at the widest. A row pushed straight apart stays a row and a
     * queue only lengthens; turned, it spreads into a loose group.
     */
    partSkewRadians: 1.2,
    /**
     * How close, centre to centre, a passer-by comes to a roommate playing
     * a scene in the street: a shoulder's width and a step, so the extras
     * pass behind and around the cast and never through them.
     */
    castClearMetres: 1.1,
    /** And to a player, who walks at them: two bodies side by side, never one inside the other. */
    playerClearMetres: 0.75,
  },
  /**
   * Where people stand once they get somewhere, and how many of them
   * (`packages/sim/src/ai/crowd/posts.ts`).
   *
   * Posts run along the pavement either side of a station's door,
   * `spacingMetres` apart: wider than `spacing.knotMetres`, so a row of
   * window-shoppers reads as strangers who each stopped for their own
   * reason rather than a knot turning in to talk, and wider than the three
   * metres a clump is measured over. `capacity` is how many stand outside
   * a station of each kind; anybody past it has gone inside. Homes and
   * workplaces are indoor stops and nobody stands outside them.
   *
   * Measured on Market Row at eight in the morning before posts: nineteen
   * people on the coffee stall, sixteen on one shop step. Lane 3 measured
   * the same jam at 13:00 (ten within three metres of the coffee stall,
   * sixteen in one 8 m square, 85 of 283 with four others within three
   * metres) and built a cap of its own (`stationCap`, 14 December); this
   * is the one system now, and keeps that cap's reach limit. How close
   * another line's post may be is the street row of the one placement
   * table (`PEOPLE_PLACEMENT.outdoor` in `packages/content/src/life/placement.ts`).
   */
  posts: {
    spacingMetres: 2.8,
    /** How many slots past the cap a newcomer looks along for a free one, as a multiple of it. */
    searchFactor: 2,
    /** The furthest along the frontage from its station anybody's post is, either way (Lane 3's reach). */
    reachMetres: 16,
    /**
     * Somebody paused on their way (a kerb, a window) lines up back along
     * the way they came, this far behind whoever paused there first: a
     * little more than `spacing.minGapMetres`, so the spacing pass leaves
     * the line alone. At most `waitLine` deep; anybody after that stands
     * where they are.
     */
    waitSpacingMetres: 1.6,
    waitLine: 3,
    capacity: {
      home: 0,
      work: 0,
      market: 2,
      green: 2,
      errand: 1,
      /* One to a terrace stool. */
      cafe: 1,
      /* A stop holds a handful; the shelter is the reason to wait. */
      transport: 3,
      /* A window each side of a door: one looking in at each. */
      browse: 1,
      photo: 1,
    } satisfies Record<StopKind, number>,
  },
  /** Two people who know each other, stopping on the pavement. */
  talk: {
    metres: 2.6,
    /** No nearer than this to people already talking: about two couples' worth of pavement. */
    roomMetres: 5,
    /* Fifteen seconds of a real chat at 1.5 s a sim minute: long enough to see the turns. */
    minutes: 10,
    /** Warmth a chat is worth, so the same two stop again another day. */
    warmth: 3,
  },
  /** Sitting down on a bench, when the legs have had enough. */
  rest: { minutes: 11, metres: 7 },
  /** Sim minutes between a near-tier person's decisions. */
  decideEveryMinutes: 9,
  /** How far apart two people on the same pavement keep, in metres. */
  personalSpace: 0.55,
  /** The near tier: the people drawn as full models, close to the player. */
  near: {
    /**
     * How each near figure's idle life is seeded from its place in the
     * list: a stride and an offset, so two neighbours never breathe and
     * blink on the same frame. A prime stride, so the pattern does not
     * repeat down a row of them.
     */
    seedStride: 7919,
    seedOffset: 17,
    /**
     * How quickly somebody settles onto a seat or gets up off it, as a
     * damping rate per second. Roughly a third of a second to sit.
     */
    sitDampPerSecond: 6,
  },
} as const;

/**
 * `sleet` is rain and snow falling together (the founder, 16 December). It
 * is never rolled on its own (`weight` 0): in winter a rain day falls as
 * sleet (`SLEET.season`, `weatherOnDay` in the sim).
 */
export type WeatherId = 'bright' | 'overcast' | 'rain' | 'sleet';

/**
 * Weather is palette and density, never particles.
 *
 * `sky` and `sun` scale the hour's own light rather than replacing it, so a
 * wet midday is still midday and the street never leaves the flat's palette.
 * `density` and `pace` are the half a player actually feels: fewer people
 * out in the rain, and the ones who are out are getting on with it.
 */
export interface WeatherDef {
  readonly id: WeatherId;
  /** The sky in a word, on the HUD clock's label: right by day and by night. */
  readonly name: string;
  readonly weight: number;
  readonly sunScale: number;
  readonly hemisphereScale: number;
  /** Pulled towards this, by `tint`, on the sky and the fog. */
  readonly tint: string;
  readonly tintStrength: number;
  /** How much of the hour's crowd comes out. */
  readonly density: number;
  readonly pace: number;
  /** Lamps come on this many hours earlier than on a bright day. */
  readonly lampHoursEarly: number;
  /** How far the fog starts and ends, as a share of the bright-day distance. */
  readonly fogScale: number;
  /** Wind at street level, metres a second: trees, hedges and awnings read it. */
  readonly windMps: number;
}

export const WEATHERS: readonly WeatherDef[] = [
  {
    id: 'bright',
    name: 'Clear',
    weight: 52,
    sunScale: 1,
    hemisphereScale: 1,
    tint: '#eef1e4',
    tintStrength: 0,
    density: 1,
    pace: 1,
    lampHoursEarly: 0,
    fogScale: 1,
    windMps: 2.5,
  },
  {
    id: 'overcast',
    name: 'Overcast',
    weight: 32,
    sunScale: 0.58,
    hemisphereScale: 1.12,
    tint: '#c3c8c4',
    tintStrength: 0.45,
    density: 0.82,
    pace: 1.05,
    lampHoursEarly: 0.8,
    fogScale: 0.78,
    windMps: 4.5,
  },
  {
    id: 'rain',
    name: 'Rain',
    weight: 16,
    sunScale: 0.4,
    hemisphereScale: 1.05,
    tint: '#8f9ba3',
    tintStrength: 0.62,
    density: 0.44,
    pace: 1.28,
    lampHoursEarly: 2.2,
    fogScale: 0.56,
    windMps: 7.5,
  },
  {
    id: 'sleet',
    name: 'Sleet',
    weight: 0,
    sunScale: 0.36,
    hemisphereScale: 1.08,
    tint: '#9aa6b4',
    tintStrength: 0.58,
    density: 0.5,
    pace: 1.22,
    lampHoursEarly: 2.4,
    fogScale: 0.6,
    windMps: 6.5,
  },
] as const;

/** Skies that put water on the ground and umbrellas up. */
export const WET_WEATHERS: readonly WeatherId[] = ['rain', 'sleet'];

export function isWetWeather(id: WeatherId): boolean {
  return WET_WEATHERS.includes(id);
}

/**
 * The sky on the day a player first walks out of doors.
 *
 * The weather is a seeded roll per day, which is right, and the Row's first
 * day rolls rain — so the street a new player sees is drawn at four tenths
 * of the sun with a grey wash over the sky and the fog, and fewer than half
 * the crowd come out. Every street screenshot in `docs/screens/` was taken
 * in that rain, which is most of what "dull" means in the founder's note of
 * 8 December. A first impression is not the place for the worst roll in the
 * bag: day one is bright, and the dice take over on day two.
 */
export const FIRST_DAY_WEATHER: WeatherId = 'bright';

/**
 * Where the wind comes from, as a compass bearing in degrees (0 north, 90
 * east), and how far it swings either side through the day. One prevailing
 * wind for the whole city, so every tree on a street leans the same way.
 */
export const WIND = { prevailingBearingDeg: 240, swingDeg: 25 } as const;

/** The wind for a weather at an hour: speed in m/s, bearing in degrees. */
export function windAt(
  id: WeatherId,
  hour: number,
): { readonly speedMps: number; readonly bearingDeg: number } {
  const swing = Math.sin((hour / 24) * Math.PI * 2) * WIND.swingDeg;
  return { speedMps: getWeather(id).windMps, bearingDeg: WIND.prevailingBearingDeg + swing };
}

export function getWeather(id: WeatherId): WeatherDef {
  const found = WEATHERS.find((w) => w.id === id);
  if (!found) throw new Error(`Unknown weather: ${id}`);
  return found;
}

/** When the lamps come on, a little before the sun has set, and go off again, on a bright day. */
export const LAMPS = {
  onHour: 18.4,
  offHour: 6.2,
  /** The lamp head itself, and the warmer pool it throws on the pavement. */
  warm: '#ffcf84',
  pool: '#ffae44',
  /** How wide the pool lies, metres. */
  radiusMetres: 4.6,
  /**
   * How much brighter the ground is in the middle of a pool, as a share of
   * what it already shows. The road and footways are lit from every lamp by
   * their own material (`world/DistrictView.tsx`); this is for the ground
   * that is not, and it multiplies: wet asphalt stays near black, snow and
   * pale stone come up warm. Until 22 December it was a flat orange added
   * over everything, and the road between the lamps went brown.
   */
  poolLift: 0.8,
} as const;

/**
 * The grain on the district's surfaces.
 *
 * `docs/GRAPHICS.md` §5. One tiling greyscale map is multiplied into every
 * opaque material in the street, which costs no draw call and no download
 * (`apps/client/src/world/detailMap.ts` generates it from a seeded
 * lattice). These are the numbers that decide how coarse it is and how
 * much of the palette it is allowed to move.
 */
export const SURFACE_DETAIL = {
  /** The map's own size, in pixels square. */
  size: 512,
  /**
   * How many times it repeats per metre of surface.
   *
   * A tile a little over a metre: fine enough to be tooth on a wall at
   * twenty metres, coarse enough not to shimmer into noise on a pavement
   * seen at a glancing angle. Measured at 844x390 against the shots in
   * `docs/screens/street`, where half that was invisible from the road.
   */
  tilesPerMetre: 0.85,
  /**
   * How far the map may darken a colour, 0 to 1.
   *
   * Low on purpose. §0 of the same document says the palette the founder
   * approved stays the palette: the darkest pixel of the grain is a sixth
   * under the hex and the lightest is the hex itself, so a surface gains a
   * tooth and not a tint. A tenth was honest and invisible from the road.
   */
  strength: 0.16,
  /** Anisotropic filtering, for ground seen at a glancing angle. */
  anisotropy: 4,
} as const;

/**
 * The land the district stands on, past its own kerbs.
 *
 * One plane three times the district's size, and until now it was the
 * palette's pale floor colour flat — within a few percent of the colour
 * the sky is painted behind it, so from any wide framing the Row sat on a
 * slab that dissolved into the backdrop and the world had no horizon line
 * at all (`docs/screens/audit/district-before/district-day-844x390.jpg`).
 *
 * The fix is not a new colour: it is the same ground colour taken down a
 * notch, so the land reads as land under the light and the fog still
 * carries it into the sky at distance. `docs/GRAPHICS.md` §0 — the
 * palette the founder approved stays the palette.
 */
/**
 * How far you can see down a street on a bright day, in metres.
 *
 * It lived as a constant inside `OutdoorLight.tsx`, which `CLAUDE.md` §8
 * does not allow: a tuning number in system code. It is here now, and
 * opened out while it moved. At 130 and 440 the haze began a little over
 * half way down a 236-metre district, so the far end of the Row — the
 * rooflines that tell a player the city carries on past the block they
 * are standing on — washed into the sky at 844x390. Distance still reads
 * as distance; it is a depth cue now rather than a wall of sky.
 *
 * The weather scales both: `fogScale` on a `WeatherDef` draws them in for
 * overcast and further in for rain.
 */
export const DISTRICT_FOG = { near: 180, far: 560 } as const;

export const DISTRICT_SURROUND = {
  /** What the ground colour is multiplied by. Measured by eye at 844x390. */
  shade: 0.88,
  /**
   * How far the grain is allowed to repeat across it.
   *
   * Capped hard, because the plane is some seven hundred metres across and
   * the honest repeat at `tilesPerMetre` would be six hundred tiles. Two
   * things go wrong at that count: it shimmers at a glancing angle, and
   * from a wide framing the lattice the grain is built on reads as a
   * regular weave across the whole plane — the texture repetition
   * `docs/GRAPHICS.md` §9 forbids by name, which the first pass of this
   * change photographed. At this count a tile is twenty metres or so, so
   * what the ground gains is a soft unevenness and never a pattern.
   */
  maxTiles: 36,
} as const;

/**
 * When the windows of a block go out, and how slowly.
 *
 * The lamps fade up at dusk and down at dawn together, and every lit window
 * used to do the same — which meant four in the morning was lit exactly like
 * nine at night. A pane now comes on within an hour or so of the lamps and
 * goes dark at its own hour somewhere in this range, worked out from the
 * pane's own name, so the block empties over the small hours and a few
 * windows are still burning at four. `paneGlow` in `packages/world` is the
 * rule; these are its numbers.
 */
export const NIGHT_WINDOWS = {
  /** The earliest a window goes dark, as a sim hour. */
  sleepFrom: 21.8,
  /** The latest. Past midnight, so the range wraps. */
  sleepTo: 28.5,
  /** How long a pane takes to come on or go out, in sim hours. */
  fadeHours: 0.35,
} as const;

/**
 * The fill light out of doors, which is not the sun.
 *
 * A street at midnight lit only by `TIME_OF_DAY`'s moon-blue key reads as a
 * power cut: every facade goes to near-black and the district's colours
 * disappear, which is not what reference `06-night-market-neon.png` does.
 * There the sky is dark, the pools are bright and the buildings are still
 * *coloured*. So the ambient comes up as the sun goes down — it is the city
 * glowing at itself, and it is one number rather than a post-process.
 */
export const OUTDOOR_FILL = { byDay: 0.18, byNight: 0.46 } as const;

/**
 * The patch of shade a figure drops on the pavement.
 *
 * The street is drawn without a shadow map — one directional light over two
 * hundred metres of district would give every raccoon in it a shadow four
 * pixels wide — so nothing outdoors is joined to the ground it stands on.
 * The founder's own words for what that looks like are in `docs/TODO.md`:
 * at street distance the raccoon reads as a flat sticker against the
 * pavement. It is not the model. It is that nothing under him is darker.
 *
 * So each figure carries one: a soft disc, black at the middle and clear at
 * the rim, lying a centimetre off the ground. No texture, no light, no
 * second pass — the fade is vertex alpha on a sixteen-sided fan, and the
 * whole crowd's worth of them is one instanced draw call.
 *
 * Metres and opacity.
 */
export const GROUND_SHADOW = {
  /**
   * The colour: a trace of the flat's shadow green, and darker than any floor
   * there is. Laid over a dark carpet, the shadow green itself was a light patch.
   */
  colour: '#0b0e09',
  /** A standing raccoon's own, before their build scales it. */
  radiusMetres: 0.9,
  /**
   * How far the patch lies from the feet, and in which direction.
   *
   * Centred, it was invisible: from a camera at three quarters the figure
   * standing on it covers nearly all of it, which is the same mistake the
   * flat's contact decals made for months. A shadow is seen because it is
   * *beside* what casts it. North-west, to agree with the flat and with
   * `LIGHTING.sun.position`.
   */
  offsetMetres: 0.34,
  /** Darkest, at the middle, right under the feet. */
  opacity: 0.36,
  /**
   * Clear of the ground its owner stands on, wherever that is: the road, a
   * pavement, a mall's floor. The ground's own height is the caller's.
   */
  heightMetres: 0.015,
  /** Sides on the fan. Sixteen is round at the distance it is seen from. */
  sides: 16,
  /**
   * How much of the disc is solid before the fade starts, as a fraction of
   * the radius. All fade and it reads as a smudge; none and it reads as a
   * dinner plate.
   */
  core: 0.28,
} as const;

/**
 * The kinds of person a street holds.
 *
 * `docs/DECISIONS.md`, 8 December: the raccoons stay the cast a player
 * picks, and the city around them fills with other kinds — people, dogs —
 * built from **our** body system, our proportions and our shader. Never
 * imported, never at another fidelity, or the game reads as two products
 * stapled together.
 *
 * That ruling was written when the crowd was a figure made of boxes and a
 * kind could be a head shape swapped on a shared mesh. On 9 December the
 * founder threw the boxes out — *"All the characters are just Steve … they
 * are not raccoons"* — and every passer-by became one of the cast's real
 * models. A head shape is no longer a thing the renderer can swap, so on
 * 10 December the townsfolk were built the only way that keeps the
 * 8 December promise: **the same pipeline, at the same fidelity**.
 * Same generator, same ten-thousand-triangle budget, same Mixamo rig, same
 * ten clips, same optimiser, same flat Lambert in the scene — and the
 * founder's own townsfolk sheet as the art, rather than somebody else's
 * character pack. `tools/meshy/make-characters.ts`.
 *
 * So a kind is a *build*: which species a person is, and how tall and how
 * broad they stand. It is never a model path — who is drawn as whom is
 * `CROWD_CASTING_*` below — and it is never a branch in the renderer.
 */
export type CrowdSpecies = 'raccoon' | 'townsfolk';

export interface CrowdKind {
  readonly id: string;
  readonly weight: number;
  /** Which of the city's two kinds of body this is drawn from. */
  readonly species: CrowdSpecies;
  /** Multipliers on the shared body, so a kind is not a new rig. */
  readonly headScale: number;
  readonly heightScale: number;
  /** A child: drawn with `CHARACTER_SIZE.youngBones` proportions. */
  readonly young?: true;
}

/*
 * Everybody is a raccoon (the founder, 16 December, circling the girl in
 * red and the man in yellow on the platform: every passer-by is one of OUR
 * raccoon characters). The human townsfolk of 8 December are out of every
 * crowd; their models stay on disk and out of `CROWD_MODEL_IDS`. Variety
 * is build: most are the cast's own size, some smaller and slighter, a few
 * young. Colour and coat come from the look as before.
 *
 * There is no dog kind. The sheet's dog (`docs/refs/characters/townsfolk/
 * dog.png`) is drawn on four legs, and the pipeline rigs every character as
 * a biped on the Mixamo skeleton, so what came back was a quadruped folded
 * upright: see `docs/DECISIONS.md`, 11 December.
 */
export const CROWD_KINDS: readonly CrowdKind[] = [
  {
    id: 'raccoon',
    weight: 60,
    species: 'raccoon',
    headScale: 1,
    heightScale: 1,
  },
  {
    /* Smaller and slighter: the silhouette that makes a crowd read as many people.
       0.95 tall, not less: it is still an adult, so it must sit on the street's
       bench and see over the market's counter (streetProps and marketStall tests). */
    id: 'raccoon-slight',
    weight: 28,
    species: 'raccoon',
    headScale: 1,
    heightScale: 0.95,
  },
  {
    /* The young: about seven tenths of an adult, with a child's proportions. */
    id: 'raccoon-young',
    weight: 12,
    species: 'raccoon',
    headScale: 1,
    heightScale:
      CHARACTER_SIZE.young.height / ((CHARACTER_SIZE.adult.min + CHARACTER_SIZE.adult.max) / 2),
    young: true,
  },
];

/** What share of a pavement each species is, from the weights above. */
export const CROWD_SPECIES_WEIGHTS: Readonly<Record<CrowdSpecies, number>> = {
  raccoon: CROWD_KINDS.filter((k) => k.species === 'raccoon').reduce((s, k) => s + k.weight, 0),
  townsfolk: CROWD_KINDS.filter((k) => k.species === 'townsfolk').reduce((s, k) => s + k.weight, 0),
};

/**
 * What a passer-by is made of. Variety along a street comes from colour and
 * build, not from models: one instanced body, one head, one mask band, and a
 * seed that picks from these.
 */
export const CROWD_LOOKS = {
  fur: ['#6b4330', '#8c8189', '#8a5a37', '#7d7a78', '#5c4535', '#9a8b7a', '#6f6257'],
  coats: [
    '#c86f52',
    '#e0a53f',
    '#6f9f8c',
    '#8aa8c4',
    '#b8577f',
    '#7f9a5a',
    '#d9cdbc',
    '#5d6f8c',
    '#c4a98f',
    '#4e6470',
  ],
  mask: '#3b3029',
  /*
   * Skin, for the kinds whose head is `human`.
   *
   * The fur list is browns and greys, which is right for an animal and
   * reads as stone on a person: a townsperson drawn in `#7d7a78` looked
   * carved rather than alive. Six tones, light to deep, chosen to be a
   * range of people and nothing more specific than that — ROOMATE is a
   * global game and a skin list is the easiest place to accidentally
   * describe one country's idea of a crowd.
   *
   * Hair is not a second colour: the head geometry shades this one down,
   * the same trick the muzzle and the eyes use, so a person still costs
   * one instance colour and no extra draw call.
   */
  /*
   * Hair, for the human-headed kinds.
   *
   * Its own list, and that is the whole point of the change that
   * introduced it. Hair used to be merged into the head geometry and
   * shaded out of the one instance colour, which meant hair could only
   * ever be a darker version of that person's skin: there were no
   * fair-haired people in this city and no grey-haired ones, and there
   * could not be. A city whose population cannot go grey is not a
   * population.
   *
   * Nine tones, from near-black to white, kept as neutral as the skin
   * list and for the same reason: a hair list is an easy place to
   * describe one country's idea of a crowd, and ROOMATE is global. They
   * are hair colours people have, in no particular nation's proportions
   * — the weighting is the renderer's business, not this list's.
   */
  hairs: [
    '#1c1613',
    '#2f2119',
    '#4a3122',
    '#6b452a',
    '#8a6334',
    '#a8763f',
    '#c9a86e',
    '#9a948e',
    '#d9d4cd',
  ],
  skins: ['#f0c9a6', '#e3ab80', '#c98d63', '#a66f49', '#7d5236', '#55371f'],
  /** How tall, against the kind's own height: a narrow range, and the same every way. */
  height: { min: CHARACTER_SIZE.adult.min, max: CHARACTER_SIZE.adult.max },
} as const;

/**
 * The city's ruler: how tall its commonest person stands, in metres.
 *
 * One number, because the city had two. The flat's raccoon is scaled by
 * `CAMERA_READABILITY.characterHeight`, which the founder raised to 1.6 m so
 * he reads at the fixed three-quarter camera. The street's people were never
 * on that ruler: the crowd figure is authored a little over a metre tall at
 * scale 1 (`FIGURE` in `world/life/body.ts`), the commonest kind takes 1.1 of
 * it, and the result is a townsperson of about 1.31 m. The same player walked
 * out of his front door and became a head taller than everyone on the
 * pavement, and met the market counter at his hip.
 *
 * The buildings were already on the taller ruler and nobody noticed: a storey
 * is 3.0 to 3.3 m (`district/generate.ts`), which is a real storey for a real
 * adult. Against 1.31 m people that is 2.5 storeys a person, which is why a
 * street of them read as a model village. Against 1.6 it is 1.9, and a real
 * street is 1.8.
 *
 * So the people come up to meet the player and the architecture, and
 * everything they stand beside comes with them. `BUILD_SCALE` is the factor
 * that does it, and it is arithmetic rather than taste: the figure's own
 * height times the commonest kind's `heightScale` is what a townsperson is
 * now, and this is what multiplies it to `TOWNSPERSON_HEIGHT_M`.
 *
 * Everything the street builds is scaled by it about its own base, so no
 * authored dimension changes and every ratio a test holds a prop to — a
 * counter at 53% of the keeper behind it, a bench seat at 26% — is the same
 * number afterwards as before. That is the proof the ruler moved and the city
 * did not: `streetFurniture.test.ts`, `streetProps.test.ts` and
 * `marketStall.test.ts` all measure against the people walking past.
 */
export const TOWNSPERSON_HEIGHT_M = 1.6;

/**
 * What a townsperson stands at today, before the ruler is applied: the
 * figure's own soles-to-crown at scale 1 times the commonest kind's build.
 *
 * Written here rather than imported because `packages/content` is pure and
 * the figure's geometry lives in the client. `body.test.ts` holds the client
 * to this number, so the two cannot drift apart in silence.
 */
export const FIGURE_HEIGHT_M = 1.19;

/** The commonest kind's build, which is the one the ruler is set by. */
export const COMMONEST_BUILD = 1.1;

/**
 * The factor every person and everything they stand beside is scaled by.
 *
 * 1.6 / (1.19 x 1.1) = 1.222.
 */
export const BUILD_SCALE = TOWNSPERSON_HEIGHT_M / (FIGURE_HEIGHT_M * COMMONEST_BUILD);

/**
 * The factor a person's build is multiplied by to stand them at their real
 * height: a build of 1 is `PERSON_HEIGHT_M`, the same as the player.
 *
 * Split from `BUILD_SCALE` on 14 December, when the founder asked for
 * smaller people in an unchanged world (`size.ts`). Until then one number
 * scaled the people and the furniture they stand beside together; now the
 * furniture stays on the 1.6 m ruler (`BUILD_SCALE`, frozen, with
 * `COMMONEST_BUILD` kept only as the number it was worked out from) and the
 * people come down to `CHARACTER_SIZE.everyone` of it, on the same scale as
 * the player's raccoon, kind for kind.
 */
export const PERSON_SCALE = PERSON_HEIGHT_M / FIGURE_HEIGHT_M;

/**
 * The models the city's people are drawn from.
 *
 * The founder, 9 December: *"All the characters are just Steve … they are
 * not raccoons."* The crowd had been a figure built out of boxes, and next
 * to the player's own furred raccoon it read as a blocky placeholder man.
 * Every passer-by is a real model, posed by the same clips the player's rig
 * plays.
 *
 * The founder, 10 December: *"I want the street to be filled with raccoons
 * dogs Townsend people etc"*. So the roster is no longer nine raccoons. The
 * four below them came off his own townsfolk sheet
 * (`docs/refs/sheets/batch-2B-townsfolk.png`, passed twenty of twenty in
 * `docs/refs/sheets/00-SHEET-REVIEW.md`) through the same pipeline as the
 * cast: `tools/meshy/crop-townsfolk.ts` cuts the sheet,
 * `tools/meshy/make-characters.ts` builds them, and they come out at the
 * same ten thousand triangles with the same ten clips on the same rig.
 *
 * The dogs he asked for in the same breath are **held back, not dropped**.
 * The sheet draws its dog on four legs and this pipeline rigs bipeds, so
 * the one that was generated came back as a quadruped folded upright and is
 * not in the roster. It returns the day there is an upright dog to cut from
 * a sheet. `docs/DECISIONS.md`, 11 December.
 *
 * A kind in `CROWD_KINDS` sets a person's species and build; which model of
 * that species they are is decided below, by what they do.
 */
export type CrowdModelId =
  | 'boss'
  | 'billpayer'
  | 'freeloader'
  | 'shopkeeper'
  | 'cook'
  | 'server'
  | 'rider'
  | 'caretaker'
  | 'meterreader'
  | 'student'
  | 'influencer'
  | 'musician'
  | 'techbro'
  | 'banker'
  | 'townsfolk-slim'
  | 'townsfolk-stout'
  | 'townsfolk-youth'
  | 'townsfolk-runner';

/**
 * In a fixed order: the far crowd's atlas and flipbook are laid out by it.
 * The raccoons only, since 16 December (`CROWD_KINDS`): the townsfolk are
 * neither cast nor loaded, and the five people-you-pass raccoons of sheet 2
 * joined the working cast and the flatmates.
 */
export const CROWD_MODEL_IDS: readonly CrowdModelId[] = [
  'shopkeeper',
  'cook',
  'server',
  'rider',
  'caretaker',
  'meterreader',
  'billpayer',
  'freeloader',
  'boss',
  /* The people he drew on sheet 2: people you pass (16 December). */
  'student',
  'influencer',
  'musician',
  'techbro',
  'banker',
];

/** Which body each model is, so a kind can only ever be cast as its own. */
export const CROWD_MODEL_SPECIES: Readonly<Record<CrowdModelId, CrowdSpecies>> = {
  shopkeeper: 'raccoon',
  cook: 'raccoon',
  server: 'raccoon',
  rider: 'raccoon',
  caretaker: 'raccoon',
  meterreader: 'raccoon',
  billpayer: 'raccoon',
  freeloader: 'raccoon',
  boss: 'raccoon',
  student: 'raccoon',
  influencer: 'raccoon',
  musician: 'raccoon',
  techbro: 'raccoon',
  banker: 'raccoon',
  'townsfolk-slim': 'townsfolk',
  'townsfolk-stout': 'townsfolk',
  'townsfolk-youth': 'townsfolk',
  'townsfolk-runner': 'townsfolk',
};

/**
 * Where each species' files live, served from the client's public folder.
 *
 * The cast is under `raccoon` because that is what it is; everybody else is
 * under `city`. The far copies sit in a `crowd` folder beside their full
 * models (`tools/roster/make-crowd-lod.ts`).
 */
export const CROWD_MODEL_DIR: Readonly<Record<CrowdSpecies, string>> = {
  raccoon: '/assets/raccoon',
  townsfolk: '/assets/city',
};

/**
 * Drawn behind a counter and nowhere else. His shop apron is part of him, so
 * two of him stopping to talk at a shop read as two more people serving:
 * that was the second raccoon behind the Late Shelf's counter (22 December).
 */
export const KEEPERS_ONLY: ReadonlySet<CrowdModelId> = new Set(['shopkeeper']);

export interface CrowdCasting {
  readonly model: CrowdModelId;
  readonly weight: number;
}

/**
 * Who each role is drawn as.
 *
 * The trades wear the trade: whoever works the stalls is a caretaker, a
 * server or a cook (`KEEPERS_ONLY` says why not a shopkeeper), the early and night rounds are riders and meter readers, the odd
 * jobs are the caretaker. The desk crowd is spread across the three flat
 * raccoons at a low weight each, so the cast a player picks is seen on the
 * street without one of them being everywhere.
 *
 * Every role names people as well as raccoons, because the street is mostly
 * people and a role is a job rather than a species. The casting filters this
 * list to the species the person already is (`crowdCasting.ts`), so the
 * weights here are read within a species and never across two: a role with
 * no model of somebody's own species falls back to that species' whole
 * roster.
 *
 * The runner is in sports kit, so she takes the rounds and the odd hours
 * and never stands behind a counter.
 */
export const CROWD_CASTING_BY_ROLE: Readonly<Record<string, readonly CrowdCasting[]>> = {
  'early-shift': [
    { model: 'meterreader', weight: 3 },
    { model: 'rider', weight: 3 },
    { model: 'caretaker', weight: 1 },
    { model: 'townsfolk-youth', weight: 3 },
    { model: 'townsfolk-slim', weight: 2 },
    { model: 'townsfolk-runner', weight: 2 },
  ],
  'stall-trade': [
    { model: 'caretaker', weight: 2 },
    { model: 'cook', weight: 2 },
    { model: 'server', weight: 2 },
    { model: 'townsfolk-stout', weight: 3 },
    { model: 'townsfolk-slim', weight: 2 },
  ],
  'desk-hours': [
    { model: 'server', weight: 2 },
    { model: 'billpayer', weight: 2 },
    { model: 'freeloader', weight: 2 },
    { model: 'boss', weight: 1 },
    { model: 'meterreader', weight: 1 },
    { model: 'townsfolk-slim', weight: 3 },
    { model: 'townsfolk-stout', weight: 2 },
    { model: 'townsfolk-youth', weight: 2 },
  ],
  'odd-jobs': [
    { model: 'caretaker', weight: 3 },
    { model: 'rider', weight: 2 },
    { model: 'freeloader', weight: 1 },
    { model: 'townsfolk-stout', weight: 3 },
    { model: 'townsfolk-youth', weight: 2 },
    { model: 'townsfolk-runner', weight: 1 },
  ],
  'late-trade': [
    { model: 'cook', weight: 3 },
    { model: 'server', weight: 2 },
    { model: 'townsfolk-slim', weight: 3 },
    { model: 'townsfolk-stout', weight: 2 },
  ],
  'long-shift': [
    { model: 'server', weight: 3 },
    { model: 'caretaker', weight: 1 },
    { model: 'townsfolk-stout', weight: 3 },
    { model: 'townsfolk-slim', weight: 2 },
  ],
  'night-round': [
    { model: 'rider', weight: 3 },
    { model: 'meterreader', weight: 2 },
    { model: 'townsfolk-runner', weight: 3 },
    { model: 'townsfolk-youth', weight: 2 },
  ],
  'small-hours': [
    { model: 'cook', weight: 2 },
    { model: 'rider', weight: 2 },
    { model: 'townsfolk-slim', weight: 2 },
    { model: 'townsfolk-runner', weight: 2 },
  ],
  /* The mall's shoppers and staff, cast by job (`mall/people.ts`). */
  ...MALL_CASTING,
};

/**
 * For anybody whose role is not listed above (passers-by, commuters,
 * travellers, shoppers): mostly the raccoons in their own clothes, and the
 * trades in their uniforms only now and then. Evenly, a platform at the
 * rush was a third chefs and shopkeepers in hats (16 December).
 */
const OFF_DUTY: Readonly<Partial<Record<CrowdModelId, number>>> = {
  student: 3,
  influencer: 3,
  musician: 2.5,
  techbro: 3,
  banker: 2.5,
  billpayer: 2,
  freeloader: 2,
  boss: 1.5,
  rider: 2,
  server: 1.5,
  meterreader: 1,
  caretaker: 0.6,
  cook: 0.4,
  shopkeeper: 0,
};

export const CROWD_CASTING_ANYONE: readonly CrowdCasting[] = CROWD_MODEL_IDS.map((model) => ({
  model,
  weight: OFF_DUTY[model] ?? 1,
}));

/**
 * Who stands behind each counter. A keeper is a named regular, so they are
 * always the same raccoon: the coffee stall is the cook, the hardware and
 * house stalls the caretaker, the dealer the boss.
 */
export const CROWD_CASTING_KEEPERS: Readonly<Record<string, CrowdModelId>> = {
  pell: 'shopkeeper',
  juno: 'cook',
  rask: 'caretaker',
  vell: 'shopkeeper',
  mirek: 'shopkeeper',
  orla: 'cook',
  tam: 'server',
  bruno: 'caretaker',
  noor: 'billpayer',
  dace: 'boss',
};

/**
 * The passers-by round the camera (`world/life/passers.ts`). The founder's
 * reference shopping streets (16 December, `interiors-directive/v2`, `v3`)
 * hold thirty to sixty people in a frame, walking both ways in ones, twos
 * and threes, stopping at windows. Four hundred and fifty townsfolk with
 * routines spread over a whole district put four in a frame; these are the
 * people who are simply out, kept on the pavements within `releaseM` of the
 * player, so the density is where it is seen. Each group walks its own side
 * of the pavement for its direction, so the two flows pass rather than meet.
 * One shares `CROWD_DENSITY_BY_HOUR`: busy at the rush, never empty at night.
 */
export const CITY_PASSERS = {
  /** Groups out at the busiest hour. */
  groups: 72,
  /** The share walking alone, in a pair, in a three. */
  sizes: [0.5, 0.34, 0.16],
  /** Kept within this of the player; past it a group is out of sight and goes. */
  releaseM: 58,
  /** A group that goes comes back on a pavement this far out, behind the haze of the far figure. */
  spawnM: { min: 44, max: 56 },
  /**
   * The share of groups put on the streets the player can see along, and how
   * far either side of him such a street runs. Placed anywhere near, most of
   * them walked behind the blocks and the Row looked shut at ten at night.
   */
  inViewShare: 0.65,
  inViewM: 10,
  /**
   * Out already when he arrives, at any hour: a few on his own pavement, this
   * far along it, coming and going. At ten at night the nearest was a street
   * away, and a lit row with nobody on it looks shut.
   */
  welcome: {
    groups: 3,
    min: 4,
    max: 22,
    /** Out from the middle of the pavement, on the right of the way they walk. */
    laneM: 0.85,
    acrossM: 3,
    /** Coming home with the shopping, or lit by a phone. */
    carry: ['shopping', 'phone', 'shopping'],
  },
  /** They walk round the player: how wide, and from how far off they start to. */
  playerM: 0.95,
  playerFromM: 2.8,
  /** Either side of the pavement's centre line, by direction, and a little jitter. */
  laneM: 0.55,
  laneJitterM: 0.25,
  /** Shoulder to shoulder in a group, and how far a third walks behind. */
  besideM: 0.62,
  /** How fast one steps aside for somebody, on top of their walk, metres a second. */
  giveWayMps: 1.2,
  /** Getting less than this share of a step along, they are up against something. */
  heldShare: 0.2,
  /** The room they give each townsperson within `givesRoomWithinM` of the player, centre to centre. */
  givesRoomM: 0.55,
  givesRoomWithinM: 15,
  behindM: 0.7,
  pace: { min: 0.95, max: 1.45 },
  /** Chance a second a walking group stops at a window, and for how long. */
  windowPerSecond: 0.02,
  windowSeconds: { min: 4, max: 10 },
  /** A step towards the shop front when they stop, metres. */
  windowStepM: 0.9,
  /** A group the hour keeps in asks again after this many seconds. */
  outSeconds: 20,
  /**
   * In the rain: hurrying in close under the shop awnings, out of the wet,
   * metres in from the pavement's middle towards the fronts, both ways. No
   * window shopping in the rain.
   */
  rainInM: 1.1,
  /** Each way keeps this much of its own side, even tucked in. */
  rainLaneShare: 0.35,
} as const;

/**
 * Elbow room on the pavement near the player (`world/life/elbowRoom.ts`):
 * however people come to be there, no two bodies stand in one place.
 */
export const ELBOW_ROOM = {
  /** Centre to centre, and round the player himself, who never gives way. */
  apartM: 0.56,
  playerM: 0.64,
  /** Only this near him: further off nobody can tell. */
  withinM: 14,
  /** Seconds ahead a walker sees who is coming, and steps off their line. */
  foreseeS: 1.1,
  /** The furthest anybody is moved off their own way, and how fast, metres a second. */
  mostM: 0.95,
  stepMps: 1.5,
  /** Somebody standing shuffles over slower than a walker steps. */
  shuffleMps: 0.5,
  /** With nobody near they drift back to their own way, by this time constant, and are on it within `homeM`. */
  backS: 1.4,
  homeM: 0.004,
  /** Slower than this is not a step: the feet stay down. */
  stillMps: 0.12,
} as const;

/**
 * How wide a walker goes round the camera (`world/life/sidestep.ts`): this
 * far to one side of it, eased out from `fromM` in front of it to `fullM`, held
 * for `holdM`, which takes them past it, and back in by `behindM` behind. Metres;
 * and how fast they are ever moved for it, metres a second on top of their walk.
 */
export const LENS_BERTH = {
  besideM: 1.15,
  fromM: 4.6,
  fullM: 1.8,
  holdM: 1.9,
  behindM: 3.4,
  stepMps: 1.6,
} as const;

/**
 * How people on routes of their own go round each other
 * (`world/life/sidestep.ts`): shoulder to shoulder, how far ahead they begin
 * to give way and where they are all the way over, the most anybody moves, how
 * far apart two floors are, and how far from the player it is worth working
 * out. Metres.
 */
export const SIDESTEP = {
  shoulderM: 0.66,
  aheadM: 2,
  fullM: 0.5,
  mostM: 0.45,
  storeyM: 1,
  seenM: 25,
} as const;

/**
 * Passers-by crossing the road (the founder, 16 December: "the pedestrian
 * area too ... pedestrians roads and crosses"): at a zebra's kerb some of
 * the groups walking past cross there (`world/life/passers.ts`). At a
 * signalled junction they wait for the walking figure; at a plain zebra
 * they look each way first. Seconds and metres.
 */
export const PASSER_CROSSING = {
  /** Chance a group walking past a zebra's kerb crosses there. */
  chance: 0.4,
  /** A kerb end this close to a pavement ring is on it. */
  reachM: 3.5,
  /** At a plain zebra, a look each way before stepping out. */
  lookSeconds: { min: 0.8, max: 2.2 },
  /** Pace on the road once the walking figure flashes. */
  hurry: 1.4,
  /**
   * Where the groups waiting at one kerb stand: on the right of the way over,
   * so the ones coming the other way pass, and the second behind the first.
   * With both taken a group walks on: they all used to wait on the one spot,
   * seven of them inside each other at the corner by Number 14. Metres.
   */
  waits: [
    { right: 0.75, back: 0 },
    { right: 0.75, back: 1.35 },
  ],
} as const;

/**
 * Sitting out on a good day (the founder, 16 December, follow-up 3): the
 * terrace stools fill with people with a coffee, chatting at the table
 * (`world/life/terrace.ts`). How many of the stools by weather; nobody in
 * the rain.
 */
export const TERRACE_SITTERS = {
  shareByWeather: { bright: 0.75, overcast: 0.3, rain: 0, sleet: 0 } as Readonly<
    Record<WeatherId, number>
  >,
  /** Out between these hours. */
  hours: { from: 8, to: 21.5 },
  /** Stools this close share a table and a conversation, metres. */
  tableM: 1.7,
  /** A stool somebody from the crowd is on, within this, is left to them. */
  takenM: 0.45,
  drawWithinM: 60,
} as const;

/**
 * People waiting at a shop that serves over a counter on the pavement
 * (`world/life/counterQueue.ts`): how many by day, and beside which end of
 * the counter, so the player's own place in front of it stays free. Metres.
 */
export const COUNTER_QUEUE = {
  most: 3,
  /** Along the front from the middle of the counter to the one being served. */
  firstM: 0.75,
  /**
   * The two behind stand past the counter's end, tucked in by the glass: in
   * line with the first they filled the footway from the wall to the walkers.
   */
  nextM: 1.8,
  tuckM: 0.75,
  spacingM: 0.7,
  /** Nobody queues in a ruler-straight line. */
  staggerM: 0.1,
  drawWithinM: 60,
} as const;

/**
 * The snow crew (the founder, 16 December, follow-up 3): when it snows,
 * raccoon workers in hi-vis clear the pavements. Some shop doors have a
 * worker out front clearing the step, and a gritter or two walks the
 * pavements near the player pushing a grit bin. Drawn by `snowCrew.ts` and
 * `passers.ts`; the ground under them is the city look's.
 */
export const SNOW_CREW = {
  /** The share of shop, cafe and market doors with somebody clearing the step. */
  doorShare: 0.3,
  /** Out from the door, metres, where the step is being cleared. */
  doorStepM: 1.4,
  /** Drawn within this of the player; further off a figure is a dot. */
  drawWithinM: 60,
  /** Of the passers' groups, this many are gritters when it snows. */
  gritters: 2,
  /** A gritter's pace, metres a second: pushing a full bin. */
  gritPace: 0.55,
  workwear: 'hi-vis',
  /**
   * Two neighbours beside Number 14's door, each brushing his snow onto the
   * other's step: one heap, and it never gets smaller. By the wall, so the
   * middle of the pavement stays open, and turned a little across it, so the
   * nearer does not hide the other from the door. District metres, radians.
   */
  feud: { x: -24.3, z: 17.15, reachM: 0.72, turn: 0.28, heapM: 0.34 },
} as const;

/**
 * The plough: on a snow day some of the pickups on the road wear a blade
 * and a roof beacon (`world/life/Ploughs.tsx`). Only the look changes: it
 * drives, yields and stops like every other pickup.
 */
export const SNOW_PLOUGH = {
  kinds: ['pickup'] as readonly VehicleKindId[],
  /** The share of those that are ploughs, picked by vehicle id. */
  share: 0.5,
  blade: {
    /** Across the road, as a multiple of the vehicle's width. */
    widthOfVehicle: 1.18,
    heightM: 0.5,
    thickM: 0.07,
    /** In front of the bumper, metres. */
    aheadM: 0.32,
    /** Off the road, metres, to the blade's bottom edge. */
    liftM: 0.08,
    /** Angled across the road so it throws the snow to the kerb, radians. */
    angle: 0.3,
    colour: '#e59a1c',
  },
  beacon: {
    radiusM: 0.09,
    heightM: 0.12,
    colour: '#ffb21e',
    /** Flashes a second. */
    hz: 1.6,
  },
} as const;

/**
 * How somebody nudged by a creeping car reacts (`world/life/nudge.ts`,
 * `TRAFFIC.nudge`): a hop back off the bumper, a couple of seconds facing
 * the car with both hands going, and a few quick steps back to their day.
 */
export const NUDGE_REACTION = {
  /** In front of a bumper by less than this, metres, they react. */
  bumperM: 0.75,
  seconds: 2.8,
  hopSeconds: 0.32,
  hopBackM: 0.45,
  hopUpM: 0.12,
  /** The last of `seconds`, walking back to where the crowd has them. */
  settleSeconds: 0.6,
  /** Not again for this long: one telling-off per car. */
  restSeconds: 8,
  /** What they tell the car. Short, and nobody's slang. */
  lines: [
    'Oi! Walking here!',
    'Do you mind?',
    'I have the right of way!',
    'Bumper. Shin. Not friends.',
    'Really? Really?',
    'I will remember that number plate.',
  ],
} as const;

/**
 * The busy city's people furthest off, drawn as the welded far figure
 * (`crowdBake.ts`, `FarLite`): a few hundred triangles instead of eleven
 * hundred, where a figure is a dozen pixels. The coast has done this since
 * it was built (`COAST_CROWD_LITE`); the street, the station, the mall and
 * the airport do it since they got busy (16 December), so more than twice
 * the people cost about the triangles the quiet street did.
 *
 * `fromMetres` is the distance on the high tier; a phone's tiers bring it
 * closer (`GRAPHICS_TIERS.crowdLiteM`).
 */
export const CITY_CROWD_LITE = { fromMetres: 46, cell: 0.11 } as const;

/**
 * What the crowd costs, and where it stops paying full price.
 *
 * The nearest `crowdNear` people (by device tier, `GRAPHICS_TIERS`) inside `nearRadiusMetres` of the camera are
 * the full skinned model, each its own draw call. Everybody else is the far
 * copy (`tools/roster/make-crowd-lod.ts`), baked into a walk flipbook and
 * drawn in one call for the whole street. A person keeps their full model
 * until they are `nearReleaseMetres` away, so somebody walking along the
 * edge of the circle does not flicker between the two.
 */
export const CROWD_LOD = {
  /*
   * Full models out to 22 m since 16 December, sixteen at most (was ten to 16 m):
   * the busy street put many more people at talking distance, and the far
   * copy was reading as a toy beside the full ones at platform distance.
   */
  nearRadiusMetres: 22,
  nearReleaseMetres: 25,
  /**
   * How much closer to the camera somebody has to be to take a full model
   * from a holder when all are taken. Enough that two people walking side
   * by side do not trade the slot every frame.
   */
  nearSwapMarginMetres: 3,
  /**
   * The same, for somebody close enough that the far copy may not be drawn:
   * he is left out without a full model, so a small lead is enough, and none
   * at all against a holder who can still be drawn as the far copy.
   */
  nearSwapCloseMetres: 0.75,
  /** A full model is fetched for anybody this near with none to hold yet, metres. */
  nearFetchMetres: 12,
  /** The far copy's triangle target, before meshoptimizer's own rounding. */
  farTriangles: 1100,
  farTexturePx: 256,
  /**
   * How near the lens the far copy may be drawn, metres: it starts to go at
   * `leaveM`, is never drawn inside `neverM`, and comes back past `backM`.
   * Somebody nearer than that with no full model is left out: one figure
   * fewer is better than a broken one beside the lens (22 December).
   */
  farFromLens: { neverM: 6, leaveM: 7, backM: 8, fadeS: 0.25 },
  /** The near copy's texture is cut to this on load; the files are 1024. */
  nearTexturePx: 512,
  /** Frames in the far walk flipbook. Blended in pairs, so eight is smooth. */
  walkFrames: 8,
  /**
   * How much of a person's coat colour is laid over their model's own
   * texture. Enough that two shopkeepers side by side are two people, not
   * so much that the outfit stops reading.
   */
  tint: 0.32,
  /** Slack on the camera's view when deciding who is on screen, metres. */
  cullMarginMetres: 1.5,
  /**
   * How far apart two people have to be before they may be drawn as the
   * same model, metres.
   *
   * It was three, and three was set when the street was nine raccoons. Two
   * thirds of a pavement is now townsfolk across four models, so twins
   * turn up far more easily and the circle has to be wider than a
   * conversation. Beyond this the pigeonhole wins and somebody's twin is
   * allowed: a wider circle than the frame would only make the whole
   * street the same four people in the same order.
   */
  castApartMetres: 5,
  /**
   * How close a passer-by is drawn to the player, centre to centre. The sim
   * spaces the crowd but does not know where the player is, so somebody
   * walking a routine through his spot is drawn stepping round him instead
   * of through him.
   */
  giveWayMetres: 1.1,
} as const;

/**
 * The life laid over every raccoon's clips — the player, the flatmates and
 * the street alike, one way of moving for the whole game.
 *
 * The founder, 9 December: *"All the characters are just stiff."* The
 * generated clips are the skeleton of a movement; this is drawn on top of
 * whichever clip is playing (`apps/client/src/scene/motionLife.ts`).
 * Radians, metres and seconds.
 */
/**
 * How far the idle clip may turn the head away from where the body faces.
 *
 * Several generated idles swing the head about sixty degrees half a second
 * in, so the face pointed away in play and in the films (15 December). The
 * clip's turn is held to `maxYawDegrees`, and taken out altogether while a
 * line or an emote plays, so a raccoon says his line to the room. A look at
 * somebody (`LOOK_AT`) is laid on after this and is not limited by it.
 */
export const IDLE_HEAD = {
  maxYawDegrees: 20,
  actingYawDegrees: 0,
  /** How quickly the limit follows a line starting or ending: a damping rate, per second. */
  rate: 6,
  /** The neck's share of the correction; the head takes the rest. */
  neck: 0.4,
} as const;

export const MOTION_LIFE = {
  /** The chest rises and falls: a pitch on the upper spine. */
  breathPitch: 0.035,
  breathSeconds: 3.8,
  /** Weight from one foot to the other: a roll on the hips, slower than the breath. */
  shiftRoll: 0.05,
  shiftSeconds: 6.1,
  /** The head looks somewhere else now and then. */
  look: {
    yaw: 0.55,
    pitch: 0.16,
    /** Seconds between one look and the next, at random inside this. */
    everyMin: 2.2,
    everyMax: 6.5,
    /** How quickly the head gets there: a damping rate, per second. */
    rate: 4,
  },
  /** Arms swung further than the clip does, opposite the legs. */
  armSwing: 0.42,
  /** Forearms bend a little more on the forward swing. */
  elbowSwing: 0.25,
  /** Metres the body rises between steps, at walking pace. */
  bounce: 0.035,
  /** How far the shoulders counter-turn against the hips while walking. */
  shoulderTwist: 0.2,
  /** The head stays level while the body rolls from foot to foot: the share of the roll taken back. */
  headSteady: 0.6,
  /**
   * On the move, how much of the head's forward tip is taken back so the
   * eyes look where the body goes. The generated walk and run clips carry
   * the head bowed, and the founder saw the Boss walk looking at his feet.
   */
  headLevel: 0.9,
  /** The head stays facing ahead while the shoulders turn under it: the share of their turn given back. */
  headAhead: 0.85,
  /** The wrist hangs this far, radians, and lags the swing by up to this much. */
  wristHang: 0.25,
  wristLag: 0.55,
  /** And drops this much more at the front of the swing, so a hand is never held out flat. */
  wristFront: 0.6,
  wristRate: 9,
  /** A talker's hands move: radians on the forearm, and how fast. */
  talkGesture: 0.5,
  talkSeconds: 1.7,
  /** How fast the body catches up with a new heading, per second. */
  turnRate: 9,
} as const;

/**
 * Sitting, posed rather than played: the townsfolk files have no sit clip,
 * so the thighs come up and the shins hang. Radians about the body's own
 * side-to-side axis, and the fraction of the figure's height the seat sits
 * below the hip joint.
 */
export const SIT_POSE = {
  thigh: 1.45,
  shin: 1.45,
  /** A sitter leans back a touch and rests the hands. */
  spine: -0.08,
  arm: 0.35,
  seatBelowHip: 0.05,
} as const;
