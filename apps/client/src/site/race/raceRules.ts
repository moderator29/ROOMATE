/**
 * The race home, as rules: a pavement, an armful of shopping and one thumb.
 *
 * Walking never drops anything. Running is faster, and for two seconds it
 * looks like the answer; then the armful wobbles, and then it is on the
 * pavement, and has to be picked up again: all but the eggs, which will
 * not be needing it. Letting go in time
 * saves the shopping, and costs the time it takes to steady it. The Boss
 * Lady sets off behind him and does not hurry at any point.
 *
 * No clock and no chance in here: the same thumb gives the same race.
 */

export const RACE = {
  /** Metres, from the shop to Number 14's door. */
  course: 14,
  walk: 1,
  run: 2.3,
  /** Seconds of running before the armful starts to go, and until it has gone. */
  wobbles: 0.9,
  drops: 2,
  /** Seconds he takes to land, and to pick each thing up. */
  falls: 1.3,
  /** And then nobody says anything, and the eggs lie in the snow. */
  sits: 0.9,
  picks: 0.9,
  /** Steadying the armful costs this much of the time he ran. */
  steadies: 1.4,
  /** How far back along the pavement the furthest thing rolls, metres. */
  rolls: 1.1,
  /** Where she sets off, behind him, and how she walks. */
  ladyStart: -1.6,
  lady: 1.18,
  /** She waits a little past the door. */
  ladyStops: 1.02,
} as const;

/** What he was sent for, from the bottom of the armful to the top. */
export const SHOPPING = ['cereal', 'bread', 'milk', 'cone', 'eggs'] as const;
export type Shopping = (typeof SHOPPING)[number];
/** What can be picked up again. */
const UNBROKEN = SHOPPING.length - 1;

export type Phase = 'ready' | 'walk' | 'run' | 'steady' | 'fall' | 'gather' | 'home';

export interface Race {
  readonly phase: Phase;
  /** Seconds since he set off, and since this phase began. */
  readonly time: number;
  readonly since: number;
  /** Metres along the pavement. */
  readonly x: number;
  readonly lady: number;
  /** Seconds he has run since the armful was last safe. */
  readonly ran: number;
  /** Where he went down: what fell lies behind it. */
  readonly fell: number;
  /** How many of the shopping are back in his arms. */
  readonly arms: number;
  /** He has run at all. */
  readonly hurried: boolean;
  /** How often it has all gone on the pavement, and where the eggs did. */
  readonly spills: number;
  readonly eggs: number | null;
}

export const READY: Race = {
  phase: 'ready',
  time: 0,
  since: 0,
  x: 0,
  lady: RACE.ladyStart,
  ran: 0,
  fell: 0,
  arms: SHOPPING.length,
  hurried: false,
  spills: 0,
  eggs: null,
};

/** How far the armful has gone, 0 to 1: this is seen before anything drops. */
export function wobble({ ran }: Race): number {
  return Math.min(1, Math.max(0, (ran - RACE.wobbles) / (RACE.drops - RACE.wobbles)));
}

/** Where a fallen thing lies: the bread first, the eggs furthest back. */
export function lies(fell: number, index: number): number {
  return fell - (RACE.rolls * index) / (SHOPPING.length - 1);
}

function enter(race: Race, phase: Phase): Race {
  return { ...race, phase, since: 0 };
}

/** One small step of the race. `hurry` is the thumb. */
export function step(race: Race, dt: number, hurry: boolean): Race {
  if (race.phase === 'ready') return race;
  const lady = Math.min(RACE.course + RACE.ladyStops, race.lady + RACE.lady * dt);
  /* His clock has stopped; she finishes her step. */
  if (race.phase === 'home') return lady === race.lady ? race : { ...race, lady };
  const now: Race = {
    ...race,
    time: race.time + dt,
    since: race.since + dt,
    lady,
  };
  switch (race.phase) {
    case 'walk': {
      /* Once he has met the door he walks the last of it, whatever the thumb says. */
      if (hurry && now.fell !== RACE.course) return enter({ ...now, hurried: true }, 'run');
      const x = Math.min(RACE.course, now.x + RACE.walk * dt);
      return x === RACE.course ? enter({ ...now, x }, 'home') : { ...now, x };
    }
    case 'run': {
      if (!hurry) return enter(now, 'steady');
      const x = Math.min(RACE.course, now.x + RACE.run * dt);
      const ran = now.ran + dt;
      /* A door does not open for somebody running at it. */
      const down = ran >= RACE.drops || x === RACE.course;
      return down
        ? enter(
            { ...now, x, ran, fell: x, arms: 0, spills: now.spills + 1, eggs: now.eggs ?? x },
            'fall',
          )
        : { ...now, x, ran };
    }
    case 'steady':
      return now.since >= now.ran * RACE.steadies ? enter({ ...now, ran: 0 }, 'walk') : now;
    case 'fall':
      return now.since >= RACE.falls + RACE.sits ? enter({ ...now, ran: 0 }, 'gather') : now;
    case 'gather': {
      const arms = Math.min(UNBROKEN, Math.floor(now.since / RACE.picks));
      const x = Math.max(lies(now.fell, arms), now.x - RACE.walk * dt);
      if (arms < UNBROKEN) return { ...now, x, arms };
      return enter({ ...now, x, arms }, 'walk');
    }
  }
}

/** He sets off. */
export function start(race: Race): Race {
  return race.phase === 'ready' ? enter(race, 'walk') : race;
}

/** Seconds as a clock says them: 0:14. */
export function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${String(Math.floor(whole / 60))}:${String(whole % 60).padStart(2, '0')}`;
}
