/**
 * The body everybody on the street is built from.
 *
 * It was a capsule. `docs/world/WHY-EVERYTHING-IS-A-BOX.md` is the district's
 * version of the same fault — twenty of twenty-one kit parts are one cube —
 * and the crowd's version was worse, because a person is the thing a player
 * looks at: a pill with a ball on top, which is what the proof crop of
 * 8 December honestly showed.
 *
 * What a silhouette costs here is nothing. Batching is by shape **and**
 * material together, so one geometry shared by three hundred people is one
 * `InstancedMesh` and one draw call, exactly as the capsule was. A better
 * shape in the same batch is free.
 *
 * So this is a figure: feet, legs that part, hips, a tapered torso with
 * shoulders narrower than the hips, arms that hang where arms hang, and a
 * neck for the head to sit on rather than sink into.
 *
 * **Flat colour, no second material.** The trousers read darker than the
 * coat because the parts carry vertex colours, which three multiplies by the
 * per-instance colour — so a person still costs one matrix and one colour,
 * and the figure still has two tones. No texture, no second mesh, no map.
 *
 * Matching, as `CLAUDE.md` §5 asks: references 05 and 11, where a figure at
 * street distance reads as chunky, matte and flat-shaded with a clear
 * shoulder line; and our own cast, whose proportions are short-legged and
 * broad rather than heroic.
 *
 * Everything here is in the body's own metres, centred on the origin the way
 * the capsule was, so `Crowd.tsx` places and scales it exactly as before.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  SphereGeometry,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CrowdHeadShape } from '@roomate/content';

/**
 * Where the figure's parts sit above the pavement, in metres at scale 1.
 *
 * These are read by `Crowd.tsx` rather than declared there, so the
 * proportion of the figure is one set of numbers in the file that builds
 * it instead of two sets in two files that drift.
 *
 * `soleY` is the bottom of the foot and `bodyY` is its negative exactly,
 * which is how the soles land on the paving at every build the height roll
 * produces.
 */
export const FIGURE = {
  soleY: -0.46,
  bodyY: 0.46,
  /** Centre of the skull. */
  headY: 0.99,
  /** Base of the spine, where the tail is hung. */
  tailY: 0.5,
  headRadius: 0.2,
  /** How far forward of the centre the mask band and the tail root sit. */
  maskForward: 0.14,
  tailBack: 0.05,
  /**
   * The joints a limb turns about, in the body's own metres.
   *
   * A limb's geometry is built with its joint at the origin, so the
   * renderer places it here and turns it, and the hip of a swinging leg
   * stays where a hip is. `hipY` is the top of the thigh and `shoulderY`
   * the top of the upper arm, both taken from the parts themselves rather
   * than written twice.
   */
  hipY: -0.06,
  hipX: 0.082,
  shoulderY: 0.26,
  shoulderX: 0.148,
} as const;

/**
 * The head's share of the whole figure, measured off our own approved cast.
 *
 * Not a taste: the eight T-poses in `docs/refs/characters/roster` were
 * measured row by row — the head runs from the crown to the narrowest row
 * between a fifth and a half of the way down — and they come out at 0.26,
 * 0.35, 0.31, 0.26, 0.39, 0.28, 0.43 and 0.30 of the full figure, a mean
 * of **0.33**. The cast's head is also about 1.4 times the width of its
 * own shoulders, and its neck is not visible at all: the ruff meets the
 * collar.
 *
 * This is `docs/GRAPHICS.md` §0 as written — execute the art direction
 * that was approved, do not invent one. The crowd is held to it by
 * `body.test.ts`, so the next person to move a number is told.
 */
export const HEAD_FRACTION = 0.33;

/**
 * The figure, in metres, at scale 1.
 *
 * Local y runs from the soles at -0.46 to the base of the skull at +0.36,
 * which is the span the capsule had: nobody changes height, they change
 * shape. Widths are half-widths where a cylinder takes a radius.
 */
const BODY = {
  /*
   * A foot has to be wider than the leg above it or it is not in the
   * picture: at 0.062 the half-width was under the leg's own radius and
   * the full-body crop showed two shins cut off flat at the paving.
   */
  /*
   * Measured off the first close-up rather than guessed, which is
   * `docs/GRAPHICS.md` §10's whole method: the feet were planks, the hips
   * a belt slab wider than the shoulders, and the arms two boards with
   * daylight between them and the body.
   */
  foot: { width: 0.086, height: 0.072, depth: 0.235, y: -0.424, x: 0.09, z: 0.055 },
  leg: { top: 0.072, bottom: 0.052, height: 0.33, y: -0.225, x: 0.082, sides: 6 },
  /** Wider than the shoulders and no wider: a waist, not a belt. */
  hips: { width: 0.285, height: 0.13, depth: 0.205, y: -0.02 },
  /** Shoulders narrower than the hips: the line that says this is a person. */
  torso: { bottom: 0.16, top: 0.155, height: 0.27, y: 0.185, sides: 8 },
  /*
   * A belt and a collar, because the cast has both and a tube has
   * neither. Two rings on a geometry that is already instanced: triangles,
   * no draw call, and the torso stops being one smooth featureless pipe,
   * which is the project directive's §5 complaint about this figure.
   */
  belt: { radius: 0.168, height: 0.055, y: 0.06, sides: 8 },
  collar: { radius: 0.175, height: 0.05, y: 0.305, sides: 8 },
  /*
   * Just clear of the torso. Tucked flush at 0.133 the arms vanished into
   * the coat from behind, which the second close-up showed: a figure with
   * arms you cannot see is the slab we started from.
   */
  arm: { top: 0.054, bottom: 0.04, height: 0.3, y: 0.11, x: 0.148, lean: 0.06, sides: 5 },
  /*
   * A paw on the end of each arm. An arm finishing in a flat cylinder cut
   * is the same fault as a leg finishing flat at the paving, and the cast
   * has big paws, not stumps.
   */
  paw: { width: 0.078, height: 0.085, depth: 0.09, y: -0.045, out: 0.012 },
  /*
   * Thick and short. At radius 0.075 and 0.13 tall the head balanced on a
   * post and the figure read as a mask on a stick; the cast has no visible
   * neck at all, the ruff sits on the collar. This is wide enough to be a
   * neck and short enough to be mostly covered by the two things it joins.
   */
  neck: { radius: 0.098, height: 0.1, y: 0.345, sides: 6 },
} as const;

/**
 * How much of the instance's own colour each part keeps.
 *
 * One colour per person is a uniform. Two tones out of one colour is a
 * person dressed: the legs are the darker half, the arms far enough under
 * the coat to draw their own edge against it at street distance, and the
 * feet darker again. 0.86 for an arm was not a step the eye could find.
 */
const SHADE = {
  coat: 1,
  arm: 0.76,
  legs: 0.6,
  feet: 0.4,
  paw: 0.52,
  belt: 0.44,
  collar: 1.14,
} as const;

/** A part, shifted into place and given its shade. */
function place(
  geometry: BufferGeometry,
  x: number,
  y: number,
  z: number,
  shade: number,
  lean = 0,
): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (lean !== 0) flat.applyMatrix4(new Matrix4().makeRotationZ(lean));
  flat.applyMatrix4(new Matrix4().makeTranslation(x, y, z));
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3).fill(shade);
  flat.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return flat;
}

/**
 * The figure, now in five pieces instead of one.
 *
 * It was one merged mesh, which made the whole crowd one draw call and
 * also made every walk a rigid slab sliding along the pavement: ninety-
 * seven people crossing a road with their feet welded together, which is
 * worse the better the figure gets. A limb that turns needs its own
 * matrix, so the torso, two legs and two arms are five instanced meshes
 * and five draw calls for the whole district — the street measures 28 of
 * a budget of 40, and this is the best four of the twelve spare can buy.
 *
 * Each limb is built with its joint at the origin; `Crowd.tsx` puts the
 * joint where `FIGURE` says and turns the limb about it.
 */
export function crowdTorsoGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    place(
      new BoxGeometry(BODY.hips.width, BODY.hips.height, BODY.hips.depth),
      0,
      BODY.hips.y,
      0,
      SHADE.legs,
    ),
    place(
      new CylinderGeometry(BODY.torso.top, BODY.torso.bottom, BODY.torso.height, BODY.torso.sides),
      0,
      BODY.torso.y,
      0,
      SHADE.coat,
    ),
    place(
      new CylinderGeometry(BODY.belt.radius, BODY.belt.radius, BODY.belt.height, BODY.belt.sides),
      0,
      BODY.belt.y,
      0,
      SHADE.belt,
    ),
    place(
      new CylinderGeometry(
        BODY.collar.radius,
        BODY.collar.radius,
        BODY.collar.height,
        BODY.collar.sides,
      ),
      0,
      BODY.collar.y,
      0,
      SHADE.collar,
    ),
    place(
      new CylinderGeometry(BODY.neck.radius, BODY.neck.radius, BODY.neck.height, BODY.neck.sides),
      0,
      BODY.neck.y,
      0,
      SHADE.coat,
    ),
  ];

  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd torso failed to merge');
  merged.computeVertexNormals();
  return merged;
}

/**
 * How far a figure settles when it sits on a seat `seatY` metres up.
 *
 * Positive is down. The hip comes to rest on the seat, which for this cast
 * is a settle of a few centimetres rather than a rise: a median townsperson
 * stands with their hip at 0.40 m and a bench seat is 0.34 m.
 *
 * It replaces a flat 0.3 m drop applied whatever the person was sitting on,
 * which put every sitter a third of a metre **under** the paving with the
 * seat slab through their waist. Nobody had measured it, because nothing in
 * the game had ever asked where a seat was.
 *
 * **Bounded by the foot**, which is the honest part. This cast's legs do
 * not bend, so a figure cannot fold at the knee: the best a settle can do
 * is put the hip on the seat and let the sole go under the paving by less
 * than the thickness of the foot. Past that the shins would be buried, so a
 * tall citizen perches on the edge instead — which is what a tall person
 * does on a low bench anyway. A leg with a knee is the real fix and is
 * costed in `docs/IDEAS.md`.
 */
export function seatSettle(seatY: number, tall: number): number {
  const hip = (FIGURE.bodyY + FIGURE.hipY) * tall;
  return Math.min(BODY.foot.height, Math.max(0, hip - seatY));
}

/**
 * Every mesh the crowd draws one instance of per person, in the order
 * `Crowd.tsx` holds them.
 *
 * It lives here, beside the geometry, because it is the crowd's **price**
 * and a price belongs on the record rather than in a render function. The
 * list's length is the number of draw calls a street of people costs,
 * however many people are standing in it: batching is by shape **and**
 * material together, so one shape shared by three hundred figures is one
 * `InstancedMesh` and one call. `docs/FEEL.md` §6 keeps the ledger.
 *
 * It also exists because it was written twice and the two copies drifted.
 * The hair mesh was added to the component and left out of the loop that
 * publishes instance counts, so every head of hair in the city was drawn
 * at a count of zero — the feature shipped, typechecked, tested green and
 * rendered nothing. `Crowd.tsx` now derives both its null check and its
 * count loop from this one list, and its refs are `satisfies`-checked
 * against it, so a mesh cannot be drawn without being counted.
 */
export const CROWD_MESHES = [
  'body',
  'legLeft',
  'legRight',
  'armLeft',
  'armRight',
  'mask',
  'hair',
  'work',
  'tail',
  'shade',
] as const;

export type CrowdMeshName = (typeof CROWD_MESHES)[number];

/**
 * The meshes written compactly: only the people wearing one, from index 0.
 *
 * The rest carry one instance per person at the person's own index, which
 * keeps the renderer's bookkeeping trivial. These two are worn by some of
 * the street and not the rest, and a count of zero costs no draw call at
 * all — three.js returns before it draws an instanced mesh with nothing in
 * it — so an hour with nobody on duty pays nothing for the garment, and a
 * street of raccoons pays nothing for hair.
 */
export const CROWD_COMPACTED: readonly CrowdMeshName[] = ['hair', 'work'];

/**
 * The work garment: a tabard worn over the torso.
 *
 * `docs/FEEL.md` §6 is the argument. A street you cannot read is a model
 * rather than a place, and the crowd's whole wardrobe was one coat colour
 * per person — so the trader behind the counter, the person queueing at it
 * and the person walking past were dressed identically, at the one
 * distance the game is actually played from. Work clothes are the cheapest
 * legible thing a crowd can wear: you can tell from twenty metres who is
 * working.
 *
 * **Priced before it was built, which is the standing rule.** One shape,
 * one material, one colour per instance: **one (shape, material) pair, so
 * one draw call** for every garment in the city, and none at all at an
 * hour when nobody is on duty, because `Crowd.tsx` writes only the people
 * wearing one and leaves the mesh's count at zero otherwise.
 *
 * Panels front and back, a hem band across the front, and two straps over
 * the shoulders — the four marks that make a tabard read as a tabard from
 * above, which is where our three-quarter camera looks at it from. Plain
 * cloth: no badge, no number, no insignia and no logo, per `CLAUDE.md` §12
 * and the neutrality rule the skin and hair lists are held to.
 *
 * Built in the figure's own metres and centred the way the torso is, so
 * `Crowd.tsx` puts it on the torso's own matrix and it moves with the body
 * rather than lagging a frame behind it.
 */
const WORK = {
  /*
   * Just outside the torso, which is a cylinder of radius 0.155 to 0.16.
   * At z 0.145 with a depth of 0.045 the panel's outer face stands clear
   * of the coat and its inner face is buried in it — overlapping rather
   * than flush, because two coplanar surfaces in one instanced batch is a
   * z-fight that flickers as the camera turns.
   */
  panel: { width: 0.255, height: 0.3, depth: 0.045, y: 0.15, z: 0.145 },
  /* A band near the hem: the mark that says work clothes rather than coat. */
  hem: { width: 0.268, height: 0.05, depth: 0.054, y: 0.028, z: 0.145 },
  /* Over the shoulders, front to back, clear of the collar at 0.175. */
  strap: { width: 0.05, height: 0.036, depth: 0.33, y: 0.327, x: 0.093 },
} as const;

/** The garment's own two tones, out of the one colour per person. */
const CLOTH = { panel: 1, hem: 1.3, strap: 0.82 } as const;

export function crowdWorkGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const side of [1, -1]) {
    parts.push(
      place(
        new BoxGeometry(WORK.panel.width, WORK.panel.height, WORK.panel.depth),
        0,
        WORK.panel.y,
        side * WORK.panel.z,
        CLOTH.panel,
      ),
      place(
        new BoxGeometry(WORK.hem.width, WORK.hem.height, WORK.hem.depth),
        0,
        WORK.hem.y,
        side * WORK.hem.z,
        CLOTH.hem,
      ),
      place(
        new BoxGeometry(WORK.strap.width, WORK.strap.height, WORK.strap.depth),
        side * WORK.strap.x,
        WORK.strap.y,
        0,
        CLOTH.strap,
      ),
    );
  }
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd work garment failed to merge');
  merged.computeVertexNormals();
  return merged;
}

/**
 * One leg and its foot, hung from the hip.
 *
 * Built with the hip joint at the origin so the renderer can turn it
 * there: a leg that swings about its own hip is a walk, and a leg that
 * swings about the middle of the body is a pair of scissors. `side` is
 * -1 or 1 and only moves the foot, which sits a little outboard of the
 * shin.
 */
export function crowdLegGeometry(side: -1 | 1): BufferGeometry {
  const parts: BufferGeometry[] = [
    place(
      new CylinderGeometry(BODY.leg.top, BODY.leg.bottom, BODY.leg.height, BODY.leg.sides),
      0,
      BODY.leg.y - FIGURE.hipY,
      0,
      SHADE.legs,
    ),
    place(
      new BoxGeometry(BODY.foot.width * 2, BODY.foot.height, BODY.foot.depth),
      side * (BODY.foot.x - BODY.leg.x),
      BODY.foot.y - FIGURE.hipY,
      BODY.foot.z,
      SHADE.feet,
    ),
  ];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd leg failed to merge');
  merged.computeVertexNormals();
  return merged;
}

/** One arm and its paw, hung from the shoulder, built the same way. */
export function crowdArmGeometry(side: -1 | 1): BufferGeometry {
  const parts: BufferGeometry[] = [
    place(
      new CylinderGeometry(BODY.arm.top, BODY.arm.bottom, BODY.arm.height, BODY.arm.sides),
      0,
      BODY.arm.y - FIGURE.shoulderY,
      0,
      SHADE.arm,
      side * -BODY.arm.lean,
    ),
    place(
      new BoxGeometry(BODY.paw.width, BODY.paw.height, BODY.paw.depth),
      side * BODY.paw.out,
      BODY.arm.y - BODY.arm.height / 2 + BODY.paw.y - FIGURE.shoulderY,
      0,
      SHADE.paw,
      side * -BODY.arm.lean,
    ),
  ];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd arm failed to merge');
  merged.computeVertexNormals();
  return merged;
}

/**
 * The head, which is the half of a figure a player looks at.
 *
 * `docs/GRAPHICS.md` §2: the playable raccoons keep their own design, and
 * **everybody else has to reach the same standard**. Ours had a raccoon
 * with fur, a face and sunglasses standing beside a townsperson who was a
 * sphere — in the same frame, at the same distance.
 *
 * So a head is a skull, ears, eyes, and a muzzle for the kinds that have
 * one. All of it merged into the shape's own geometry, which is already
 * one instanced mesh per shape: a face costs **no draw call at all**, and
 * the parts are shaded out of the instance's own fur colour by the same
 * vertex-colour trick the body uses, so one colour per person still gives
 * a dark eye, a lighter muzzle and the inside of an ear.
 *
 * Local +z is forward, which is the convention the mask band already uses.
 */
export const HEAD = {
  radius: 0.2,
  /*
   * Eyes sit forward and a little above the middle, as eyes do.
   *
   * Sized for the frame that matters. At 844 by 390 a figure's head is
   * about eight pixels across, and an eye of 0.058 against a skull of 0.4
   * is one of them: at playing distance the face was a blank ball and only
   * the close-up ever showed it had eyes at all.
   */
  eye: { size: 0.075, x: 0.083, y: 0.035, z: 0.166, depth: 0.034 },
  /*
   * A brow, which is what the skull was missing.
   *
   * Carried forward as an honest finding for two rounds: the head was
   * twenty flat faces with two dark boxes stuck on the front, and eyes
   * stuck on a ball read as a snowman rather than as a face. A ridge
   * across both eyes, shaded under the skull and jutting seven
   * millimetres past the eye fronts, sets them into a socket instead —
   * `docs/GRAPHICS.md` §5, clear facial features and expressive eyes,
   * without replacing the faceted low-poly skull the style asks for.
   *
   * It spans both eyes as one piece on purpose. Two separate brows would
   * cost the same triangles and read, at eight pixels of head, as four
   * dark marks rather than one line. It is deep rather than shallow so
   * that its ends are buried in the skull: a thin plank of the same width
   * would have its tips hanging in the air either side of the head, since
   * a sphere of 0.2 is only 0.135 deep at the brow's own corners.
   */
  brow: { width: 0.245, height: 0.03, depth: 0.07, y: 0.09, z: 0.155 },
  /*
   * The catch-light: a small bright square at the inner top of each eye.
   * An eye with no highlight is a hole. This is the whole of
   * "expressive": it is fur-coloured like everything else, so it brightens
   * without any second material and without a white dot on a brown face.
   */
  glint: { size: 0.026, depth: 0.012, x: 0.065, y: 0.053, z: 0.19 },
  /** The muzzle a raccoon has and a person does not. */
  muzzle: { top: 0.06, bottom: 0.08, length: 0.1, y: -0.045, z: 0.19, sides: 6 },
  /*
   * A person's own face front: a lighter panel where a muzzle would be.
   * Without it a townsperson at street distance is a ball you cannot tell
   * the front of, and which way somebody is facing is half of reading a
   * crowd.
   */
  face: { width: 0.17, height: 0.14, depth: 0.05, y: -0.03, z: 0.165 },
  /*
   * A dog's own parts: a longer snout than the raccoon's and ears that
   * hang rather than stand. Everything else is the raccoon's head, because
   * a dog here is one of us with a different face, not another rig.
   */
  snout: { top: 0.055, bottom: 0.075, length: 0.155, y: -0.055, z: 0.215, sides: 6 },
  /*
   * A dropped ear starts high on the skull and falls past the eye. This
   * one used to sit at the side ears' own height, where it read as two
   * tabs stuck on sideways rather than as anything hanging.
   */
  earDrop: { width: 0.052, height: 0.17, depth: 0.072, x: 0.196, y: 0.028, lean: 0.16 },
  /*
   * Up on the skull for the blob heads, out at the sides for the round.
   * The side ears sat at 0.199 against a skull of 0.2 and were therefore
   * inside it: a townsperson photographed as a bare ball.
   */
  earUp: { width: 0.085, height: 0.085, depth: 0.045, x: 0.112, y: 0.16 },
  /*
   * The human kinds' own parts.
   *
   * `docs/DIRECTIVE.md` §1.1: the raccoons are who you can *be*, and the
   * world is everyone else — "a street with only raccoons on it is
   * unfinished" — and §10 names humans first among the rest.
   * `docs/DECISIONS.md`, 8 December, settles how: the same body, the same
   * proportions and the same shader, with a different head.
   *
   * There is no approved human in `docs/refs/characters`: all eight
   * T-poses, all three sheets and all four cast images are raccoons. So
   * the authority these numbers answer to is our own head — the same 0.2
   * skull, the same eye size, the same brow — with everything that made
   * the last one read as an animal taken off it: no muzzle panel, no
   * snout, no ears on top. What is added is hair, which is the one mark
   * that says human at eight pixels of head, and small ears at the sides.
   */
  hair: {
    radius: 0.207,
    /* The crown, down to a hairline that stops just above the brow. */
    capSweep: 0.3,
    /* And the back and sides, from that hairline down past the ears. */
    skirtSweep: 0.3,
    /*
     * How much of the way round is left bare: the face. Without this the
     * crown is a helmet and there is no forehead at all.
     */
    gap: 0.58,
  },
  humanEar: { width: 0.028, height: 0.064, depth: 0.052, x: 0.192, y: -0.012 },
  /*
   * A human eye is smaller than an animal's and sits clear of the brow.
   * At the raccoon's size, on a face with no muzzle to balance it, two
   * square eyes under a ridge read as goggles rather than as eyes — the
   * first render of this head showed exactly that.
   */
  humanEye: { width: 0.062, height: 0.046, x: 0.077, y: 0.026, depth: 0.03 },
  /*
   * A person's brow is hair, not bone. The shared ridge, shaded as skull
   * and lit head-on, came out *lighter* than the face around it and read
   * as a headband — the second render of this head showed that plainly.
   * This one is thinner, lower, shaded as hair and in two pieces with a
   * gap between them, so it reads as the pair of eyebrows it is. One bar
   * across both eyes — right for an animal's ridge — reads as a visor on
   * a face with no muzzle under it.
   */
  humanBrow: { width: 0.082, height: 0.022, depth: 0.05, x: 0.074, y: 0.064, z: 0.156 },
  humanGlint: { size: 0.02, depth: 0.012, x: 0.059, y: 0.036 },
  humanNose: { width: 0.042, height: 0.052, depth: 0.034, y: -0.016 },
  /*
   * A nose, on the end of whatever the shape has in front: the raccoon's
   * muzzle, the dog's snout, the townsperson's face panel. It is the one
   * mark that turns a pale panel into a face, and it is placed off those
   * parts' own numbers rather than given coordinates of its own, so a
   * muzzle that moves takes its nose with it.
   */
  nose: { width: 0.05, height: 0.036, depth: 0.03, lift: 0.024 },
  earSide: { width: 0.046, height: 0.094, depth: 0.066, x: 0.216, y: 0.012 },
} as const;

/** Shades of the one fur colour a person is drawn in. */
export const FACE = {
  skull: 1,
  muzzle: 1.22,
  eye: 0.2,
  earOuter: 0.92,
  earInner: 1.16,
  /* Under the skull, so the ridge reads as a shadow over the eyes. */
  brow: 0.74,
  /* Over it, so the highlight reads as light caught rather than as paint. */
  glint: 1.55,
  /* As dark as the eye: a nose and an eye are the same mark to a player. */
  nose: 0.22,
  /*
   * The eyebrows, which stay on the head and so are still shaded out of
   * the skin colour. Dark enough to read as hair on every tone in
   * `CROWD_LOOKS.skins`, light to deep, and deliberately not matched to
   * the hair mesh: eyebrows that tracked dyed hair would look painted on.
   */
  brows: 0.34,
  /*
   * The hair mesh's own two tones. It carries a colour per person now, so
   * these are shades of *that*, not of the skin: the crown catches the
   * light and the fall behind it goes back a little.
   */
  hair: 1,
  hairBack: 0.86,
} as const;

/**
 * The hair, in its own geometry and therefore its own instanced mesh.
 *
 * It used to be merged into the human head, which cost no draw call and
 * was wrong for a reason that has nothing to do with silhouettes: the
 * head carries one instance colour, so hair could only ever be a darker
 * shade of that person's skin. There were no fair-haired people in this
 * city and no grey-haired ones, and there could not be. One draw call for
 * the whole city buys every human their own hair colour.
 *
 * Two shells, both of them sitting on the skull they cover. The crown
 * covers the top down to a hairline above the brow; the fall goes round
 * the back and sides from that hairline, past the ears, with the face
 * left bare. Turned so the gap faces forward (+z), the convention the
 * mask band and every muzzle already use.
 *
 * Drawn at the head's own transform, so it needs no position of its own.
 */
export function crowdHairGeometry(): BufferGeometry {
  const bare = HEAD.hair.gap * Math.PI;
  const parts: BufferGeometry[] = [
    place(
      new SphereGeometry(HEAD.hair.radius, 10, 3, 0, Math.PI * 2, 0, HEAD.hair.capSweep * Math.PI),
      0,
      0,
      0,
      FACE.hair,
    ),
    place(
      new SphereGeometry(
        HEAD.hair.radius,
        9,
        3,
        Math.PI / 2 + bare / 2,
        Math.PI * 2 - bare,
        HEAD.hair.capSweep * Math.PI,
        HEAD.hair.skirtSweep * Math.PI,
      ),
      0,
      0,
      0,
      FACE.hairBack,
    ),
  ];
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd hair failed to merge');
  merged.computeVertexNormals();
  return merged;
}

/**
 * One head, with a face on it.
 *
 * `blob` is the raccoon's: a faceted skull, a muzzle and ears up on top.
 * `human` is a person's: hair, small ears at the sides and a nose that
 * sits on the face. It used to be a muzzle-shaped pale panel with an
 * animal nose on it, which read as another animal rather than as one of
 * the human residents the directive asks for.
 * `dog` is a longer snout and ears that hang. All three carry eyes, a
 * brow over them and a catch-light in them.
 */
export function crowdHeadGeometry(shape: CrowdHeadShape): BufferGeometry {
  const parts: BufferGeometry[] = [
    place(
      shape === 'blob'
        ? new IcosahedronGeometry(HEAD.radius, 0)
        : new SphereGeometry(HEAD.radius, 10, 7),
      0,
      0,
      0,
      FACE.skull,
    ),
  ];

  if (shape === 'human') {
    for (const side of [-1, 1]) {
      parts.push(
        place(
          new BoxGeometry(HEAD.humanBrow.width, HEAD.humanBrow.height, HEAD.humanBrow.depth),
          side * HEAD.humanBrow.x,
          HEAD.humanBrow.y,
          HEAD.humanBrow.z,
          FACE.brows,
        ),
      );
    }
  } else {
    parts.push(
      place(
        new BoxGeometry(HEAD.brow.width, HEAD.brow.height, HEAD.brow.depth),
        0,
        HEAD.brow.y,
        HEAD.brow.z,
        FACE.brow,
      ),
    );
  }

  for (const side of [-1, 1]) {
    const eye =
      shape === 'human'
        ? {
            width: HEAD.humanEye.width,
            height: HEAD.humanEye.height,
            x: HEAD.humanEye.x,
            y: HEAD.humanEye.y,
            z: HEAD.eye.z,
            depth: HEAD.humanEye.depth,
          }
        : {
            width: HEAD.eye.size,
            height: HEAD.eye.size,
            x: HEAD.eye.x,
            y: HEAD.eye.y,
            z: HEAD.eye.z,
            depth: HEAD.eye.depth,
          };
    parts.push(
      place(
        new BoxGeometry(eye.width, eye.height, eye.depth),
        side * eye.x,
        eye.y,
        eye.z,
        FACE.eye,
      ),
    );
    const glint =
      shape === 'human'
        ? { ...HEAD.humanGlint, z: HEAD.glint.z }
        : {
            size: HEAD.glint.size,
            depth: HEAD.glint.depth,
            x: HEAD.glint.x,
            y: HEAD.glint.y,
            z: HEAD.glint.z,
          };
    parts.push(
      place(
        new BoxGeometry(glint.size, glint.size, glint.depth),
        side * glint.x,
        glint.y,
        glint.z,
        FACE.glint,
      ),
    );
    const ear = shape === 'blob' ? HEAD.earUp : shape === 'dog' ? HEAD.earDrop : HEAD.humanEar;
    /* A hanging ear leans out as it falls; a standing one does not. */
    const lean = 'lean' in ear ? side * ear.lean : 0;
    parts.push(
      place(
        new BoxGeometry(ear.width, ear.height, ear.depth),
        side * ear.x,
        ear.y,
        0,
        FACE.earOuter,
        lean,
      ),
    );
    parts.push(
      place(
        new BoxGeometry(ear.width * 0.55, ear.height * 0.55, ear.depth * 0.6),
        side * ear.x,
        ear.y,
        ear.depth * 0.3,
        FACE.earInner,
        lean,
      ),
    );
  }

  if (shape === 'dog') {
    const snout = new CylinderGeometry(
      HEAD.snout.top,
      HEAD.snout.bottom,
      HEAD.snout.length,
      HEAD.snout.sides,
    );
    snout.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2));
    parts.push(place(snout, 0, HEAD.snout.y, HEAD.snout.z, FACE.muzzle));
  }

  if (shape === 'blob') {
    const muzzle = new CylinderGeometry(
      HEAD.muzzle.top,
      HEAD.muzzle.bottom,
      HEAD.muzzle.length,
      HEAD.muzzle.sides,
    );
    /* Turned to point forward out of the face rather than up out of it. */
    muzzle.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2));
    parts.push(place(muzzle, 0, HEAD.muzzle.y, HEAD.muzzle.z, FACE.muzzle));
  }

  /*
   * The nose, on the front of whichever face front this shape has. Each
   * sits a nose-depth proud of that part, so it is a mark on the end of a
   * muzzle rather than a box floating in front of one.
   */
  const noseAt =
    shape === 'dog'
      ? { y: HEAD.snout.y + HEAD.nose.lift, z: HEAD.snout.z + HEAD.snout.length / 2 }
      : shape === 'blob'
        ? { y: HEAD.muzzle.y + HEAD.nose.lift, z: HEAD.muzzle.z + HEAD.muzzle.length / 2 }
        : /*
           * A human nose sits *on* the face: it is placed off the skull's
           * own surface at its own height, so it is a small thing on a
           * flat front rather than the end of something projecting.
           */
          {
            y: HEAD.humanNose.y,
            z: Math.sqrt(Math.max(0, HEAD.radius ** 2 - HEAD.humanNose.y ** 2)),
          };
  const noseSize = shape === 'human' ? HEAD.humanNose : HEAD.nose;
  parts.push(
    place(
      new BoxGeometry(noseSize.width, noseSize.height, noseSize.depth),
      0,
      noseAt.y,
      noseAt.z,
      FACE.nose,
    ),
  );

  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd head failed to merge');
  merged.computeVertexNormals();
  return merged;
}

/**
 * The tail, which was a box floating beside the hip.
 *
 * A chain of five tapering segments hanging down and back, ringed by the
 * same vertex colours the rest of the figure uses — so a raccoon tail
 * reads as a raccoon tail at twenty metres for no draw call and no
 * texture, which is `docs/GRAPHICS.md` §2's "fur" line answered the way
 * this renderer can actually answer it.
 *
 * Built along -z, which is behind the figure, with the attachment at the
 * origin so `Crowd.tsx` can hang it off the base of the spine.
 */
const TAIL = {
  segments: 5,
  length: 0.095,
  root: 0.098,
  tip: 0.044,
  /*
   * Where the tail starts and how much further it bends each segment, in
   * radians below the horizontal.
   *
   * It was a straight run of blocks offset downwards by a growing amount,
   * which left the last one floating clear of the one before it: a step of
   * 0.12 between two cylinders of radius 0.05 is a gap, and the close-up
   * showed a cube hanging in the air behind the knee. A chain bends
   * instead — each segment is turned to the angle it is laid at and
   * started where the one before it ended, so the parts cannot come apart
   * whatever the curve does.
   */
  droop: 0.26,
  bend: 0.22,
  sides: 5,
} as const;

export function crowdTailGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  /* The end of the segment laid so far: the next one starts here. */
  let y = 0;
  let z = 0;
  for (let segment = 0; segment < TAIL.segments; segment += 1) {
    const through = segment / Math.max(1, TAIL.segments - 1);
    const radius = TAIL.root + (TAIL.tip - TAIL.root) * through;
    const next = TAIL.root + (TAIL.tip - TAIL.root) * ((segment + 1) / TAIL.segments);
    const angle = TAIL.droop + TAIL.bend * segment;
    const ring = new CylinderGeometry(next, radius, TAIL.length, TAIL.sides);
    /* Turned from standing on end to lying along the tail's own slope. */
    ring.applyMatrix4(new Matrix4().makeRotationX(-(Math.PI / 2 + angle)));
    const stepY = -Math.sin(angle) * TAIL.length;
    const stepZ = -Math.cos(angle) * TAIL.length;
    parts.push(place(ring, 0, y + stepY / 2, z + stepZ / 2, segment % 2 === 0 ? 1 : 0.58));
    y += stepY;
    z += stepZ;
  }
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd tail failed to merge');
  merged.computeVertexNormals();
  return merged;
}
