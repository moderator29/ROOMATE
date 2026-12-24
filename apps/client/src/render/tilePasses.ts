/**
 * The post stack's passes, drawn the way a phone's graphics chip wants them.
 *
 * A phone draws a picture in tiles kept on the chip. Whatever is in the
 * picture before is read in from memory unless it is cleared first, and
 * whatever is in it after is written out unless it is let go of. The scene's
 * own picture is the big one: four samples a point, colour and depth. Left as
 * the library has it, that picture went to memory and back twice a frame:
 *
 * - it was cleared, then left for the shadow map, then come back to. Here it
 *   is cleared on coming back (`clearedAsDrawn`);
 * - its depth was read down to one sample for nobody (`keepNoDepth`).
 *
 * The samples themselves are still written out once: three lets go of them
 * only in browsers it trusts to, and phones' are not among them.
 *
 * What is drawn is the same to the last point.
 */

import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import { type EffectComposer, EffectPass, RenderPass } from 'postprocessing';

/** Has three clear each picture as it starts to draw into it, after the shadow maps. */
function clearedAsDrawn(renderer: WebGLRenderer, draw: () => void): void {
  const before = renderer.autoClear;
  renderer.autoClear = true;
  try {
    draw();
  } finally {
    renderer.autoClear = before;
  }
}

/** The scene, cleared once its shadows are drawn and not before. */
export class ScenePass extends RenderPass {
  constructor(...args: ConstructorParameters<typeof RenderPass>) {
    super(...args);
    this.clearPass.enabled = false;
  }

  override render(...args: Parameters<RenderPass['render']>): void {
    clearedAsDrawn(args[0], () => {
      super.render(...args);
    });
  }
}

/** The effects, each of whose pictures is covered whole every frame, so nothing of the last is read. */
export class FreshEffectPass extends EffectPass {
  override render(...args: Parameters<EffectPass['render']>): void {
    clearedAsDrawn(args[0], () => {
      super.render(...args);
    });
  }
}

type DepthKept = Pick<WebGLRenderTarget, 'resolveDepthBuffer' | 'storeMultisampledDepthBuffer'>;

/**
 * Lets go of the scene's depth. The samples are never wanted again; read down
 * to one, they are wanted by a pass that asks for the depth: occlusion, or a
 * physical sky. Call it once every pass is in.
 */
export function keepNoDepth(composer: EffectComposer): void {
  const read = composer.passes.some((pass) => pass.needsDepthTexture);
  const buffers: readonly DepthKept[] = [composer.inputBuffer, composer.outputBuffer];
  for (const buffer of buffers) {
    buffer.resolveDepthBuffer = read;
    buffer.storeMultisampledDepthBuffer = false;
  }
}
