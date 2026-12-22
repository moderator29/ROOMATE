/**
 * The foundation's hooks: the look for a district and hour, the grade's
 * lookup table kept current in place, and a PBR set at this device's size.
 */

import { useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { LookupTexture } from 'postprocessing';
import { UnsignedByteType } from 'three';
import {
  GRADE_LUT_SIZE,
  TEXTURE_LADDER,
  type Grade,
  type LookDistrict,
  type PbrSetId,
} from '@roomate/content';
import { useGraphicsTier } from '../graphicsTier.ts';
import { bakeGradeLut } from './gradeLut.ts';
import { lookAt, type Look } from './look.ts';
import { loadPbrSet, type PbrMaps } from './pbr.ts';

/** How finely the hour is followed: every five minutes is smooth and rebakes rarely. */
export const HOUR_STEP = 1 / 12;

/** The look at this hour in this district, recomputed only when it can have changed. */
export function useLook(district: LookDistrict, hour: number): Look {
  const step = Math.round(hour / HOUR_STEP) * HOUR_STEP;
  return useMemo(() => lookAt(district, step), [district, step]);
}

/**
 * The grade as a lookup texture for `PostStack`'s `lut`. One texture for the
 * life of the scene, rebaked in place when the grade changes, so the post
 * stack never rebuilds for the hour moving on.
 */
export function useGradeLut(grade: Grade): LookupTexture {
  const lut = useMemo(() => {
    const made = new LookupTexture(new Uint8Array(GRADE_LUT_SIZE ** 3 * 4), GRADE_LUT_SIZE);
    // Bytes, not floats: linear filtering of float textures is missing on many phones.
    made.type = UnsignedByteType;
    return made;
  }, []);
  useEffect(() => {
    const data = lut.image.data;
    if (data instanceof Uint8Array) data.set(bakeGradeLut(grade, GRADE_LUT_SIZE));
    lut.needsUpdate = true;
  }, [lut, grade]);
  useEffect(() => () => lut.dispose(), [lut]);
  return lut;
}

/** A PBR set at this device's size (`TEXTURE_LADDER`), once it has arrived. */
export function usePbrSet(id: PbrSetId): PbrMaps | null {
  const { tier } = useGraphicsTier();
  const size = TEXTURE_LADDER[tier];
  const [maps, setMaps] = useState<PbrMaps | null>(null);
  useEffect(() => {
    let live = true;
    loadPbrSet(id, size)
      .then((set) => {
        if (live) setMaps(set);
      })
      /* A surface without its maps keeps its own colour: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [id, size]);
  return maps;
}

/** The anisotropy this device gets: the renderer's maximum, capped per tier. */
export function useAnisotropy(): number {
  const gl = useThree((state) => state.gl);
  const { tier } = useGraphicsTier();
  const cap = tier === 'high' ? 8 : tier === 'mid' ? 4 : 2;
  return Math.min(cap, gl.capabilities.getMaxAnisotropy());
}
