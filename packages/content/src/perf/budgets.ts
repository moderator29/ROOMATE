/**
 * What a scene is allowed to cost, per device tier, and what the first load
 * may weigh.
 *
 * The budget harness (`pnpm perf:budgets`, `tools/perf/`) measures every
 * named scene headless and checks it against these numbers; every lane's
 * hand-back gate reads the result in `docs/perf/BUDGETS.md`. They live here
 * rather than in the harness because a budget is a product decision
 * (CLAUDE.md §8): raising one is a dated line in `docs/DECISIONS.md`, not an
 * edit to a script.
 *
 * Where each number comes from:
 * - `docs/BUILD_SPEC.md` "Performance budgets": 8 MB first load, 450 KB of
 *   initial gzipped script, a 300 MB script heap on a phone.
 * - `docs/RESEARCH.md` "Budgets to keep while doing this": texture memory
 *   under 150 MB on mid phones; a street of 150,000 to 250,000 triangles on
 *   mid within 45 m.
 * - `docs/design/NIGHTLIFE.md`: a quarter under 140 draw calls, a club
 *   interior under 120.
 * The high-gen look raised the 40-call street of `docs/FEEL.md`; the 19:40
 * ruling of 14 December says the draw-call budget is re-measured per tier,
 * not assumed, and this table is that measurement's yardstick.
 */

/** The three device tiers of `docs/RESEARCH.md` "Device quality tiers". */
export type DeviceTier = 'low' | 'mid' | 'high';

/** A street, plaza or square out of doors, or a room inside a building. */
export type SceneKind = 'outdoor' | 'interior';

export interface SceneBudget {
  /** WebGL draw calls in one frame, every pass included (shadows, post). */
  readonly drawCalls: number;
  /** Triangles submitted in one frame, every pass included. */
  readonly triangles: number;
  /** Estimated GPU bytes held by textures, shadow maps and render targets, in MB. */
  readonly textureMB: number;
  /** Estimated GPU bytes held by vertex and index buffers, in MB. */
  readonly geometryMB: number;
  /** The page's script heap, in MB. */
  readonly heapMB: number;
}

export const SCENE_BUDGETS: Readonly<Record<DeviceTier, Readonly<Record<SceneKind, SceneBudget>>>> =
  {
    low: {
      outdoor: { drawCalls: 90, triangles: 150_000, textureMB: 64, geometryMB: 32, heapMB: 200 },
      interior: { drawCalls: 80, triangles: 120_000, textureMB: 48, geometryMB: 24, heapMB: 200 },
    },
    mid: {
      outdoor: { drawCalls: 150, triangles: 300_000, textureMB: 150, geometryMB: 64, heapMB: 300 },
      interior: { drawCalls: 120, triangles: 220_000, textureMB: 110, geometryMB: 48, heapMB: 300 },
    },
    high: {
      outdoor: { drawCalls: 300, triangles: 700_000, textureMB: 320, geometryMB: 128, heapMB: 450 },
      interior: { drawCalls: 220, triangles: 450_000, textureMB: 220, geometryMB: 96, heapMB: 450 },
    },
  };

/**
 * What any room may cost on a phone held upright, from where you arrive in
 * it, shadows and all, at the graphics a new player has. Held by
 * `pnpm perf:rooms`. The airport stood at 938,000 triangles the day this was
 * written, for cars and trees nobody in it could see.
 */
export const ROOM_BUDGET = { drawCalls: 200, triangles: 300_000 } as const;

/**
 * Which Settings graphics choice stands for each tier when the harness pins
 * one. Until Lane 23's tier switch lands, the setting moves only the pixel
 * ratio, so the three tiers draw the same scene and differ in fill cost.
 */
export const TIER_QUALITY: Readonly<Record<DeviceTier, 'low' | 'medium' | 'high'>> = {
  low: 'low',
  mid: 'medium',
  high: 'high',
};

/** The tier every hand-back gate is checked at. */
export const GATE_TIER: DeviceTier = 'mid';

/**
 * Main-thread script time per frame on the measuring machine, in ms, above
 * which the report flags a scene. A warning, never a failure: the machine
 * renders in software and is shared, so this number is only comparable with
 * itself, run to run. It is not a frame rate and must never be quoted as one.
 */
export const MAIN_THREAD_WARN_MS = 12;

export const FIRST_LOAD_BUDGET = {
  /** Every byte a cold first session downloads, as served (CLAUDE.md §9). */
  totalBytes: 8_000_000,
  /** Script needed for the first screen, compressed (`docs/BUILD_SPEC.md`). */
  initialScriptBytes: 450_000,
  /**
   * What arrives after the player can play (the late roommates, the flat's
   * dressing), as served. Kept apart from the first load but never hidden:
   * it has its own line in `docs/perf/BUDGETS.md` and fails when over.
   */
  lateBytes: 4_000_000,
} as const;

/**
 * The most script each step of opening the game may need, everything it
 * imports included, as served (brotli). Set just above where they stood on
 * 22 December, so that a place or a screen imported outright instead of
 * lazily fails `pnpm perf:chunks` on the branch that did it. They only go
 * down: `docs/perf/LOADING-RULES.md`.
 */
export const SCRIPT_BUDGETS = {
  /** The landing, before Play is pressed. */
  main: 110_000,
  /** The game's shell: boot, title, routing. */
  App: 580_000,
  /** The flat, up to standing in it. */
  FlatScreen: 1_500_000,
} as const;

/**
 * The moment the first load ends: the player's raccoon has loaded and the
 * flat has drawn it (`apps/client/src/perf/playerFirst.ts`). A standard
 * `performance.mark`, so the production build carries no debug global.
 */
export const FIRST_PLAYABLE_MARK = 'roomate:first-playable';

/**
 * How long after the mark a request still counts as first load: the frame's
 * own last textures, not what the game deliberately holds back (those wait
 * for an idle moment and several seconds, `perf/arriveLate.ts`).
 */
export const FIRST_PLAYABLE_SETTLE_MS = 1_000;
