import type { CharacterClip } from './authored.js';

/**
 * How a raccoon acts with the others in a scene, as numbers: looking at
 * whoever speaks, nodding on a punchline, the ripple of heads turning when
 * something happens, and the mouth flapping to a voice. The client draws
 * them (`apps/client/src/scene/motionLife.ts`, `scene/face/faceDriver.ts`);
 * the scene sets `Motion.lookAt`, `nod`, `burst` and `talk`.
 */

export const LOOK_AT = {
  /** Shares of the turn: the neck and head carry the body of it, the eyes the rest. */
  neck: 0.3,
  head: 0.5,
  eyes: 0.2,
  /** The most the neck and head turn, radians either way: past it the body should turn. */
  maxYaw: 1.1,
  /**
   * The furthest a face is ever turned from its own chest, radians, by
   * everything together: the clip, the look and the feeling. Each was inside
   * its own limit and the sum went right round (the Freeloader, 22 December).
   */
  mostYaw: 1.13,
  /**
   * The furthest his chin is ever up, radians over level: past it a lens at
   * his own height sees the underside of his jaw. A drink may tip it further.
   */
  mostUp: 0.35,
  /** And the furthest it is down: past it he is the top of a head with no face (the Bill-Payer reading, 22 December). */
  mostDown: 0.6,
  /**
   * What is further round than the head goes, his shoulders turn towards: this
   * share of the rest, no more than `most` radians, and after the head has
   * (a slower damping rate). Only on his feet and standing still.
   */
  shoulders: { share: 0.5, most: 0.4, rate: 3.5 },
  /** The share of any look his head still makes with something at his lips: his eyes do the rest. */
  sippingShare: 0.1,
  /** The same for the feeling's own lean of his back. */
  sippingBack: 0.25,
  /**
   * Lying down his head stays on the cushion and his eyes do the looking: it
   * makes this share of a turn. He is lying when his chest is nearer flat than
   * `to`, upright past `from` (1 is straight up).
   */
  lying: { share: 0.15, from: 0.75, to: 0.4 },
  maxPitch: 0.45,
  /** The eye turn, radians, that puts the iris at the edge of its travel. */
  eyeReach: 0.4,
  /** How quickly the head gets there: a damping rate, per second. The eyes lead it. */
  rate: 7,
  /** And how quickly it lets go of a look that is over: slower, or it springs back. */
  release: 3,
  /** His eyes, as a share of his height above his feet. */
  eyeShareOfHeight: 0.86,
} as const;

/**
 * Clips whose head turn is the act itself. In any other, a look he is given
 * replaces the clip's own turn of the head: added to it, his eye line slid
 * off whoever he was looking at as the clip went round (22 December).
 */
export const HEAD_ACTS: readonly CharacterClip[] = [
  'double-take',
  'eye-roll',
  'look-around',
  'sneak',
  'hide-behind-back',
  'caught-freeze',
  'facepalm',
  'react-jump',
];

/**
 * Sat or stood with nobody to look at, his face stays this near to straight
 * ahead, degrees either way: the clip that listens looked 59 degrees off, past
 * whoever was talking (23 December). Clips whose head is the act are left
 * alone, and so are these: a driver has mirrors, a dozer's chin is down.
 */
export const HEAD_AHEAD = {
  degrees: 30,
  /** How quickly it takes over from a look, and gives way to one: a damping rate, per second. */
  rate: 3,
  except: ['drive', 'seated-doze'] as readonly CharacterClip[],
} as const;

/** A nod on the punchline (`Motion.nod`): down, and back up. */
export const NOD = {
  /** Radians the head drops at the bottom of the nod. */
  depth: 0.2,
  seconds: 0.55,
} as const;

/**
 * The reaction ripple: when something happens, the bystanders react in
 * turn, nearest first. Each one's eyes and head go first, then the body
 * turns to face it.
 */
export const RIPPLE = {
  /** Seconds before the first head turns, and the spread to the last. */
  firstSeconds: 0.2,
  lastSeconds: 0.9,
  /** Seconds between a bystander's head turning and the body following. */
  bodyAfterSeconds: 0.35,
  /** A bystander nearer than this, metres, turns the whole body; further, only the head. */
  bodyWithinMetres: 6,
} as const;

/**
 * Two who talk look at each other. Who listens looks at who speaks (`RIPPLE`);
 * who speaks looks at whoever he last listened to, or else the nearest he can
 * see without turning round. Neither stares: now and then he glances aside.
 */
export const TALK_EYES = {
  /** Seconds a line he heard makes the next thing he says an answer to it. */
  answerSeconds: 10,
  /** How far round somebody may be and still be told something, radians from the way he faces. */
  withinYaw: 1.9,
  /** Seconds from one glance to the next, how long it is, and how far off, radians. */
  glance: { everySeconds: 3.8, seconds: 0.7, yaw: 0.35 },
} as const;

/**
 * What a raccoon notices with nobody talking: somebody coming close, and
 * somebody near him starting something. His ears prick, his eyes go, his
 * head follows, and then he leaves it be.
 */
export const NOTICE = {
  /** Metres: this near he is noticed coming, and past this he has gone again. */
  comesWithinMetres: 2.2,
  goesBeyondMetres: 3,
  /** Metres: this near, something started is noticed. */
  startsWithinMetres: 4,
  /** Seconds before the head goes, and how long it stays on a passer-by and on something started. */
  afterSeconds: 0.18,
  passerSeconds: 1.2,
  startSeconds: 1.7,
  /** Seconds before the same body is worth another look. */
  againSeconds: 14,
  /** Radians off straight ahead: further round than this he hears it and does not turn. */
  behind: 2.1,
} as const;

/** How a feeling sits in the body, degrees laid over whatever he is doing. */
export interface MoodPosture {
  /** Forward bend of the spine (positive) or a lean back (negative). */
  readonly spine: number;
  /** The chest: positive caves it in, negative puffs it out. */
  readonly chest: number;
  /** Head down (positive) or up. */
  readonly head: number;
  /** Head tipped to his right (positive) or left. */
  readonly tilt: number;
  /** Shoulders rolled forward, the paws swinging ahead (positive), or pulled back. */
  readonly shoulders: number;
  /** Arms drawn in to hang against the body (positive), or elbows out. */
  readonly armsIn: number;
  /** Elbows bent, bringing the paws up towards the hips. */
  readonly elbows: number;
  /** Knees softened. */
  readonly knees: number;
  /** One knee lifted off the floor (degrees at the hip): a recoil's weight on the other heel. */
  readonly footUp: number;
  /**
   * Deeper, slower breathing, 0 to 1: how sleepy and asleep read behind
   * shades, where the lids cannot be seen. The head nods with each breath.
   */
  readonly breath: number;
}

const POSE = (
  spine: number,
  chest: number,
  head: number,
  tilt: number,
  shoulders: number,
  armsIn: number,
  elbows: number,
  knees: number,
  footUp = 0,
  breath = 0,
): MoodPosture => ({ spine, chest, head, tilt, shoulders, armsIn, elbows, knees, footUp, breath });

/**
 * Expression drives posture, in degrees: a sad raccoon slumps, a smug one
 * puffs his chest and lifts his nose, a guilty one shrinks. Sized to read
 * as a silhouette at phone size, eased in over `POSTURE_SECONDS`, and laid
 * over idle, walk and clips alike.
 */
export const EXPRESSION_POSTURE: Readonly<Record<string, MoodPosture>> = {
  /*                     spine chest head tilt shoulders armsIn elbows knees footUp breath */
  neutral: POSE(0, 0, 0, 0, 0, 0, 0, 0),
  happy: POSE(-6, -9, -10, 10, -5, -2, 12, 0),
  /* Forward from the hips, head jutting at the target, elbows out, fists up. */
  angry: POSE(28, 4, -16, 6, 2, -26, 75, 8),
  embarrassed: POSE(10, 10, 18, -14, 12, 12, 25, 5),
  hungry: POSE(8, 0, -4, 10, 8, 4, 30, 2),
  frustrated: POSE(10, 6, 12, 8, 8, -6, 15, 3),
  /* The recoil: back from the hips, head back, both paws up and open at the chest, one foot up. */
  surprised: POSE(-14, -6, -4, 0, -4, 16, 95, 0, 28),
  sleepy: POSE(14, 10, 22, 10, 12, 8, 0, 6, 0, 0.7),
  sad: POSE(16, 12, 22, -10, 14, 10, 0, 7),
  guilty: POSE(12, 10, 18, -12, 12, 12, 20, 6),
  smug: POSE(-6, -10, -8, 14, -12, -10, 35, 0),
  /* Lying down: no bend in the body, only the head lolled to one side and the slow breath of sleep. */
  asleep: POSE(0, 0, 10, 16, 0, 0, 0, 0, 0, 1),
  wink: POSE(-4, -6, -4, 14, -4, 0, 10, 0),
  'side-eye': POSE(4, 0, 8, -12, 2, 4, 0, 0),
  /* Laughing: rocked back, chin up, head over to one side, paws in at the belly. */
  laughing: POSE(-10, -12, -14, 12, -6, 8, 45, 0, 0, 0.3),
  /* Hunched in on it: shoulders up, head ducked and over, a paw at the mouth. */
  giggle: POSE(8, 6, 10, 14, 14, 14, 85, 2, 0, 0.25),
  cheeky: POSE(-4, -6, -6, -16, -4, 2, 18, 0),
  /* The sharp breath in: back on the heels, chest up, paws up at the chest. */
  gasp: POSE(-12, -10, -8, 0, 10, 18, 100, 0, 18),
  /* Recoiling from the smell: leaning away, head back and turned aside. */
  disgusted: POSE(-12, -4, -12, -18, 10, 12, 60, 2),
  suspicious: POSE(6, 2, 6, -16, 4, -6, 30, 0),
  'eye-roll': POSE(-4, -2, -14, 10, 8, 0, 0, 0),
  /* Small and hopeful: hunched, chin tucked, eyes up, paws together. */
  pleading: POSE(10, 8, 10, -18, 12, 20, 80, 6),
  /* Chest out, chin high, shoulders back, fists on the hips. */
  proud: POSE(-10, -14, -14, 4, -14, -18, 70, 0),
  'love-struck': POSE(-4, -8, -4, 20, 4, 14, 55, 0, 14),
  nervous: POSE(8, 8, 8, -8, 18, 16, 40, 6),
  /* The stretch: chest back, head back, the whole body in it. */
  yawn: POSE(-12, -14, -20, 6, -6, -14, 25, 0, 0, 0.5),
  'crying-laughing': POSE(18, 14, 10, 16, 10, 16, 60, 10, 0, 0.35),
  /* Hunched and leaning in, head low, paws together under the chin. */
  scheming: POSE(14, 6, 12, 10, 10, 22, 95, 6),
  sulking: POSE(12, 10, 16, -16, 16, 18, 35, 4),
  deadpan: POSE(0, 0, 2, 0, 0, 0, 0, 0),
  starstruck: POSE(-10, -12, -12, 10, 4, 20, 95, 0, 22),
  /* Chin up to the bottle and nothing else: the arm is the drink clip's. */
  drinking: POSE(-2, -4, -10, 3, 0, 0, 0, 0),
};

/**
 * When an arm is his mood's to move: how near straight down its upper half
 * and its forearm hang, as a cosine, from none of the mood to all of it. A
 * clip that has raised or bent an arm keeps it (`motionLife.ts`), and the
 * mood is in his back, his head and his face.
 */
export const MOOD_ARMS = {
  upperFrom: 0.75,
  upperFull: 0.9,
  lowerFrom: 0.8,
  lowerFull: 0.94,
  /** Degrees an arm that hangs may go in: his side is there already. */
  inMost: 0,
  /** Of a bent elbow, how much its arm comes away from his side to clear his belly. */
  outWithElbow: 0.16,
  /**
   * Where a busy paw is, as a share of the way from his waist (0) to his neck
   * (1). Under `restsTo` it rests on him, and `restsShare` of his back's bend is
   * taken back at the shoulder so it stays where it is while his back
   * bends; from `faceFrom` it is at his face, and his head holds still for it.
   */
  restsTo: [0.35, 0.8],
  restsShare: 0.45,
  faceFrom: [0.7, 1],
  headStill: 0.85,
  /**
   * A mood that throws the paws up, by its bent elbows in degrees, takes them
   * off his hips or out of his apron first, if all he was doing was standing.
   */
  letGo: [40, 70],
  /** How they hang then, degrees: the arm away from his side, the forearm ahead. */
  hangsOut: 16,
  hangsAhead: 12,
} as const;

/** Seconds for the body to settle into a new feeling. */
export const POSTURE_SECONDS = 0.45;

/** The breath of a sleepy or sleeping raccoon, at `MoodPosture.breath` 1. */
export const SLEEP_BREATH = {
  /** Seconds a breath: slower than awake. */
  seconds: 6.5,
  /** Degrees on the chest, and the nod it gives the head. */
  chestDegrees: 3.5,
  headDegrees: 2.5,
} as const;

/**
 * The generated idle holds the left forearm out, palm up, as if offering
 * something, in every frame: the founder's review read it as a stiff arm
 * left over from a blend. Standing in the idle, the life layer lets it
 * down by this much (degrees), so both arms hang and the posture can move
 * them.
 */
export const IDLE_ARM_RELAX = { leftElbow: 55, rightElbow: 0 } as const;

/** A fixed piece of a character's own look, drawn beside the model (`Trimmings.tsx`). */
export type TrimmingId = 'bun' | 'whistle' | 'clipboard';

/**
 * What a character always has on, when the model does not carry it. The
 * Boss Lady is the Student's body re-dyed (DECISIONS, 15 December), so her
 * bun, her whistle and her clipboard come from here
 * until a model of her own is approved.
 */
export const CHARACTER_TRIMMINGS: Readonly<Record<string, readonly TrimmingId[]>> = {
  bosslady: ['bun', 'whistle', 'clipboard'],
};

/** The trimmings' colours: her bun and scrunchie, a whistle's steel and cord, the clipboard. */
export const TRIMMING_COLOURS = {
  fur: '#8f857c',
  plum: '#6b3f8f',
  steel: '#c9ccd1',
  cord: '#2a2326',
  board: '#9a6b43',
  paper: '#f3efe6',
} as const;
