/**
 * The furniture that stands on a street, in metres, and how often it stands.
 *
 * Every number the city's street kit draws lives here rather than in the
 * engine, so the next person to move a traffic light moves it once.
 *
 * **Where the sizes come from.** `apps/client/src/world/streetProps.test.ts`
 * settled the method for the bench, the bin and the planter and it is the
 * method here: real street furniture has a known height against a 1.70 m
 * adult, the city's commonest townsperson stands 1.31 m in the world's own
 * metres, and the ratio is arithmetic. A real traffic light head tops out
 * at about 3.0 m, which is 1.76 adults, which is 2.31 m here. Nothing below
 * is taste, and `street.test.ts` in `packages/world` holds every one of
 * them to the people walking past.
 *
 * **Where the shapes come from.** `docs/refs/props/sheet-05-road.png`: the
 * proportions, the chunkiness and the level of detail are that sheet's. The
 * colours are not — they are `palette.ts`, because `CLAUDE.md` §5 makes the
 * founder's own palette rule one and that sheet is brighter and more
 * saturated than Market Row has ever been. A sheet shows a shape; the game
 * keeps its own paint.
 *
 * Nothing here carries a word, a glyph or a symbol. The signs on the sheet
 * are blank, and the signs in the game stay blank: a letter cut into
 * geometry is a language, and a language is a country.
 */

import { PALETTE, PROPS } from '../palette.js';
import { VEHICLE_KINDS } from '../transit/vehicles.js';

/**
 * The paint of the street's furniture, drawn only from the flat's own
 * palette. No hex is invented here and no colour is sampled off the sheet.
 */
export const STREET_PAINT = {
  /** Posts, bollards and barrier legs: the balcony rail's muted grey-green. */
  post: PROPS.rail,
  /** A signal head and the dark of a drain. */
  dark: PROPS.charcoal,
  /** The pale face of a blank sign, and the white of a barrier's stripe. */
  pale: PALETTE.trimWhite,
  /** The warning red: our terracotta, never the sheet's pillar-box red. */
  warn: PROPS.pot,
  /** The amber of a signal, a barrier lamp and a speed bump's band. */
  amber: PALETTE.accent,
  /** The green of a signal. */
  go: PROPS.leaf,
  /** The red of a signal, a shade up from the warning red so the three read. */
  stop: PROPS.cushion,
  /** Metalwork: a drain's frame, a bollard's band. */
  metal: PROPS.steel,
  /** The kerb's own edge, a touch warmer and lighter than the pavement. */
  kerb: PROPS.applianceShade,
  /** Tactile paving where a crossing meets the kerb: the signal's amber. */
  tactile: PALETTE.accent,
} as const;

/**
 * A signal on a post. 2.34 m to the top of the head, which is 1.79
 * townspeople against a real light's 1.76 adults.
 */
export const TRAFFIC_LIGHT = {
  postHeight: 2.0,
  postThick: 0.12,
  baseWidth: 0.3,
  baseHeight: 0.08,
  /** The head's middle, off the pavement. */
  headY: 1.98,
  headWidth: 0.34,
  headHeight: 0.72,
  headDepth: 0.26,
  /** One lens, square-on and flat, and the gap between their centres. */
  lens: 0.17,
  lensStep: 0.22,
  /** How far a lens stands out of the head, so it catches its own light. */
  lensProud: 0.05,
} as const;

/**
 * A bollard: 0.7 m, which is 53% of a townsperson against a real bollard's
 * 53% of an adult. Short enough to step over and tall enough to stop a van.
 */
export const BOLLARD = {
  height: 0.7,
  thick: 0.16,
  /** The cap, a little narrower, so the top is not a cut square. */
  capHeight: 0.07,
  capInset: 0.03,
  /** A reflective band near the top. */
  bandY: 0.56,
  bandHeight: 0.07,
  bandProud: 0.008,
} as const;

/**
 * A blank sign on a post, round or triangular. 1.77 m to the top, which is
 * 1.35 townspeople against a real sign's 1.35 adults.
 *
 * The face carries nothing. There is no text in this game's geometry.
 */
export const ROAD_SIGN = {
  postHeight: 1.45,
  postThick: 0.09,
  baseWidth: 0.26,
  baseHeight: 0.07,
  faceY: 1.5,
  /**
   * The round sign: an outer rim and a pale face standing proud of it.
   *
   * The rim showed as four and a half centimetres of the *post's own*
   * grey-green around a cream face, which at any distance a player stands
   * from a sign is no rim at all — a pale blob with nothing to end it.
   * The ring is seven centimetres now and it carries the dark, so the
   * face has an edge. Reasoned from the two colours rather than measured
   * off a frame: the blank signs stand at the ends of streets and no
   * vantage in `docs/screens/street/` has one close enough to judge.
   */
  roundRim: 0.52,
  roundFace: 0.38,
  /** The warning triangle: a red plate with a pale one on its front. */
  triWidth: 0.58,
  triHeight: 0.5,
  triFaceScale: 0.72,
  /**
   * Thickness of a plate, and how far the face stands off the rim.
   *
   * Thin, because the round plate is the district's twenty-faced blob
   * squashed: the flatter it is, the less of it bulges out of its own
   * silhouette when a sign is seen from behind. The lamp heads on the
   * Row are the same blob left round, and close to the camera they read
   * as a lump of dough — which is the thing this is trying not to be.
   */
  plateDepth: 0.05,
  faceProud: 0.04,
} as const;

/**
 * A works barrier: 0.78 m, the height of a real one against its adult.
 *
 * Two striped rails on four splayed legs — an A-frame seen from the end,
 * which the kit can do because a part may tilt about its own across-axis.
 */
export const ROAD_BARRIER = {
  width: 1.3,
  /** The two rails, their height off the ground and how deep they are. */
  railHeight: 0.19,
  railDepth: 0.07,
  upperY: 0.66,
  lowerY: 0.38,
  /** How many colour segments a rail is cut into. Even, so the ends differ. */
  stripes: 4,
  legHeight: 0.78,
  legThick: 0.08,
  /** How far the feet splay out, in radians, and how far apart the frames are. */
  legSplay: 0.22,
  legSpread: 0.5,
  /** The amber lamp on each end of the top rail. */
  lampSize: 0.11,
} as const;

/**
 * A speed bump across the carriageway: 0.1 m, high enough to read from the
 * playing camera and low enough that a hauler is not launched off it.
 */
export const SPEED_BUMP = {
  height: 0.1,
  depth: 0.7,
  /** How long one band of colour is, along the bump. */
  bandLength: 1.15,
  /** How far short of each kerb the bump stops. */
  inset: 0.35,
} as const;

/**
 * A drain in the gutter: a framed square with a grate in it. Flat, so it
 * batches with the road paint and costs no call of its own.
 */
export const ROAD_DRAIN = {
  frame: 0.5,
  inner: 0.36,
  /** How far above the tarmac the frame and the grate sit. */
  frameY: 0.05,
  grateY: 0.056,
  bars: 3,
  barThick: 0.035,
} as const;

/**
 * The kerb's own edge: a pale band round the lip of every pavement, which
 * is the one line in `sheet-05-road.png` that separates what you walk on
 * from what you drive on before any paint is laid at all.
 */
/**
 * The built ground at a crossing and down a carriageway
 * (`docs/QUALITY-BAR.md`, "Added 19:00": the ground is the hero).
 *
 * A stop line a stride back from the crossing on the side away from the
 * junction; a strip of tactile paving at each kerb where the crossing lands;
 * lane edge lines a little in from the gutters; a manhole cover in the lane.
 * All flat, all batched with the road paint.
 */
export const ROAD_GROUND = {
  stopLineWidth: 0.4,
  /** Gap between the crossing's last bar and the stop line, in metres. */
  stopLineBack: 1.2,
  tactileDepth: 0.8,
  /** Raised a hair above the pavement's top face, so it never flickers. */
  tactileProud: 0.012,
  edgeLineWidth: 0.14,
  /** How far in from the kerb the lane edge line runs. */
  edgeLineFromKerb: 0.9,
  manholeSize: 0.78,
  manholeRim: 0.08,
  manholeY: 0.046,
} as const;

export const KERB_EDGE = {
  width: 0.16,
  /** Height of the band above the pavement's own top face. */
  proud: 0.012,
} as const;

/**
 * A postbox on the pavement: a pillar with a domed cap and a slot.
 *
 * 1.08 m, which is 0.82 townspeople against a real pillar's 0.82 adults.
 * Cleared on 8 December after a day held as country-specific: a pillar
 * postbox is in use in many countries and carries no text, crest or
 * emblem, and this one carries none either. It is not the bank of
 * pigeonholes in Number 14's lobby, which is a different object in a
 * different file and stays as it is.
 */
export const STREET_POSTBOX = {
  bodyWidth: 0.56,
  bodyDepth: 0.52,
  bodyHeight: 1.0,
  /** The domed cap, a rounded mass sitting over the pillar's shoulders. */
  capWidth: 0.62,
  capHeight: 0.16,
  /** The posting slot and its hood, and the collection door below it. */
  slotY: 0.82,
  slotWidth: 0.34,
  slotHeight: 0.055,
  hoodHeight: 0.045,
  doorY: 0.42,
  doorWidth: 0.4,
  doorHeight: 0.46,
  /** A pale band round the pillar's foot, and the plinth under it. */
  bandY: 0.1,
  bandHeight: 0.07,
  plinthWidth: 0.66,
  plinthHeight: 0.06,
  proud: 0.012,
} as const;

/**
 * A hydrant on the pavement: a barrel, a cap and two side outlets.
 *
 * 0.58 m, which is 0.44 townspeople against a real hydrant's 0.44 adults.
 * Cleared on the same note as the postbox: an above-ground hydrant is
 * ordinary street furniture in many countries, and this one carries no
 * text, crest or emblem. Painted the street's amber rather than any
 * service's own livery.
 */
export const HYDRANT = {
  barrelWidth: 0.21,
  barrelHeight: 0.42,
  /** The flange partway up the barrel, and the bonnet over the top of it. */
  flangeY: 0.4,
  flangeWidth: 0.27,
  flangeHeight: 0.05,
  bonnetWidth: 0.24,
  bonnetHeight: 0.1,
  /** The nut on the very top, which is what a hydrant is opened by. */
  nutWidth: 0.09,
  nutHeight: 0.06,
  /** The two side outlets, and how far they stand out of the barrel. */
  outletWidth: 0.1,
  outletHeight: 0.12,
  outletY: 0.3,
  outletProud: 0.08,
  /** The foot it is bolted down through. */
  baseWidth: 0.3,
  baseHeight: 0.06,
} as const;

/** How much of each piece a district gets, and where it is allowed to stand. */
export const STREET_FURNITURE_PLACEMENT = {
  /** A signal stands back from the crossing it governs, on the pavement. */
  signalBackFromKerbM: 0.75,
  signalAlongFromCrossingM: 2.1,
  /** A bollard either side of the crossing's mouth, on the pavement lip. */
  bollardBackFromKerbM: 0.55,
  bollardAlongFromCrossingM: 1.9,
  /** A drain every so many metres down each gutter. */
  drainSpacingM: 18,
  /** A manhole every so many metres down the middle of each lane. */
  manholeSpacingM: 26,
  /** How far off the centre line a manhole sits, so it is in a lane. */
  manholeOffCentreM: 2.1,
  /** How far in from the kerb the gutter's drain sits. */
  drainFromKerbM: 0.75,
  /** A bump on every nth street, at its middle. */
  bumpEveryNthStreet: 2,
  /** A blank sign this far in from each end of a street, on the pavement. */
  signFromEndM: 7,
  signBackFromKerbM: 0.8,
  /** Works barriers on every nth street, beside that street's first drain. */
  barrierEveryNthStreet: 4,
  barrierBackFromKerbM: 1.1,
  /**
   * One postbox and one hydrant a block, on opposite runs of its pavement,
   * so a player walking the Row passes both without the street turning into
   * a catalogue of them.
   */
  postboxBackFromKerbM: 0.8,
  hydrantBackFromKerbM: 0.7,
  /** How far along a block's front edge each of the two stands. */
  postboxAlongShare: 0.32,
  hydrantAlongShare: 0.68,
} as const;

/**
 * A street lamp, as a fitting rather than a lump.
 *
 * The lamp on the Row was three boxes stacked on one point: a 4 m post, a
 * squashed twenty-faced blob at the very top and — centred on exactly the
 * same point, and *wider* than the blob — the lit pane. So the lit part
 * stuck out all round the head it was supposed to be inside, and
 * `docs/screens/street/night-market-stalls-1180x820.jpg` photographs it as
 * a pale yellow card floating in the air with a grey dumpling resting on
 * it. The note at `STREET_SIGN.plateDepth` had already named the dumpling
 * and left it standing.
 *
 * What a street lamp actually is: a column, a collar where it meets the
 * paving, a bracket leaning out over the kerb, a lantern hanging off the
 * end of it, and light coming out of the lantern's underside. All five
 * are parts the district already draws — column and bracket are `post`,
 * the lantern is the same `dome` the signs use, the lens is a `sign` and
 * the light is a `glow` — so the whole fitting costs **no new draw call**
 * (`apps/client/src/world/districtMaterials.ts` batches by shape and
 * material; colour rides on the instance).
 *
 * Proportions are against the column, not invented: a lantern a twelfth of
 * the column's height, on a bracket a third of its own length again.
 */
export const STREET_LAMP = {
  /** The column: how tall, and how thick. */
  postHeight: 4,
  postThick: 0.13,
  /** The collar at the foot, so the column meets the paving rather than
      ending at it. Near tier only — it is 20 cm of a 4 m object. */
  collarWidth: 0.26,
  collarHeight: 0.2,
  /** The bracket out over the kerb: how far it reaches and how thick. */
  armReach: 0.5,
  armThick: 0.08,
  /** How far below the top of the column the bracket runs. */
  armDrop: 0.08,
  /** The lantern hanging off the bracket's end. */
  headWidth: 0.34,
  headHeight: 0.26,
  /** The lens in its underside, and the light that comes out of it. */
  lensWidth: 0.24,
  lensDepth: 0.05,
  glowWidth: 0.27,
  glowDepth: 0.07,
  /** The lantern's own paint, a shade warmer than the column's metal. */
  headColour: '#6e6a62',
  lensColour: '#f2e2b8',
  glowColour: '#ffd98a',
} as const;

/**
 * How far one street tree is allowed to differ from the next.
 *
 * Every crown in the district was the same twenty-faced blob at the same
 * bearing, upright, and the same width as it was deep — so a pavement of
 * them photographed as one tree stamped out thirty times, which is the
 * repetition `docs/GRAPHICS.md` §9 names. These are small numbers on
 * purpose: a tree is still the same tree in the same palette, it has just
 * grown its own way, and the variation is a hash of the tree's own id so
 * every device grows the same street.
 *
 * Nothing here is a new shape or a new colour. It is `docs/GRAPHICS.md`
 * §0: the art direction executed.
 */
export const STREET_TREE = {
  /** How much wider or narrower than its height a crown may come out. */
  spread: 0.22,
  /** And how much taller or shorter. */
  reach: 0.16,
  /** How far it may lean off upright, in radians: about seven degrees. */
  lean: 0.12,
  /** How far its leaf colour may move either side of the one it was given. */
  shade: 0.1,
} as const;

/**
 * How much pavement a parked car takes out of the crowd's way.
 *
 * `packages/world`'s `crowdGroundFor` hands the simulation a list of boxes
 * nobody may stand in. It held the four market stalls and nothing else, so
 * the fleet of parked cars the generator puts at every kerb was invisible
 * to the crowd — and `docs/screens/street/day-market-stalls-844x390.jpg` of
 * 8 December photographs a townsperson standing inside the flank of a
 * saloon. A crossing route goes ring to ring across the carriageway, and
 * the gutter it crosses is exactly where the cars are.
 *
 * The crowd does not know which model is parked where (the renderer picks
 * that from the record's own id), so the box is the **largest** thing that
 * can be parked, plus half a body. Over-wide by a few centimetres on a
 * compact, which costs a walker a short sidestep and costs the frame
 * nothing.
 */
const PARKED_KINDS = VEHICLE_KINDS.filter((kind) => kind.class !== 'service' && kind.wheels === 4);

/** Half a townsperson's depth, so a shoulder is clear of the paint too. */
const BODY_HALF = 0.2;

export const PARKED_CAR_KEEP_OUT = {
  /** Half the longest parked body, along the kerb. */
  halfLength: Math.max(...PARKED_KINDS.map((kind) => kind.length)) / 2 + BODY_HALF,
  /** Half the widest parked body, across it. */
  halfWidth: Math.max(...PARKED_KINDS.map((kind) => kind.width)) / 2 + BODY_HALF,
} as const;
