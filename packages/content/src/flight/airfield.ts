/**
 * Riverside International's airfield, as data: the stands at the terminal
 * and its two piers, the remote stands, the taxiways, the runway, the
 * aircraft that use them and how fast everything moves.
 *
 * World metres, the same frame as the terminal plan (`terminal.ts`): x runs
 * east, z runs south, the hall's airside glass stands at z 14 and the apron
 * opens to the north (negative z). Sizes are real airliner sizes beside a
 * person, so a jet at the window fills it: `docs/design/AIRPORT-LEVEL.md`.
 *
 * Every aircraft is a generic shape with no real model name, painted in a
 * carrier's livery from `routes.ts` or in a plain freighter white with no
 * lettering. The sim moves them (`packages/sim/src/flight/airfield.ts`).
 */

import type { AircraftTypeId, CarrierId } from './routes.js';

/** Who an aircraft's paint belongs to: a carrier, or an unlettered freighter. */
export type LiveryId = CarrierId | 'freight';

/** Every livery in the order the paint atlas stacks them. */
export const LIVERIES: readonly LiveryId[] = ['bandit', 'hopscotch', 'lumen', 'freight'];

/** Shapes on the field: the three passenger types and the freighter. */
export type AirframeId = AircraftTypeId | 'freighter';

export interface AirframeDef {
  readonly id: AirframeId;
  /** Nose to tail. */
  readonly length: number;
  /** Wingtip to wingtip. */
  readonly span: number;
  /** Ground to the top of the fin. */
  readonly height: number;
  /** Outer radius of the fuselage. */
  readonly radius: number;
  /** Height of the fuselage's centre line above the ground, parked. */
  readonly bodyY: number;
  /** Wing root, as a share of the length back from the nose. */
  readonly wingAt: number;
  /** Swept back at the quarter chord, degrees. */
  readonly sweep: number;
  /** Chord at the root, metres. */
  readonly rootChord: number;
  /** A high wing over the cabin (the turboprop) or a low wing under it. */
  readonly wing: 'high' | 'low';
  /** Two or four engines; a turboprop's are propellers. */
  readonly engines: 2 | 4;
  readonly propeller: boolean;
  /** The front passenger door, back from the nose: where a bridge docks. */
  readonly doorAt: number;
  /** Rows of passenger windows; a freighter has none. */
  readonly windows: boolean;
}

export const AIRFRAMES: Readonly<Record<AirframeId, AirframeDef>> = {
  hopper: {
    id: 'hopper',
    length: 27.2,
    span: 27.1,
    height: 7.7,
    radius: 1.36,
    bodyY: 2.1,
    wingAt: 0.44,
    sweep: 3,
    rootChord: 2.6,
    wing: 'high',
    engines: 2,
    propeller: true,
    doorAt: 4.2,
    windows: true,
  },
  jet: {
    id: 'jet',
    length: 37.6,
    span: 35.8,
    height: 11.8,
    radius: 1.98,
    bodyY: 3.05,
    wingAt: 0.4,
    sweep: 25,
    rootChord: 6.1,
    wing: 'low',
    engines: 2,
    propeller: false,
    doorAt: 5.2,
    windows: true,
  },
  'long-jet': {
    id: 'long-jet',
    length: 63.7,
    span: 60.1,
    height: 16.9,
    radius: 2.92,
    bodyY: 4.3,
    wingAt: 0.38,
    sweep: 31,
    rootChord: 10.4,
    wing: 'low',
    engines: 2,
    propeller: false,
    doorAt: 8.4,
    windows: true,
  },
  freighter: {
    id: 'freighter',
    length: 68.5,
    span: 64.4,
    height: 19.4,
    radius: 3.2,
    bodyY: 4.8,
    wingAt: 0.4,
    sweep: 37,
    rootChord: 11.6,
    wing: 'low',
    engines: 4,
    propeller: false,
    doorAt: 9.6,
    windows: false,
  },
};

/** Which kind of stand: at a bridge, or out on the remote apron with stairs. */
export type StandKind = 'contact' | 'remote';

export interface StandDef {
  readonly id: string;
  /** Painted on the apron at the stop bar, and shown as the gate on boards. */
  readonly label: string;
  readonly kind: StandKind;
  /** The stand's centre line. Every stand here is nose-in, facing south. */
  readonly x: number;
  /** Where the nose stops, on the stop bar. */
  readonly noseZ: number;
  /**
   * A contact stand's bridge rotunda: the fixed pivot on the building the
   * tunnel swings from. Remote stands have none.
   */
  readonly rotunda?: { readonly x: number; readonly z: number };
  /** The terminal gate this stand serves, for the two gates the player can board. */
  readonly gate?: string;
  /** What normally parks here when no timetabled flight does; a `stay` stand's aircraft never leaves. */
  readonly airframe: AirframeId;
  /** Which use the stand has: the timetable's gates, arrivals, or the day's other traffic. */
  readonly use: 'gate' | 'arrivals' | 'ambient' | 'stay';
}

/** The pier's glass line: the hall's airside glass carried east and west. */
export const PIER_GLASS_Z = 14;
/** A pier stand's nose stops this far off the glass. */
const PIER_NOSE_Z = 8;

export const STANDS: readonly StandDef[] = [
  /* The hall's own two gates, the ones the player walks to. */
  {
    id: 'stand-1',
    label: '1',
    kind: 'contact',
    x: 12,
    noseZ: -10,
    rotunda: { x: 24, z: 9 },
    gate: '1',
    airframe: 'jet',
    use: 'gate',
  },
  {
    id: 'stand-2',
    label: '2',
    kind: 'contact',
    x: 36,
    noseZ: PIER_NOSE_Z,
    rotunda: { x: 46, z: 11 },
    gate: '2',
    airframe: 'jet',
    use: 'gate',
  },
  /* The east pier. Arrivals come in to its first two stands. */
  ...(
    [
      [95, 'jet', 'arrivals'],
      [160, 'jet', 'arrivals'],
      [225, 'long-jet', 'ambient'],
      [290, 'jet', 'ambient'],
      [355, 'hopper', 'ambient'],
    ] as const
  ).map(([x, airframe, use], i): StandDef => ({
    id: `stand-${i + 3}`,
    label: `${i + 3}`,
    kind: 'contact',
    x,
    noseZ: PIER_NOSE_Z,
    rotunda: { x: x + 10, z: 11 },
    airframe,
    use,
  })),
  /* The west pier. */
  ...(
    [
      [-50, 'jet'],
      [-115, 'long-jet'],
      [-180, 'jet'],
      [-245, 'hopper'],
    ] as const
  ).map(([x, airframe], i): StandDef => ({
    id: `stand-${i + 8}`,
    label: `${i + 8}`,
    kind: 'contact',
    x,
    noseZ: PIER_NOSE_Z,
    rotunda: { x: x + 10, z: 11 },
    airframe,
    use: 'ambient',
  })),
  /* The remote apron east of the pier: freighters and a long jet, with stairs. */
  ...(
    [
      [470, 'freighter'],
      [545, 'long-jet'],
      [620, 'freighter'],
    ] as const
  ).map(([x, airframe], i): StandDef => ({
    id: `stand-r${i + 1}`,
    label: `R${i + 1}`,
    kind: 'remote',
    x,
    noseZ: 0,
    airframe,
    use: 'ambient',
  })),
  /* The cargo apron past them, and the maintenance stand west of the pier: parked all day. */
  ...(
    [
      [700, 0, 'freighter', 'C1'],
      [772, 0, 'freighter', 'C2'],
      [-355, -6, 'long-jet', 'M1'],
    ] as const
  ).map(([x, noseZ, airframe, label]): StandDef => ({
    id: `stand-${label.toLowerCase()}`,
    label,
    kind: 'remote',
    x,
    noseZ,
    airframe,
    use: 'stay',
  })),
];

/** The ground plan the aircraft move on. */
export const AIRFIELD = {
  /** The apron taxilane every stand pushes back onto, behind the tails. */
  laneZ: -78,
  /** The inner taxiway: arrivals come in along it, east-bound. */
  innerZ: -140,
  /** The outer taxiway: departures go out along it, west-bound. */
  outerZ: -200,
  /** Where the lane joins the outer taxiway for departures. */
  laneExitX: -420,
  runway: {
    /** The runway's centre line. */
    z: -310,
    /** Threshold to threshold. Aircraft land and take off toward +x. */
    fromX: -1500,
    toX: 1500,
    width: 45,
    /** Where a departure lines up, just in from the threshold. */
    lineUpX: -1430,
    /** Where an arrival's wheels meet the runway. */
    touchdownX: -1180,
    /** The rapid exit an arrival turns off at, onto the inner taxiway. */
    exitX: -380,
  },
  /** How round a taxiway corner is, metres. */
  cornerRadius: 34,
  /** The apron's concrete, from the pier glass north to the inner taxiway. */
  apron: { fromX: -420, toX: 830, fromZ: -160, toZ: 14 },
} as const;

/**
 * How everything moves, in real seconds and metres per second, the way the
 * trams are timed (`coast/tram.ts`): sim minutes come from the clock and are
 * turned into seconds with `RAIL_REAL_SECONDS_PER_SIM_MINUTE`.
 */
export const AIRFIELD_SHOW = {
  taxiSpeed: 13,
  /** Easing on and off the brakes at each end of a taxi. */
  taxiEaseMetres: 30,
  pushbackSpeed: 1.6,
  /** The pause after the push: the tug lets go, the engines spool. */
  pushbackHoldSeconds: 18,
  /** A pushback's last turn onto the lane. */
  pushbackRadius: 34,
  /** Lined up on the runway, brakes on, before the roll. */
  lineUpHoldSeconds: 8,
  rotateSpeed: 76,
  takeoffAcceleration: 2.3,
  climbDegrees: 7,
  climbSeconds: 40,
  /** How long the approach is drawn before touchdown, and at what speed. */
  approachSeconds: 48,
  approachSpeed: 70,
  glideDegrees: 3,
  /** Off the runway at the exit, at this speed. */
  exitSpeed: 14,
  /** Wheels come up this long after lift-off, and down this long before touchdown. */
  gearSeconds: 5,
  gearDownBeforeTouchdownSeconds: 40,
} as const;

/**
 * When the stands and the runway are used.
 *
 * The timetable's departures leave from gates 1 and 2 and its arrivals come
 * in to the arrivals stands; everything else is the day's other traffic,
 * which takes runway slots so two aircraft never roll at once. Minutes are
 * sim minutes; seconds are real seconds.
 */
export const AIRFIELD_TURNS = {
  /** The most a departure's aircraft sits at its gate before the push. */
  gateParkMax: 300,
  /** A gate is free this long after the aircraft before it has pushed and gone. */
  gateTurnGap: 10,
  /** An arriving flight's aircraft sits at its pier stand this long. */
  arrivalPark: 95,
  /** One take-off slot every this many seconds; landings fall half a slot later. */
  slotSeconds: 48,
  /** The other traffic lands this many slots before it takes off again. */
  landingLeadSlots: 13,
  /** Every this-many-th take-off slot is kept for aircraft the timetable brought in. */
  timetableSlotEvery: 5,
  /** Other traffic keeps clear of a timetabled take-off or landing by this many seconds. */
  clearSeconds: 40,
  /** Which carriers fly the day's other traffic; freighters keep their own paint. */
  ambientLiveries: ['bandit', 'lumen', 'hopscotch', 'bandit', 'lumen'] as readonly LiveryId[],
} as const;

/** Passengers' bags reach one of these belts in the arrivals hall. */
export const BAGGAGE_BELTS = ['1', '2', '3'] as const;

/** How the arrivals board tells an arrival's story, in sim minutes after landing. */
export const ARRIVALS_SHOW = {
  /** "Landed" until the bags start. */
  bagsAfter: 12,
  /** "Bags on belt N" until the last bag. */
  bagsFor: 30,
  /** "Arrived" rows stay up this long after landing, then leave the board. */
  keepFor: 60,
  /** An arrival shows "Landing soon" this long before it lands. */
  approachFrom: 20,
  /** A delay is known, and shown, only this long before the flight was due. */
  delayKnownWithin: 120,
  /** The board lists landings due within this many minutes, so it never runs into next day's. */
  horizon: 600,
} as const;

/** How long the departures board keeps a flight after it has gone, in sim minutes. */
export const DEPARTURES_SHOW = {
  keepDeparted: 12,
  /** "Final call" this long before the gate closes. */
  finalCallFor: 6,
  /** "Go to gate" this long before boarding opens there. */
  goToGateFor: 10,
  /** A delay is known, and shown, only this long before the flight was due. */
  delayKnownWithin: 120,
  /** The board lists departures due within this many minutes, so it never runs into next day's. */
  horizon: 600,
} as const;
