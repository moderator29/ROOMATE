/** The little matrix arithmetic the fitting needs: column-major 4x4, as glTF stores them. */

export type Mat4 = Float32Array | Float64Array | number[];

export function multiply(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const out = new Float64Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += (a[k * 4 + r] ?? 0) * (b[c * 4 + k] ?? 0);
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

/** Inverse of an affine matrix (the last row is 0 0 0 1, as every bind matrix is). */
export function invertAffine(m: ArrayLike<number>): Float64Array {
  const a = m[0] ?? 0,
    b = m[4] ?? 0,
    c = m[8] ?? 0;
  const d = m[1] ?? 0,
    e = m[5] ?? 0,
    f = m[9] ?? 0;
  const g = m[2] ?? 0,
    h = m[6] ?? 0,
    i = m[10] ?? 0;
  const tx = m[12] ?? 0,
    ty = m[13] ?? 0,
    tz = m[14] ?? 0;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const s = 1 / det;
  const out = new Float64Array(16);
  out[0] = (e * i - f * h) * s;
  out[4] = (c * h - b * i) * s;
  out[8] = (b * f - c * e) * s;
  out[1] = (f * g - d * i) * s;
  out[5] = (a * i - c * g) * s;
  out[9] = (c * d - a * f) * s;
  out[2] = (d * h - e * g) * s;
  out[6] = (b * g - a * h) * s;
  out[10] = (a * e - b * d) * s;
  out[12] = -(out[0] * tx + out[4] * ty + out[8] * tz);
  out[13] = -(out[1] * tx + out[5] * ty + out[9] * tz);
  out[14] = -(out[2] * tx + out[6] * ty + out[10] * tz);
  out[15] = 1;
  return out;
}

export function slice16(all: ArrayLike<number>, joint: number): Float64Array {
  const out = new Float64Array(16);
  for (let k = 0; k < 16; k += 1) out[k] = all[joint * 16 + k] ?? 0;
  return out;
}
