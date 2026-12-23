/**
 * The face, drawn in the raccoon's own material.
 *
 * Eyes, brows, mouth, blush, a bead of sweat and a smear of sauce are signed
 * distance shapes in the model's bind space, composed into the diffuse colour
 * before lighting. So a face is lit, shadowed, tone-mapped and faded exactly
 * as the fur round it is — it is part of the raccoon, never a sticker on
 * him — and it costs no texture, no extra mesh and no extra draw call.
 *
 * Only the full-detail mesh carries the `roomateFace` attribute (`faceMesh.ts`);
 * a far level does not, reads it as 0, and draws no face, which at that
 * distance is a few pixels nobody can see.
 */

import { FACE_DRAW } from '@roomate/content';
import { LASH_COLOUR, LID_COLOUR, LID_COVER } from './lidRule.ts';
import { BEHIND_LENS } from './lensDepth.ts';

/** Uniforms the shader reads. Values are written each frame by `faceDriver.ts`. */
export const FACE_UNIFORM_NAMES = [
  'roomateFaceEye',
  'roomateFaceLens',
  'roomateFaceDeepA',
  'roomateFaceDeepB',
  'roomateFaceRim',
  'roomateFaceBrow',
  'roomateFaceMouth',
  'roomateFaceStyle',
  'roomateFaceIris',
  'roomateFaceLid',
  'roomateFaceLensColour',
  'roomateFaceBrowColour',
  'roomateFaceMuzzle',
  'roomateFaceFixed',
  'roomateFaceA',
  'roomateFaceB',
  'roomateFaceC',
  'roomateFaceD',
  'roomateFaceE',
  'roomateFaceF',
  'roomateFaceG',
] as const;

export type FaceUniformName = (typeof FACE_UNIFORM_NAMES)[number];

export const FACE_VERTEX_HEAD = /* glsl */ `
attribute float roomateFace;
varying vec3 vRoomateFace;
varying float vRoomateMask;
`;

export const FACE_VERTEX_BODY = /* glsl */ `
vRoomateFace = vec3(position);
vRoomateMask = roomateFace;
`;

export const FACE_FRAGMENT_HEAD = /* glsl */ `
varying vec3 vRoomateFace;
varying float vRoomateMask;
uniform vec4 roomateFaceEye;      // x, y, rx, ry
uniform vec4 roomateFaceLens;     // x, y, rx, ry
uniform vec4 roomateFaceDeepA;    // the plane of the lens at +x, how far behind it is bare (lensDepth)
uniform vec4 roomateFaceDeepB;    // the same at -x
uniform vec4 roomateFaceRim;      // over these heights the eye is on the fur: +x, -x
uniform vec4 roomateFaceBrow;     // x, y, length, thickness
uniform vec4 roomateFaceMouth;    // y, halfWidth, nose y, nose ry
uniform vec4 roomateFaceStyle;    // eye style (0 open, 1 tinted, 2 hidden), lens show, on (2 with lashes), nose rx
uniform vec3 roomateFaceIris;
uniform vec3 roomateFaceLid;
uniform vec3 roomateFaceLensColour;
uniform vec3 roomateFaceBrowColour;
uniform vec3 roomateFaceMuzzle;
uniform vec4 roomateFaceFixed;    // a hat's shares of red, green and blue (0 for none), sculpted mouth
uniform vec4 roomateFaceA;        // lid right, lid left, lid tilt, squint
uniform vec4 roomateFaceB;        // pupil, gaze x, gaze y, brow raise
uniform vec4 roomateFaceC;        // brow tilt, mouth curve, mouth open, mouth width
uniform vec4 roomateFaceD;        // mouth skew, wobble, teeth, tongue
uniform vec4 roomateFaceE;        // blush, sweat, sauce, seconds
uniform vec4 roomateFaceF;        // peer over the shades, brow move, brow softness, mouth widening
uniform vec4 roomateFaceG;        // tears, sparkle, cheeks in, crumbs

float roomateHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float roomateNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = roomateHash(i);
  float b = roomateHash(i + vec2(1.0, 0.0));
  float c = roomateHash(i + vec2(0.0, 1.0));
  float d = roomateHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

/* Coverage of a signed distance, antialiased over one pixel plus a little softness. */
float roomateCover(float d, float px, float soft) {
  float w = px + soft;
  return 1.0 - smoothstep(-w, w, d);
}

float roomateEllipse(vec2 p, vec2 r) {
  float k = length(p / r);
  return (k - 1.0) * min(r.x, r.y);
}
`;

/**
 * The body, injected before the normal is worked out: it changes the diffuse
 * colour, the roughness and the metalness, and leaves a glint for the
 * emissive pass.
 */
const n = (value: number): string => value.toFixed(4);
const {
  mouthBend,
  mouthLine,
  mouthLineColour,
  mouthLineMuzzle,
  hatNear,
  hatFar,
  mouthDrop,
  mouthLift,
  mouthSpan,
  mouthDeepest,
  grittedTeeth,
  mouthInside,
  mouthDeep,
  tongue: tongueColour,
  teeth: teethColour,
  eraseWide,
  eraseTall,
  browLift,
  browTilt,
  lidTilt,
  squintLift,
  browLight,
  browStep,
  browDark,
} = FACE_DRAW;

/** A colour as a GLSL vec3, in linear light like the material's own colours. */
const lin = (hex: number): string => {
  const c = (byte: number): number => {
    const s = byte / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return `vec3(${n(c((hex >> 16) & 255))}, ${n(c((hex >> 8) & 255))}, ${n(c(hex & 255))})`;
};

/** A colour as a GLSL vec3. */
const rgb = (hex: number): string =>
  `vec3(${n(((hex >> 16) & 255) / 255)}, ${n(((hex >> 8) & 255) / 255)}, ${n((hex & 255) / 255)})`;

export const FACE_FRAGMENT_BODY = /* glsl */ `
vec3 roomateGlint = vec3(0.0);
if (vRoomateMask > 0.01 && roomateFaceStyle.z > 0.5) {
  vec2 p = vRoomateFace.xy;
  float side = p.x >= 0.0 ? 1.0 : -1.0;
  float ax = abs(p.x);
  float px = max(fwidth(p.x), fwidth(p.y)) * 0.9;
  float fur = roomateNoise(p * 160.0) - 0.5;
  float mask = smoothstep(0.01, 0.35, vRoomateMask);
  vec3 col = diffuseColor.rgb;
  float rough = roughnessFactor;
  float t = roomateFaceE.w;

  // ---- Mouth: the painted one is covered with the muzzle round it first.
  float suck = roomateFaceG.z;
  float hw = roomateFaceMouth.y * roomateFaceC.w * (1.0 - 0.45 * suck);
  float my = roomateFaceMouth.x;
  float noseBottom = roomateFaceMouth.z - roomateFaceMouth.w;
  vec2 eraseR = vec2(roomateFaceMouth.y * ${n(eraseWide)}, roomateFaceMouth.y * ${n(eraseTall)});
  float erase = roomateCover(roomateEllipse(p - vec2(0.0, my - 0.004), eraseR) + fur * 0.006, px, eraseR.y * 0.3);
  erase *= 1.0 - smoothstep(noseBottom - 0.012, noseBottom + 0.004, p.y);
  vec3 muzzle = roomateFaceMuzzle * (0.95 + 0.1 * roomateNoise(p * 90.0));
  erase *= 1.0 - roomateFaceFixed.w;
  col = mix(col, muzzle, erase);
  // A sculpted mouth is left as it is: what is drawn from here to the tongue is put back.
  vec3 ownMouth = col;
  float ownRough = rough;

  float u = p.x / max(hw, 0.0001);
  float uu = clamp(u, -1.0, 1.0);
  float bend = roomateFaceC.y * ${n(mouthBend)} * roomateFaceMouth.y;
  float wobble = roomateFaceD.y * sin(u * 8.5 + t * 7.0) * roomateFaceMouth.y * 0.045;
  float open = roomateFaceC.z;
  // The opening is a soft rounded shape in the middle of the line: its corners
  // close before the line's own, so the mouth stays inside the muzzle.
  float ow = hw * ${n(mouthSpan)};
  float v = clamp(p.x / max(ow, 0.0001), -1.0, 1.0);
  float shape = sqrt(max(1.0 - v * v, 0.0));
  // Open, the upper lip flattens over the opening: a soft D, not a deep V.
  float flatten = 1.0 - 0.55 * shape * smoothstep(0.0, 0.4, open);
  float lineY = my + bend * (uu * uu - 0.4) * flatten + roomateFaceD.x * uu * roomateFaceMouth.y * 0.22 + wobble;
  // A wider mouth behind shades opens no deeper: the jaw is the design's own (F.w is the widening).
  float jaw = roomateFaceMouth.y / max(roomateFaceF.w, 1.0);
  // Eased so a quiet syllable still parts the lips, and a full jaw is no bigger.
  float gape = pow(open, 0.7);
  float upperY = lineY + gape * ${n(mouthLift)} * jaw * pow(shape, 1.6);
  // Never deeper than the opening is wide: a mouth, not a well.
  float drop = min(gape * ${n(mouthDrop)} * jaw, ow * ${n(mouthDeepest)});
  float lowerY = lineY - drop * pow(shape, 0.85);
  float within = abs(u) - 1.0;
  float withinOpen = abs(p.x) - ow;
  float height = max(upperY - lowerY, 0.0001);
  // Inside of the open mouth: lit just inside the lower lip, deep at the back.
  // The edge is soft in proportion to the opening, so it reads as lips round a hole, not a cut-out.
  float openD = max(max(p.y - upperY, lowerY - p.y), withinOpen);
  float inside = roomateCover(openD, px, max(0.0008, height * 0.1));
  inside *= step(0.002, open);
  float depth = clamp((p.y - lowerY) / height, 0.0, 1.0);
  float rim = 1.0 - smoothstep(0.0, 0.55, depth);
  vec3 cavity = mix(${lin(mouthDeep)}, ${lin(mouthInside)}, rim * 0.8 * (0.55 + 0.45 * shape));
  // Depth: the upper lip shades the top of the mouth, the corners recede into the cheeks.
  cavity *= mix(0.35, 1.0, smoothstep(0.0, 0.4, (upperY - p.y) / height));
  cavity *= 0.55 + 0.45 * shape;
  // The tongue: the top of a soft dome low in the mouth, back in the shade.
  vec2 tq = p - vec2(0.0, lowerY - height * 0.12);
  float tongueIn = roomateCover(roomateEllipse(tq, vec2(ow * 0.52, height * 0.36 + 0.0005)), px, height * 0.16);
  vec3 tongueCol = ${lin(tongueColour)} * (0.6 + 0.35 * smoothstep(0.0, 0.3, depth)) * (0.6 + 0.4 * shape);
  cavity = mix(cavity, tongueCol, tongueIn * 0.85);
  // Teeth: a narrow band under the upper lip, darker towards the corners. A grimace
  // (teeth past ${n(grittedTeeth)}) on a barely open mouth fills it; a talking hint never does.
  float gritted = (1.0 - smoothstep(0.18, 0.32, open)) * step(${n(grittedTeeth)}, roomateFaceD.z);
  float teethBand = mix(0.24, 1.0, gritted) * height * (0.55 + 0.45 * shape);
  // A hint shows only once the mouth is open enough to hold it, or a small mouth reads as shut.
  float teethRoom = max(gritted, smoothstep(0.24, 0.42, open));
  float teeth = min(1.0, roomateFaceD.z * 1.8) * teethRoom * roomateCover(upperY - teethBand - p.y, px, 0.0006);
  float gap = 1.0 - roomateCover(abs(p.y - (upperY - teethBand * 0.5)) - 0.0009, px, 0.0) * gritted;
  teeth *= gap;
  vec3 teethCol = ${lin(teethColour)} * (0.7 + 0.3 * shape) * (0.88 + 0.12 * smoothstep(upperY - teethBand, upperY, p.y));
  cavity = mix(cavity, teethCol, clamp(teeth, 0.0, 1.0));
  // The muzzle round an open mouth turns in towards it: a soft shade just outside the lips.
  float aoD = openD - roomateFaceMouth.y * 0.05;
  float ao = roomateCover(aoD, px, roomateFaceMouth.y * 0.22) * (1.0 - inside) * step(0.05, open);
  col = mix(col, col * 0.72, ao * 0.55 * mask);
  col = mix(col, cavity, inside * mask);
  rough = mix(rough, 0.4, inside);
  // The line of the lips, heavier in the middle, a tick at a smiling corner.
  float thick = roomateFaceMouth.y * ${n(mouthLine)} * (0.55 + 0.45 * pow(max(1.0 - uu * uu, 0.0), 0.7));
  // Over an opening the upper lip thins, so the lip line never swallows a small mouth.
  float lineThin = 1.0 - 0.6 * smoothstep(0.0, 0.2, open) * step(abs(p.x), ow) * shape;
  float lineD = max(abs(p.y - upperY) - thick * 0.5 * lineThin, within * hw);
  // The lower lip of an open mouth: a thin soft edge, not a second line.
  float lowerD = max(abs(p.y - lowerY) - thick * 0.22, withinOpen) + (1.0 - step(0.05, open)) * 1.0;
  vec3 lineCol = mix(${lin(mouthLineColour)}, roomateFaceMuzzle, ${n(mouthLineMuzzle)});
  float lips = max(roomateCover(lineD, px, thick * 0.3), roomateCover(lowerD, px, thick * 0.45) * 0.6);
  float smileCorner = max(roomateFaceC.y - 0.3, 0.0);
  vec2 corner = vec2(ax - hw * 1.02, p.y - (lineY + 0.012 * smileCorner));
  float tick = roomateCover(max(abs(corner.x + corner.y * 0.6) - thick * 0.35, abs(corner.y) - 0.012 * smileCorner - 0.001), px, 0.0006) * step(0.01, smileCorner);
  // The philtrum, from the nose down to the lip.
  float phil = roomateCover(max(abs(p.x) - thick * 0.32, max(p.y - noseBottom, upperY - p.y)), px, 0.0006);
  col = mix(col, lineCol, max(max(lips, tick), phil * 0.85) * mask);
  // A soft shade under the lower lip of an open mouth: the chin catching less light.
  float chin = roomateCover(max(abs(p.y - (lowerY - thick * 0.9)) - thick * 0.7, withinOpen + ow * 0.15), px, thick) * step(0.05, open);
  col = mix(col, col * 0.86, chin * 0.6 * mask);
  // The lower lip catches the light along its top: it is a lip, with a front to it.
  float lowerLit = roomateCover(max(abs(p.y - (lowerY - thick * 0.55)) - thick * 0.22, withinOpen + ow * 0.2), px, thick * 0.3) * step(0.08, open);
  col = mix(col, col * 1.16 + vec3(0.02, 0.0, 0.0), lowerLit * 0.5 * mask);
  // Drinking: the lips push out into a small ring round the rim, lit on top and shaded under
  // and at its sides, and each cheek beside them falls into a soft hollow.
  if (suck > 0.01) {
    float m = roomateFaceMouth.y;
    vec2 pq = p - vec2(0.0, my);
    vec2 pr = vec2(m * 0.5, m * 0.42);
    float ringD = roomateEllipse(pq, pr);
    float around = roomateCover(ringD - m * 0.08, px, m * 0.12) * (1.0 - roomateCover(ringD, px, m * 0.08));
    float pout = roomateCover(ringD, px, m * 0.08) * (1.0 - lips);
    float up = smoothstep(-pr.y, pr.y, pq.y);
    col = mix(col, col * 0.55, around * mix(1.0, 0.45, up) * suck * mask);
    col = mix(col, col * vec3(1.0, 0.82, 0.8) * mix(0.72, 1.22, up), pout * suck * mask);
    vec2 hollow = vec2(ax - m * 1.35, pq.y - m * 0.1 + (ax - m * 1.35) * 0.5);
    float hollowIn = roomateCover(roomateEllipse(hollow, vec2(m * 0.34, m * 0.75)), px, m * 0.3);
    col = mix(col, col * 0.5, hollowIn * suck * mask);
  }
  col = mix(col, ownMouth, roomateFaceFixed.w);
  rough = mix(rough, ownRough, roomateFaceFixed.w);
  // Tongue out at one corner: licking the lips.
  vec2 tc = p - vec2(-hw * 0.5, lineY - 0.01 * roomateFaceD.w);
  float tongueOut = roomateCover(roomateEllipse(tc, vec2(hw * 0.24, 0.016 * roomateFaceD.w + 0.0001)), px, 0.001) * step(0.02, roomateFaceD.w) * step(p.y, lineY + 0.002);
  col = mix(col, ${lin(tongueColour)} * (0.8 + 0.2 * smoothstep(-0.016, 0.0, tc.y)), tongueOut * mask);
  rough = mix(rough, 0.3, tongueOut);
  // Sauce: a bold glossy smear round the mouth and a run down the chin, big
  // enough to read from across the room, which is where the joke is seen.
  float sauceN = roomateNoise(p * 38.0 + 3.1) * 0.7 + roomateNoise(p * 110.0) * 0.3;
  float sauceZone = roomateCover(roomateEllipse(p - vec2(hw * 0.3, my - 0.014), vec2(hw * 1.75, roomateFaceMouth.y * 0.95)), px, 0.012);
  float sauceCore = roomateCover(roomateEllipse(p - vec2(hw * 0.55, my - 0.006), vec2(hw * 0.75, roomateFaceMouth.y * 0.45)), px, 0.006);
  vec2 drip = p - vec2(hw * 0.7, my - 0.05);
  float sauceDrip = roomateCover(roomateEllipse(drip, vec2(hw * 0.2, 0.045)), px, 0.004);
  float sauce = max(max(smoothstep(0.4, 0.48, sauceN + 0.3 * sauceZone) * sauceZone, sauceCore), sauceDrip) * roomateFaceE.z;
  col = mix(col, vec3(0.66, 0.06, 0.03), sauce * mask);
  rough = mix(rough, 0.22, sauce);
  // Crumbs: a few dry golden flakes under the lip and off to one side, lit
  // at the top edge and dark under it, so they sit on the fur.
  vec2 crumbAt = p - vec2(hw * 0.2, my - 0.036);
  float crumbZone = roomateCover(roomateEllipse(crumbAt, vec2(hw * 1.5, 0.05)), px, 0.014);
  float crumbN = roomateNoise(p * 58.0 + 7.7);
  float crumbLit = roomateNoise((p - vec2(0.0, 0.005)) * 58.0 + 7.7);
  float crumb = smoothstep(0.6, 0.66, crumbN + 0.08 * crumbZone) * crumbZone * roomateFaceG.w;
  float crumbShade = smoothstep(0.6, 0.66, crumbLit + 0.08 * crumbZone) * crumbZone * roomateFaceG.w;
  col = mix(col, col * 0.45, crumbShade * mask);
  col = mix(col, mix(vec3(0.55, 0.27, 0.06), vec3(0.93, 0.62, 0.22), smoothstep(0.62, 0.8, crumbN)), crumb * mask);
  rough = mix(rough, 0.85, crumb);

  // The lens, where there is one: blush, sweat and a peeking eye keep clear of its frame.
  float hasLens = step(0.001, roomateFaceLens.z);
  float lensTop = roomateFaceLens.y + roomateFaceLens.w;
  float lensBottom = roomateFaceLens.y - roomateFaceLens.w;

  // ---- Blush on the cheeks, below the frame line when he wears shades.
  float cheekY = roomateFaceMouth.z - 0.012;
  cheekY = mix(cheekY, min(cheekY, lensBottom - 0.04), hasLens);
  vec2 cheek = vec2(ax - (roomateFaceMouth.y + 0.055), p.y - cheekY);
  float blushA = roomateCover(roomateEllipse(cheek, vec2(0.05, 0.03)), px, 0.03);
  float hatch = smoothstep(0.55, 0.7, fract((cheek.x * 0.8 + cheek.y) * 90.0)) * step(cheek.y, 0.012) * step(-0.012, cheek.y) * step(abs(cheek.x), 0.03);
  col = mix(col, col * vec3(1.15, 0.62, 0.66) + vec3(0.08, 0.0, 0.01), clamp(blushA * 0.75 + hatch * 0.35, 0.0, 1.0) * roomateFaceE.x * mask);

  // ---- Eyes. Hidden behind mirrored shades, they show only when he peers over them.
  float peer = roomateFaceF.x * hasLens;
  if (roomateFaceStyle.x < 1.5 || peer > 0.01) {
    float lid = side > 0.0 ? roomateFaceA.x : roomateFaceA.y;
    vec2 er = roomateFaceEye.zw;
    // Peering, the eyes rise until they clear the top of the frame.
    float rise = peer * max(lensTop - roomateFaceEye.y + er.y * 0.8, 0.0);
    vec2 q = vec2(p.x - side * roomateFaceEye.x, p.y - roomateFaceEye.y - rise);
    float tinted = min(roomateFaceStyle.x, 1.0);
    float hidden = step(1.5, roomateFaceStyle.x);
    float overFrame = step(0.01, peer) * smoothstep(lensTop - 0.003, lensTop + 0.003, p.y);
    // On the lens and on the fur behind it, he had two pairs of eyes from above: the lens keeps them.${BEHIND_LENS}
    float eyeMask = mask * (1.0 - behindLens * (1.0 - overFrame));
    // Cover the painted eye: the mask fur, or the lens; over the frame it is always fur.
    // The lift is a blink's: it goes as the lid closes, so a lid held shut is the mask's own
    // colour. Lifted, a shut lid filled a round lens with a pale disc that read as an open eye.
    vec3 lidCol = ${LID_COLOUR.glsl};
    vec3 under = ${LID_COVER.glsl};
    // The cover hides the eye painted on the model, so it stays where that eye is when the drawn
    // one rises. Over the frame there is nothing to hide, only his own fur: a lid-coloured cover
    // there drew a pale ring round a peering eye on a dark mask (the Freeloader, 15 December).
    vec2 painted = vec2(q.x, q.y + rise);
    float cover = roomateCover(roomateEllipse(painted, er * vec2(1.32, 1.5)) + fur * 0.004, px, er.y * 0.2);
    // Behind the lens too: his skin came with an eye painted on it, which looked over his glasses once nothing was drawn there.
    col = mix(col, mix(under, roomateFaceLid, behindLens), cover * mask * (1.0 - overFrame));
    float wide = max(lid, 1.0);
    float ry = er.y * wide;
    float rx = er.x * (1.0 + (wide - 1.0) * 0.35);
    float xn = clamp(q.x / rx, -1.0, 1.0);
    float top = ry * sqrt(max(1.0 - xn * xn, 0.0));
    float inward = -side * xn;
    float upper = top - (1.0 - clamp(lid, 0.0, 1.0)) * 2.0 * top - roomateFaceA.z * ry * ${n(lidTilt)} * (inward + 0.3);
    float lower = -top + roomateFaceA.w * ry * ${n(squintLift)} * (1.0 - 0.45 * xn * xn);
    float open = max(max(q.y - upper, lower - q.y), roomateEllipse(q, vec2(rx, ry)));
    float shown = roomateCover(open, px, 0.0006);
    vec2 g = vec2(roomateFaceB.y * rx * 0.38, roomateFaceB.z * ry * 0.3);
    float ri = min(rx, ry) * 0.72;
    vec2 iq = q - g;
    float iris = roomateCover(length(iq) - ri, px, 0.0006);
    float pupil = roomateCover(length(iq) - ri * 0.5 * roomateFaceB.x, px, 0.0006);
    vec3 sclera = vec3(0.96, 0.95, 0.92) * (0.82 + 0.18 * smoothstep(upper, upper - ry * 0.6, q.y));
    vec3 eye = mix(sclera, roomateFaceIris * (0.75 + 0.5 * smoothstep(ri, 0.0, length(iq + vec2(0.0, ri * 0.3)))), iris);
    eye = mix(eye, vec3(0.03, 0.025, 0.025), pupil);
    eye *= 0.72 + 0.28 * smoothstep(upper - ry * 0.05, upper - ry * 0.45, q.y);
    // Sparkle (G.y): the catch-lights grow, and a four-point star twinkles in the upper one.
    float sparkle = roomateFaceG.y;
    float glint = roomateCover(length(iq - vec2(-ri * 0.32, ri * 0.38)) - ri * (0.24 + 0.1 * sparkle), px, 0.0004)
      + 0.6 * roomateCover(length(iq - vec2(ri * 0.3, -ri * 0.3)) - ri * (0.11 + 0.08 * sparkle), px, 0.0004);
    vec2 sq = abs(iq - vec2(-ri * 0.32, ri * 0.38));
    float star = min(max(sq.x - ri * 0.05, sq.y - ri * 0.55), max(sq.y - ri * 0.05, sq.x - ri * 0.55));
    star = min(star, (sq.x + sq.y) - ri * 0.2);
    glint += sparkle * (0.75 + 0.25 * sin(t * 5.0 + side)) * roomateCover(star, px, 0.0004);
    glint *= shown * iris;
    float show = mix(mix(1.0, roomateFaceStyle.y, tinted) * (1.0 - hidden), 1.0, overFrame);
    vec3 drawn = mix(under, eye, show);
    col = mix(col, drawn, shown * eyeMask);
    rough = mix(rough, 0.14, shown * eyeMask);
    roomateGlint += vec3(glint * (0.55 + 0.3 * sparkle) * show * eyeMask);
    // Tears (G.x): a wet line along the lower lid, then a drop running down the cheek.
    float tears = roomateFaceG.x * show;
    if (tears > 0.01) {
      float wet = roomateCover(max(abs(q.y - lower + ry * 0.04) - ry * 0.1, abs(q.x) - rx * 0.9), px, 0.0006);
      float fall = fract(t * 0.55 + side * 0.27);
      vec2 dq = q - vec2(side * rx * 0.55, -ry * (1.15 + 2.2 * fall * tears));
      float trail = max(abs(dq.x) - rx * 0.06 * tears, max(dq.y, -dq.y - ry * 1.8 * fall * tears));
      float bead = length(dq * vec2(1.0, 0.8)) - rx * 0.16 * (0.6 + 0.4 * tears);
      float tearA = max(wet * smoothstep(0.0, 0.4, tears), roomateCover(min(bead, trail), px, 0.0006) * smoothstep(0.25, 0.7, tears));
      col = mix(col, mix(col, vec3(0.7, 0.88, 1.0), 0.75), tearA * eyeMask);
      rough = mix(rough, 0.06, tearA);
      roomateGlint += vec3(tearA * eyeMask * 0.12);
    }
    // The lash line along the upper lid, flicked out at the outer corner.
    float lash = max(abs(q.y - upper) - ry * 0.12, abs(q.x) - rx * 1.04);
    float wing = max(abs(q.y - (upper * 0.3 + ry * 0.05) + (side * q.x - rx) * 0.35) - ry * 0.07, max(rx * 0.95 - side * q.x, side * q.x - rx * 1.3));
    float lashA = roomateCover(min(lash, wing), px, 0.0006) * step(-ry * 0.95, q.y + ry);
    float lashShow = mix(mix(1.0, roomateFaceStyle.y + 0.2, tinted) * (1.0 - hidden), 1.0, overFrame);
    // A shade off the lid it runs along: darker, or lighter where the mask is too dark to go darker.
    vec3 lashCol = ${LASH_COLOUR.glsl};
    col = mix(col, mix(lashCol, under, 0.25 * tinted * (1.0 - overFrame)), lashA * eyeMask * lashShow);
    // Lashes (style.z 2): three strokes flicked up and out from the outer half of the lid.
    if (roomateFaceStyle.z > 1.5) {
      float lashes = 1e3;
      for (int i = 0; i < 3; i++) {
        float t = 0.42 + 0.27 * float(i);
        float lx = side * rx * t;
        float ly = ry * sqrt(max(1.0 - t * t, 0.0));
        ly = ly - (1.0 - clamp(lid, 0.0, 1.0)) * 2.0 * ly;
        vec2 a = vec2(lx, ly);
        vec2 dir = normalize(vec2(side * (0.35 + 0.5 * t), 1.0));
        vec2 rel = q - a;
        float along = clamp(dot(rel, dir), 0.0, ry * (0.34 + 0.12 * t));
        lashes = min(lashes, length(rel - dir * along) - ry * (0.075 - 0.03 * along / ry));
      }
      col = mix(col, vec3(0.05, 0.04, 0.04), roomateCover(lashes, px, 0.0006) * eyeMask * lashShow);
    }
  }

  // ---- Brows: soft fur strokes, thick at the inner end.
  {
    float L = roomateFaceBrow.z;
    float xb = ax - roomateFaceBrow.x;
    float tb = clamp(xb / (L * 0.5), -1.0, 1.0);
    float move = roomateFaceF.y;
    float yc = roomateFaceBrow.y + roomateFaceB.w * roomateFaceEye.w * ${n(browLift)} * move
      - roomateFaceC.x * roomateFaceEye.w * ${n(browTilt)} * move * tb
      + roomateFaceEye.w * 0.22 * (1.0 - tb * tb);
    // Pressed down hard, a brow comes to rest on the top of the frame with its slant kept: never drawn over the lens.
    float slant = abs(roomateFaceC.x * roomateFaceEye.w * ${n(browTilt)} * move);
    float lowest = roomateFaceBrow.y + roomateFaceB.w * roomateFaceEye.w * ${n(browLift)} * move - slant;
    float rest = min(lensTop + roomateFaceBrow.w * 0.5, roomateFaceBrow.y - roomateFaceBrow.w * 0.3);
    yc += max(rest - lowest, 0.0) * hasLens;
    float w = roomateFaceBrow.w * (1.0 - 0.4 * (tb + 1.0) * 0.5) * (0.6 + 0.4 * sqrt(max(1.0 - tb * tb, 0.0)));
    float d = max(abs(p.y - yc) - w * 0.5, abs(xb) - L * 0.5) + fur * 0.005;
    // Behind shades the brow is bigger, so its edge is softer: fur, not paint.
    float browSoft = max(0.0012, w * roomateFaceF.z);
    // On a hat there is no brow: a raised one goes up under the brim.
    float onHat = 0.0;
    #ifdef USE_MAP
    if (dot(roomateFaceFixed.rgb, vec3(1.0)) > 0.5) {
      vec3 cloth = texture2D(map, vMapUv).rgb;
      cloth /= max(dot(cloth, vec3(1.0)), 0.001);
      onHat = 1.0 - smoothstep(${n(hatNear)}, ${n(hatFar)}, distance(cloth, roomateFaceFixed.rgb));
    }
    #endif
    float brow = roomateCover(d, px, browSoft) * (1.0 - onHat);
    // Always his own colour. Where the fur under it is as dark, the shape
    // carries it and its value moves one small step off the fur, never to a
    // pale patch: the Boss is deep brown all over, brows too.
    const vec3 lum = vec3(0.299, 0.587, 0.114);
    float under = dot(col, lum);
    float own = dot(roomateFaceBrowColour, lum);
    float seenUnder = sqrt(max(under, 0.0));
    float seenOwn = sqrt(max(own, 0.0001));
    float side = seenOwn <= seenUnder && seenUnder > ${n(browStep * 2)} ? -1.0 : 1.0;
    float apart = seenUnder + side * max(side * (seenOwn - seenUnder), ${n(browStep)});
    vec3 bc = roomateFaceBrowColour * (apart * apart) / max(own, 0.0001);
    bc *= 0.88 + 0.24 * roomateNoise(p * 220.0);
    // A soft edge in the other tone, so the stroke reads at any size.
    float edge = roomateCover(d - w * 0.28, px, browSoft) * (1.0 - brow) * (1.0 - roomateFaceF.z) * (1.0 - onHat);
    vec3 edgeCol = mix(col, under > 0.45 ? ${rgb(browLight)} : ${rgb(browDark)}, 0.35);
    col = mix(col, edgeCol, edge * mask);
    col = mix(col, bc, brow * mask);
  }

  // ---- A bead of sweat at the right temple: outside the frame when he wears shades.
  {
    vec2 temple = vec2(roomateFaceBrow.x + roomateFaceBrow.z * 0.55 + 0.02, roomateFaceBrow.y - 0.015);
    temple = mix(temple, vec2(roomateFaceLens.x + roomateFaceLens.z + 0.01, lensTop + 0.035), hasLens);
    // It wells up, runs slowly down the temple and is gone before it starts again.
    float run = fract(t * 0.14);
    float wet = smoothstep(0.0, 0.18, run) * (1.0 - smoothstep(0.8, 1.0, run));
    vec2 s = p - vec2(temple.x, temple.y + 0.012 - 0.04 * run * run);
    const float r = 0.011;
    // Round below, drawn up to a point above.
    float k = clamp(s.y / (r * 2.4), 0.0, 1.0);
    float drop = s.y < 0.0 ? length(s) - r : abs(s.x) - r * pow(1.0 - k * k, 1.5);
    // Too small on screen to read as water, it is left out: from afar it was a white chip.
    float near = 1.0 - smoothstep(0.18, 0.4, px / r);
    float sw = roomateCover(drop, px, r * 0.18) * step(0.0, p.x) * roomateFaceE.y * wet * near;
    // Water: the fur shows through, darker under the top and lit along the bottom, where the light comes out.
    float low = smoothstep(r * 0.9, -r, s.y);
    float bottomRim = smoothstep(-r * 0.45, 0.0, drop) * low;
    vec3 water = col * mix(0.72, 1.12, low) + vec3(0.03, 0.045, 0.055) * low + vec3(0.16, 0.19, 0.21) * bottomRim;
    col = mix(col, water, sw * mask);
    rough = mix(rough, 0.06, sw);
    roomateGlint += vec3(sw * mask * roomateCover(length(s - vec2(-r * 0.35, r * 0.25)) - r * 0.2, px, r * 0.1) * 0.55);
  }

  float changed = max(erase, step(0.004, distance(col, diffuseColor.rgb)));
  metalnessFactor *= 1.0 - changed;
  diffuseColor.rgb = col;
  roughnessFactor = rough;
}
`;

export const FACE_EMISSIVE = /* glsl */ `
totalEmissiveRadiance += roomateGlint;
`;
