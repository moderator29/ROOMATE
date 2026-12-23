/**
 * Edges won back where the picture is drawn with fewer points than the
 * screen has.
 *
 * It is part of the one pass that finishes the picture, not a pass more: four
 * reads of the neighbours, and the point is moved away from their average. It
 * is held between the darkest and the lightest of them, so an edge gets
 * steeper and never grows a pale line beside it.
 */

import { Uniform } from 'three';
import { Effect } from 'postprocessing';
import { POST_FX } from '@roomate/content';

const FRAGMENT = /* glsl */ `
uniform float amount;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 up = texture2D(inputBuffer, uv + vec2(0.0, texelSize.y)).rgb;
  vec3 down = texture2D(inputBuffer, uv - vec2(0.0, texelSize.y)).rgb;
  vec3 left = texture2D(inputBuffer, uv - vec2(texelSize.x, 0.0)).rgb;
  vec3 right = texture2D(inputBuffer, uv + vec2(texelSize.x, 0.0)).rgb;
  vec3 low = min(inputColor.rgb, min(min(up, down), min(left, right)));
  vec3 high = max(inputColor.rgb, max(max(up, down), max(left, right)));
  vec3 away = inputColor.rgb - (up + down + left + right) * 0.25;
  outputColor = vec4(clamp(inputColor.rgb + away * amount, low, high), inputColor.a);
}`;

/** How much, for a picture drawn at `ratio` on a screen of `device` points: none where nothing was given up. */
export function crispness(ratio: number, device: number): number {
  const wanted = Math.min(device, POST_FX.crispFullRatio);
  if (ratio >= wanted) return 0;
  return POST_FX.crispness * Math.min(1, (wanted - ratio) / POST_FX.crispOver);
}

export class CrispEffect extends Effect {
  private readonly amount: Uniform<number>;

  constructor() {
    const amount = new Uniform(0);
    super('CrispEffect', FRAGMENT, {
      uniforms: new Map([['amount', amount]]),
    });
    this.amount = amount;
  }

  /** Read each frame: a new ratio needs no new shader. */
  setFor(ratio: number, device: number): void {
    this.amount.value = crispness(ratio, device);
  }
}
