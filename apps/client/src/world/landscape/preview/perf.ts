/**
 * The harness's draw-call and triangle read-out, for the shot script: what
 * the renderer was asked for in the last frame. Never a frame rate.
 */

import type { WebGLRenderer } from 'three';

declare global {
  interface Window {
    __landscapePerf?: () => { readonly drawCalls: number; readonly triangles: number };
  }
}

export function registerPerf(gl: WebGLRenderer): void {
  window.__landscapePerf = () => ({
    drawCalls: gl.info.render.calls,
    triangles: gl.info.render.triangles,
  });
}
