import { describe, expect, it } from 'vitest';
import { FIRST_LOAD_BUDGET, SCENE_BUDGETS } from '../../packages/content/src/perf/budgets.ts';
import {
  checkScene,
  compressible,
  judgeFirstLoad,
  judgeScene,
  kindOf,
  renderBudgets,
  splitAtCutoff,
  type FirstLoadFile,
  type TimedFile,
  type MeasuredScene,
  type SceneResult,
} from './report.ts';
import {
  SHOWROOM_BUDGET,
  TRAFFIC_BUDGET,
  VEHICLE_BUDGETS,
  VEHICLE_TIER,
} from '../../packages/content/src/perf/vehicleBudgets.ts';
import { PERF_SCENES } from './scenes.ts';

const QUIET: MeasuredScene = {
  drawCalls: 30,
  triangles: 50_000,
  passes: 1,
  textureBytes: 10_000_000,
  shadowMapBytes: 0,
  textures: 4,
  geometryBytes: 2_000_000,
  geometries: 10,
  materials: 8,
  meshes: 12,
  instancedMeshes: 2,
  instances: 40,
  skinnedMeshes: 1,
  lights: 2,
  shadowLights: 0,
  gpuTextures: 6,
  gpuGeometries: 10,
  programs: 5,
  framebufferBytes: 2_000_000,
  pixelRatio: 1,
  heapBytes: 100_000_000,
  mainThreadMsMean: 4,
  mainThreadMsP95: 6,
  frames: 30,
};

function result(measured: MeasuredScene | null, errors: readonly string[] = []): SceneResult {
  return {
    id: 'street-day',
    label: 'Street',
    kind: 'outdoor',
    tier: 'mid',
    measured,
    failure: measured === null ? 'no canvas' : null,
    errors,
  };
}

describe('the scene budget check', () => {
  it('passes a scene inside every budget', () => {
    expect(judgeScene(result(QUIET)).pass).toBe(true);
  });

  it('fails a scene one draw call over, and names the metric', () => {
    const over = { ...QUIET, drawCalls: SCENE_BUDGETS.mid.outdoor.drawCalls + 1 };
    const failed = checkScene(over, SCENE_BUDGETS.mid.outdoor).filter((check) => !check.pass);
    expect(failed.map((check) => check.metric)).toEqual(['drawCalls']);
    expect(judgeScene(result(over)).pass).toBe(false);
  });

  it('counts shadow maps as texture memory', () => {
    const shadows = { ...QUIET, shadowMapBytes: SCENE_BUDGETS.mid.outdoor.textureMB * 1_000_000 };
    expect(judgeScene(result(shadows)).checks.find((c) => c.metric === 'textureMB')?.pass).toBe(
      false,
    );
  });

  it('fails a scene that raised a console error, however cheap', () => {
    expect(judgeScene(result(QUIET, ['boom'])).pass).toBe(false);
  });

  it('fails a scene that never came up', () => {
    expect(judgeScene(result(null)).pass).toBe(false);
  });

  it('flags slow main-thread time without failing on it', () => {
    const slow = judgeScene(result({ ...QUIET, mainThreadMsMean: 500 }));
    expect(slow.mainThreadWarning).toBe(true);
    expect(slow.pass).toBe(true);
  });
});

describe('the first-load check', () => {
  const load = (bytes: number): FirstLoadFile => ({
    measuredAt: 'now',
    viewport: '844x390',
    steps: [
      {
        name: 'Title',
        description: '',
        files: [
          {
            url: 'http://x/assets/main.js',
            wireBytes: 300_000,
            servedBytes: 100_000,
            kind: 'script',
          },
          { url: 'http://x/a.glb', wireBytes: bytes, servedBytes: bytes, kind: 'model' },
        ],
      },
      {
        name: 'Flat',
        description: '',
        files: [
          {
            url: 'http://x/assets/game.js',
            wireBytes: 900_000,
            servedBytes: 300_000,
            kind: 'script',
          },
        ],
      },
    ],
  });

  it('holds the total as served against 8 MB', () => {
    expect(judgeFirstLoad(load(1_000_000)).pass).toBe(true);
    expect(judgeFirstLoad(load(FIRST_LOAD_BUDGET.totalBytes)).pass).toBe(false);
  });

  it('ends the first load at the playable mark, not when the network goes quiet', () => {
    // The old race: the step waited for the network to go quiet, so a roommate
    // asked for 13 s after the player was in was counted on a slow run and
    // missed on a fast one. The cutoff is now when a file was asked for.
    const cutoff = 10_000;
    const files: TimedFile[] = [
      { url: 'http://x/flat.js', wireBytes: 9, servedBytes: 9, kind: 'script', requestedAt: 2_000 },
      // Asked for before the cutoff and finished after it: still first load.
      {
        url: 'http://x/floor.webp',
        wireBytes: 5,
        servedBytes: 5,
        kind: 'image',
        requestedAt: 9_900,
      },
      // Asked for after: late, however soon it finished.
      {
        url: 'http://x/assets/raccoon/bosslady.glb',
        wireBytes: 624_000,
        servedBytes: 624_000,
        kind: 'model',
        requestedAt: 23_000,
      },
    ];
    const { first, late } = splitAtCutoff(files, cutoff);
    expect(first.map((file) => file.url)).toEqual(['http://x/flat.js', 'http://x/floor.webp']);
    expect(late.map((file) => file.url)).toEqual(['http://x/assets/raccoon/bosslady.glb']);
    expect(late[0]).not.toHaveProperty('requestedAt');
  });

  it('holds what arrives late to its own budget, apart from the first load', () => {
    const lateFile = (bytes: number): FirstLoadFile => ({
      ...load(1_000_000),
      late: {
        name: 'Arrives late',
        description: '',
        files: [{ url: 'http://x/late.glb', wireBytes: bytes, servedBytes: bytes, kind: 'model' }],
      },
    });
    const small = judgeFirstLoad(lateFile(600_000));
    expect(small.totalServedBytes).toBe(judgeFirstLoad(load(1_000_000)).totalServedBytes);
    expect(small.lateServedBytes).toBe(600_000);
    expect(small.pass && small.latePass).toBe(true);
    const big = judgeFirstLoad(lateFile(FIRST_LOAD_BUDGET.lateBytes + 1));
    expect(big.pass).toBe(true);
    expect(big.latePass).toBe(false);
    expect(renderBudgets(null, lateFile(600_000))).toContain('arrives late');
  });

  it('counts only the first step as the first screen’s script', () => {
    expect(judgeFirstLoad(load(0)).initialScriptBytes).toBe(100_000);
  });

  it('knows what a host compresses and what it sends as it is', () => {
    expect(kindOf('http://x/assets/a.js', 'application/javascript')).toBe('script');
    expect(kindOf('http://x/assets/raccoon/boss.glb', 'model/gltf-binary')).toBe('model');
    expect(kindOf('http://x/fonts/a.woff2', 'font/woff2')).toBe('font');
    expect(compressible('http://x/assets/a.js', 'script')).toBe(true);
    expect(compressible('http://x/manifest.webmanifest', 'other')).toBe(true);
    expect(compressible('http://x/assets/raccoon/boss.glb', 'model')).toBe(false);
  });
});

describe('the scene list', () => {
  it('has unique ids and a CI set to run on every push', () => {
    const ids = PERF_SCENES.map((scene) => scene.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PERF_SCENES.some((scene) => scene.ci)).toBe(true);
  });

  it('never passes debug in a query: the harness adds it', () => {
    expect(PERF_SCENES.every((scene) => !scene.query.includes('debug'))).toBe(true);
  });
});

describe('BUDGETS.md', () => {
  it('says plainly that no frame rate is measured, and shows an over-budget row', () => {
    const page = renderBudgets(
      {
        measuredAt: 'now',
        viewport: '844x390',
        server: 'test',
        scenes: [result({ ...QUIET, triangles: 10_000_000 })],
      },
      null,
    );
    expect(page).toContain('No frame rate is measured or claimed');
    expect(page).toContain('**OVER**');
    expect(page).toContain('Not measured yet: run `pnpm perf:first-load`');
  });
});

describe('the vehicle budgets', () => {
  it('get cheaper with every level, for every class', () => {
    for (const budget of Object.values(VEHICLE_BUDGETS)) {
      const { hero, lod0, lod1, lod2 } = budget.levels;
      expect(hero.triangles).toBeGreaterThan(lod0.triangles);
      expect(lod0.triangles).toBeGreaterThan(lod1.triangles);
      expect(lod1.triangles).toBeGreaterThan(lod2.triangles);
      expect(lod2.materials).toBe(1);
    }
  });

  it('fit two hero cars in the showroom with room to spare', () => {
    expect(SHOWROOM_BUDGET.heroes * VEHICLE_BUDGETS.car.levels.hero.triangles).toBeLessThan(
      SHOWROOM_BUDGET.triangles,
    );
  });

  it('let the mid tier draw its most-detailed cars inside the traffic budget', () => {
    const { maxAtLevel } = VEHICLE_TIER.mid;
    const car = VEHICLE_BUDGETS.car.levels;
    const worst =
      maxAtLevel.lod0 * car.lod0.triangles +
      maxAtLevel.lod1 * car.lod1.triangles +
      maxAtLevel.lod2 * car.lod2.triangles;
    expect(worst).toBeLessThanOrEqual(TRAFFIC_BUDGET.triangles);
  });

  it('are on the budgets page', () => {
    expect(renderBudgets(null, null)).toContain('## Vehicles');
  });
});
