/**
 * Where the sun's shadow camera stands so its map covers the ground round
 * the player and nothing else (`HIGH-GEN-UPGRADE` item 2: a fitted frustum).
 *
 * The box is `half` metres either side of the focus, at the tier's map size,
 * and its centre is snapped to whole shadow texels measured across the sun's
 * own view, so walking does not make every shadow edge crawl. Pure.
 */

type Vec3 = readonly [number, number, number];

export interface ShadowFit {
  /** Where the light looks at, and where it stands. */
  readonly target: Vec3;
  readonly position: Vec3;
  /** Half the side of the orthographic box, in metres. */
  readonly half: number;
  /** How far the box reaches along the sun's line, near and far. */
  readonly near: number;
  readonly far: number;
}

const normalise = (v: Vec3): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * @param focus what the shadows must cover (the player, the camera target)
 * @param toSun any vector pointing at the sun
 * @param reach half the side of the covered square, in metres
 * @param mapSize the shadow map's edge, in texels
 * @param step how far the focus moves before the box does, in metres; the box is half that wider
 */
export function fitShadow(
  focus: Vec3,
  toSun: Vec3,
  reach: number,
  mapSize: number,
  step = 0,
): ShadowFit {
  const half = reach + step / 2;
  const sun = normalise(toSun);
  const up: Vec3 = Math.abs(sun[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0];
  const right = normalise(cross(up, sun));
  const top = cross(sun, right);
  const texel = (half * 2) / mapSize;
  const unit = texel * Math.max(1, Math.floor(step / texel));
  const snap = (v: number): number => Math.round(v / unit) * unit;
  // Snapped in the light's own plane; its depth along the sun only where the box is held.
  const u = snap(dot(focus, right));
  const v = snap(dot(focus, top));
  const w = step > 0 ? snap(dot(focus, sun)) : dot(focus, sun);
  const target: Vec3 = [
    right[0] * u + top[0] * v + sun[0] * w,
    right[1] * u + top[1] * v + sun[1] * w,
    right[2] * u + top[2] * v + sun[2] * w,
  ];
  const distance = half * 3;
  return {
    target,
    position: [
      target[0] + sun[0] * distance,
      target[1] + sun[1] * distance,
      target[2] + sun[2] * distance,
    ],
    half,
    near: 0.5,
    far: distance + half * 2,
  };
}
