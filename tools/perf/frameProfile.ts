/**
 * Reads a Chromium CPU profile into milliseconds of script per frame.
 *
 * `scriptMs` leaves out idle time and the browser's own native work, so it
 * is the JavaScript a frame asks for and nothing about how fast this machine
 * draws. Pure, so it is tested on its own.
 */

interface ProfileNode {
  readonly id: number;
  readonly callFrame: {
    readonly functionName: string;
    readonly url: string;
    readonly lineNumber: number;
  };
  readonly children?: readonly number[];
}

export interface CpuProfile {
  readonly nodes: readonly ProfileNode[];
  readonly samples: readonly number[];
  readonly timeDeltas: readonly number[];
}

export interface ProfileRow {
  readonly where: string;
  /** Per frame, everything it called included. */
  readonly totalMs: number;
  readonly selfMs: number;
}

/** What the profiler calls time that is not script. */
const NOT_SCRIPT = new Set(['(idle)', '(program)', '(root)']);

const round = (value: number): number => Math.round(value * 100) / 100;

/** `CityLife.tsx:201 (anonymous)`: the file, not the server it came from. */
export function placeOf(node: ProfileNode): string {
  const { functionName, url, lineNumber } = node.callFrame;
  const file = url.split('?')[0]?.split('/').pop() ?? '';
  return `${file}:${lineNumber + 1} ${functionName || '(anonymous)'}`;
}

export function summariseProfile(
  profile: CpuProfile,
  frames: number,
  top = 45,
): { readonly scriptMs: number; readonly rows: readonly ProfileRow[] } {
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  const parent = new Map<number, number>();
  for (const node of profile.nodes)
    for (const child of node.children ?? []) parent.set(child, node.id);

  const selfById = new Map<number, number>();
  profile.samples.forEach((id, index) => {
    selfById.set(id, (selfById.get(id) ?? 0) + (profile.timeDeltas[index] ?? 0) / 1000);
  });

  let script = 0;
  const self = new Map<string, number>();
  const total = new Map<string, number>();
  for (const [id, ms] of selfById) {
    const node = byId.get(id);
    if (node === undefined || NOT_SCRIPT.has(node.callFrame.functionName)) continue;
    script += ms;
    const where = placeOf(node);
    self.set(where, (self.get(where) ?? 0) + ms);
    /* A function that calls itself is counted once for each sample. */
    const seen = new Set<string>();
    for (let at: number | undefined = id; at !== undefined; at = parent.get(at)) {
      const up = byId.get(at);
      if (up === undefined || NOT_SCRIPT.has(up.callFrame.functionName)) continue;
      const name = placeOf(up);
      if (seen.has(name)) continue;
      seen.add(name);
      total.set(name, (total.get(name) ?? 0) + ms);
    }
  }
  return {
    scriptMs: round(script / frames),
    rows: [...total]
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([where, ms]) => ({
        where,
        totalMs: round(ms / frames),
        selfMs: round((self.get(where) ?? 0) / frames),
      })),
  };
}

export interface Spread {
  readonly low: number;
  readonly middle: number;
  readonly high: number;
}

/** The least, the median and the most of a run of frames; all zero for none. */
export function spreadOf(values: readonly number[]): Spread {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (i: number): number => Math.round(sorted[i] ?? 0);
  return { low: at(0), middle: at(sorted.length >> 1), high: at(sorted.length - 1) };
}
