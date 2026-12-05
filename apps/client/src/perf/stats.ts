/**
 * The numbers the debug overlay shows.
 *
 * A plain mutable record rather than React state: it is written every frame
 * and read a few times a second, and neither should cause a render.
 */

export interface PerfStats {
  fps: number;
  /** Device pixel ratio the renderer is currently using. */
  dpr: number;
  drawCalls: number;
  triangles: number;
  /** Frames the renderer skipped because the tab was hidden. */
  paused: boolean;
  /** Where the local raccoon is standing, in metres. */
  x: number;
  z: number;
}

export const perfStats: PerfStats = {
  fps: 0,
  dpr: 1,
  drawCalls: 0,
  triangles: 0,
  paused: false,
  x: 0,
  z: 0,
};

/** `?debug=1` and nothing else. The overlay never appears without it. */
export function debugEnabled(search: string = window.location.search): boolean {
  return new URLSearchParams(search).get('debug') === '1';
}
