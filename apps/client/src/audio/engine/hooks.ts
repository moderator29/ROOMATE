/**
 * The React forms of the engine's calls, for scenes and R3F objects.
 */

import { useEffect, useRef, type RefObject } from 'react';
/* Types only: the menus play sounds too, and must not download three.js for it. */
import type { Object3D } from 'three';
import type { EmitterClass, SoundZoneId } from '@roomate/content';
import type { SoundId } from '../sounds.ts';
import { registerEmitter, setSubZone, type EmitterHandle } from './engine.ts';
import type { Vec3 } from './rules.ts';

/** While mounted, the ear is in this zone (a ward, an airside), not the place's. */
export function useSoundZone(zone: SoundZoneId | null): void {
  useEffect(() => {
    setSubZone(zone);
    return () => {
      setSubZone(null);
    };
  }, [zone]);
}

export interface SoundEmitterOptions {
  readonly sound: SoundId;
  readonly cls?: EmitterClass;
  readonly loop?: boolean;
  readonly active?: boolean;
  /** A state of the object, not a mix level. */
  readonly gain?: number;
}

/**
 * A sound fixed to an object: the engine reads the object's world position
 * at 5 Hz, so the object does no per-frame work for it.
 */
export function useSoundEmitter(
  ref: RefObject<Object3D | null>,
  options: SoundEmitterOptions,
): void {
  const handle = useRef<EmitterHandle | null>(null);
  const { sound, cls, loop, active = true, gain = 1 } = options;

  useEffect(() => {
    const at = (): Vec3 | null => {
      const object = ref.current;
      if (object === null) return null;
      object.updateWorldMatrix(true, false);
      const [x = 0, y = 0, z = 0] = object.matrixWorld.elements.slice(12, 15);
      return { x, y, z };
    };
    const emitter = registerEmitter({
      sound,
      at,
      loop: loop === true,
      ...(cls === undefined ? {} : { cls }),
    });
    handle.current = emitter;
    return () => {
      emitter.dispose();
      handle.current = null;
    };
  }, [ref, sound, cls, loop]);

  useEffect(() => {
    handle.current?.setActive(active);
  }, [active]);

  useEffect(() => {
    handle.current?.setGain(gain);
  }, [gain]);
}
