import { describe, expect, it } from 'vitest';
import { BODY_WORK, PICKED_UP, bodyClipAt } from './clips/bodyWork.js';
import { CHORE_CLIP_NAMES } from './clips/authored.js';
import { AUTHORED_CLIP_DEFS, CLIP_FACES } from './clips/keys.js';
import { CLIP_TOOLS, toolsAt } from './clips/handTools.js';
import { CLIP_FALLBACK } from './comedy/perform.js';
import { INTERACTIONS } from './interactions.js';
import { FLOOR_DIRT, FLOOR_PATCHES } from './apartment/floorDirt.js';
import { FLAT_3B } from './apartment/flat-3b.js';
import { BREEZE, DEVICE_OF_KIND } from './homes/devices.js';

const ids = new Set(INTERACTIONS.map((def) => def.id));

describe('the chore clips', () => {
  it('every chore clip is authored, has a face and a fallback', () => {
    for (const clip of CHORE_CLIP_NAMES) {
      const def = AUTHORED_CLIP_DEFS[clip];
      expect(def.seconds, clip).toBeGreaterThan(0);
      expect(def.keys.length, clip).toBeGreaterThanOrEqual(2);
      expect(CLIP_FACES[clip], clip).toBeDefined();
      expect(CLIP_FALLBACK[clip], clip).toBeDefined();
    }
  });

  it('keys run in time order inside the clip', () => {
    for (const clip of CHORE_CLIP_NAMES) {
      const { keys, seconds } = AUTHORED_CLIP_DEFS[clip];
      keys.forEach((key, i) => {
        expect(key.t, clip).toBeGreaterThanOrEqual(0);
        expect(key.t, clip).toBeLessThanOrEqual(seconds);
        if (i > 0) expect(key.t, clip).toBeGreaterThan(keys[i - 1]?.t ?? -1);
      });
    }
  });
});

describe('what the body does for each chore', () => {
  it('names only real interactions and clips', () => {
    for (const [id, phases] of Object.entries(BODY_WORK)) {
      expect(ids.has(id), id).toBe(true);
      expect(phases.at(-1)?.until, id).toBe(1);
      for (const phase of phases) expect(AUTHORED_CLIP_DEFS[phase.clip], id).toBeDefined();
    }
    for (const id of Object.keys(PICKED_UP)) expect(BODY_WORK[id]?.[0]?.clip, id).toBe('pick-up');
  });

  it('sweeps first and crouches to the dustpan for the end', () => {
    expect(bodyClipAt('sweep-floor', 0)).toBe('sweep-floor');
    expect(bodyClipAt('sweep-floor', FLOOR_DIRT.sweepShare - 0.01)).toBe('sweep-floor');
    expect(bodyClipAt('sweep-floor', FLOOR_DIRT.sweepShare + 0.01)).toBe('dustpan');
    expect(bodyClipAt('sweep-floor', 1)).toBe('dustpan');
    expect(bodyClipAt('not-a-chore', 0.5)).toBeNull();
  });

  it('puts the right thing in the paw', () => {
    expect(toolsAt('sweep-floor', 0.5).map((t) => t.tool)).toEqual(['broom']);
    expect(
      toolsAt('dustpan', 0.5)
        .map((t) => t.tool)
        .sort(),
    ).toEqual(['brush', 'dustpan']);
    expect(toolsAt('plug-in', 0.2).map((t) => t.tool)).toEqual(['plug']);
    expect(toolsAt('plug-in', 0.9)).toHaveLength(0);
    for (const clip of Object.keys(CLIP_TOOLS))
      expect(AUTHORED_CLIP_DEFS[clip as keyof typeof AUTHORED_CLIP_DEFS]).toBeDefined();
  });
});

describe('the floor and the things that blow about', () => {
  it('floor patches sit inside the flat and their shares add to one', () => {
    const total = FLOOR_PATCHES.reduce((sum, p) => sum + p.share, 0);
    expect(total).toBeCloseTo(1);
    /* The pile and the broom's start are on the patch or just off its edge. */
    const edge = 0.2;
    for (const p of FLOOR_PATCHES) {
      expect(Math.abs(p.pileX - p.x)).toBeLessThanOrEqual(p.halfX + edge);
      expect(Math.abs(p.pileZ - p.z)).toBeLessThanOrEqual(p.halfZ + edge);
      expect(Math.abs(p.fromX - p.x)).toBeLessThanOrEqual(p.halfX + edge);
      expect(Math.abs(p.fromZ - p.z)).toBeLessThanOrEqual(p.halfZ + edge);
    }
  });

  it('the socket, fan and air-con are in Flat 3B and are devices', () => {
    for (const id of ['socket-tv', 'fan-living', 'aircon-living']) {
      const object = FLAT_3B.objects.find((o) => o.id === id);
      expect(object, id).toBeDefined();
      if (object !== undefined) expect(DEVICE_OF_KIND[object.kind], id).toBeDefined();
    }
    expect(FLAT_3B.objects.find((o) => o.id === 'socket-tv')?.powers).toBe('tv');
    expect(FLAT_3B.objects.some((o) => o.id === BREEZE.billsFan)).toBe(true);
    for (const id of BREEZE.swaying)
      expect(
        FLAT_3B.objects.some((o) => o.id === id),
        id,
      ).toBe(true);
    expect(ids.has(BREEZE.billsBackOn)).toBe(true);
  });
});
