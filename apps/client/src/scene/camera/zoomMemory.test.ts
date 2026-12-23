import { beforeEach, describe, expect, it } from 'vitest';
import { CAMERA_MEMORY } from '@roomate/content';
import { forgetZoom, rememberedZoom, rememberZoom } from './zoomMemory.ts';

function store(initial: Record<string, string> = {}): {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  writes: number;
  data: Record<string, string>;
} {
  const data = { ...initial };
  const made = {
    data,
    writes: 0,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      made.writes += 1;
      data[key] = value;
    },
  };
  return made;
}

beforeEach(forgetZoom);

describe("the player's own zoom", () => {
  it('is nothing until he has chosen one', () => {
    expect(rememberedZoom('indoors', store())).toBeNull();
  });

  it('is kept between rooms: the next rig to mount reads what the last one left', () => {
    const s = store();
    rememberZoom('indoors', 0.37, s);
    expect(rememberedZoom('indoors', s)).toBeCloseTo(0.37);
  });

  it('is kept between sessions', () => {
    const s = store();
    rememberZoom('indoors', 0.62, s);
    forgetZoom();
    expect(rememberedZoom('indoors', store(s.data))).toBeCloseTo(0.62);
  });

  it('keeps indoors and out of doors apart', () => {
    const s = store();
    rememberZoom('indoors', 0.2, s);
    rememberZoom('outdoors', 1, s);
    expect(rememberedZoom('indoors', s)).toBeCloseTo(0.2);
    expect(rememberedZoom('outdoors', s)).toBe(1);
  });

  it('writes only when the zoom has really changed', () => {
    const s = store();
    rememberZoom('indoors', 0.5, s);
    rememberZoom('indoors', 0.5, s);
    rememberZoom('indoors', 0.503, s);
    expect(s.writes).toBe(1);
  });

  it('ignores what it cannot read, and works with no storage at all', () => {
    expect(
      rememberedZoom('indoors', store({ [CAMERA_MEMORY.storageKey]: '{"indoors":"far"}' })),
    ).toBeNull();
    forgetZoom();
    expect(rememberedZoom('indoors', store({ [CAMERA_MEMORY.storageKey]: 'not json' }))).toBeNull();
    forgetZoom();
    rememberZoom('indoors', 0.4, null);
    expect(rememberedZoom('indoors', null)).toBeCloseTo(0.4);
  });

  it('survives a storage that refuses to write', () => {
    const refusing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    };
    rememberZoom('indoors', 0.8, refusing);
    expect(rememberedZoom('indoors', refusing)).toBeCloseTo(0.8);
  });
});
