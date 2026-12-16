/**
 * The home's devices, seen and heard.
 *
 * Reads what each device is set to from the store and moves the named
 * groups the prop builders leave out of the merge (`props/kinds/home.ts`):
 * the blades turn and ease between speeds, a standing fan's head sweeps, an
 * AC's flap drops open and its light comes on, a wall TV's picture lights.
 * The same loop balances the hum of every running device by how far the
 * raccoon is from it, and the AC beeps — from the unit, a world sound — when
 * its setting changes.
 *
 * Inside the canvas, writes straight to transforms, keeps no React state:
 * a fan turning must not re-render the HUD. The device rules are the sim's;
 * nothing here decides anything.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Object3D } from 'three';
import { DEVICE_FEEL, type InteriorObjectDef } from '@roomate/content';
import type { DeviceState } from '@roomate/sim';
import { loopSound, playSound, setSoundGain, stopSound } from '../../audio/bus.ts';
import type { MotionRef } from '../../scene/CharacterRig.tsx';
import { DEVICE_NODE } from '../../scene/props/kinds/home.ts';
import { tvPictureName } from '../../scene/KitLife.tsx';
import { useGameStore } from '../store.ts';
import { easeTowards, heardGain, sweepAngle, targetSpin } from './deviceMotion.ts';

/** How far a pulled plug hangs out of its socket, metres. */
const PLUG_OUT_M = 0.07;

/** Seconds between sound mixes: four a second is under the ear's notice. */
const MIX_INTERVAL = 0.25;

interface Live {
  spin: number;
  angle: number;
  flap: number;
}

export interface DeviceAnimatorProps {
  readonly objects: readonly InteriorObjectDef[];
  readonly motion: MotionRef;
}

export function DeviceAnimator({ objects, motion }: DeviceAnimatorProps): null {
  const scene = useThree((s) => s.scene);
  const live = useRef(new Map<string, Live>());
  const nodes = useRef(new Map<string, Object3D | null>());
  const since = useRef(MIX_INTERVAL);
  const clock = useRef(0);

  useEffect(() => {
    setSoundGain('fanWhirr', 0);
    setSoundGain('acHum', 0);
    loopSound('fanWhirr');
    loopSound('acHum');
    nodes.current.clear();
    return () => {
      setSoundGain('fanWhirr', 0);
      setSoundGain('acHum', 0);
      stopSound('fanWhirr');
      stopSound('acHum');
    };
  }, [objects]);

  /* The AC answers its remote: one beep from the unit, heard if near. */
  useEffect(
    () =>
      useGameStore.subscribe((state, before) => {
        for (const device of state.devices) {
          if (device.kind !== 'ac-split') continue;
          const was = before.devices.find((d) => d.objectId === device.objectId);
          if (was === undefined) continue;
          if (was.setting === device.setting && was.targetC === device.targetC) continue;
          const at = objects.find((o) => o.id === device.objectId);
          if (at === undefined) continue;
          const metres = Math.hypot(at.x - motion.current.x, at.z - motion.current.z);
          if (metres < DEVICE_FEEL.hearMetres) playSound('acBeep');
        }
      }),
    [objects, motion],
  );

  const node = (objectId: string, name: string): Object3D | null => {
    const key = `${objectId}/${name}`;
    if (!nodes.current.has(key)) {
      nodes.current.set(key, scene.getObjectByName(objectId)?.getObjectByName(name) ?? null);
    }
    return nodes.current.get(key) ?? null;
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    clock.current += dt;
    const devices = useGameStore.getState().devices;
    for (const device of devices) animate(device, dt);

    since.current += dt;
    if (since.current < MIX_INTERVAL) return;
    since.current = 0;
    let fan = 0;
    let ac = 0;
    for (const device of devices) {
      const at = objects.find((o) => o.id === device.objectId);
      if (at === undefined) continue;
      const metres = Math.hypot(at.x - motion.current.x, at.z - motion.current.z);
      const gain = heardGain(device.kind, device.setting, metres);
      if (device.kind === 'ac-split') ac = Math.max(ac, gain);
      else fan = Math.max(fan, gain);
    }
    setSoundGain('fanWhirr', fan);
    setSoundGain('acHum', ac);
  });

  function animate(device: DeviceState, dt: number): void {
    const state = live.current.get(device.objectId) ?? { spin: 0, angle: 0, flap: 0 };
    live.current.set(device.objectId, state);
    if (device.kind === 'ceiling-fan' || device.kind === 'standing-fan') {
      state.spin = easeTowards(
        state.spin,
        targetSpin(device.kind, device.setting),
        DEVICE_FEEL.spinEase,
        dt,
      );
      state.angle = (state.angle + state.spin * dt) % (Math.PI * 2);
      const blades = node(device.objectId, DEVICE_NODE.blades);
      if (blades !== null) {
        if (device.kind === 'ceiling-fan') blades.rotation.y = state.angle;
        else blades.rotation.z = state.angle;
      }
      if (device.kind === 'standing-fan') {
        const head = node(device.objectId, DEVICE_NODE.head);
        if (head !== null && device.setting > 0) head.rotation.y = sweepAngle(clock.current);
      }
      return;
    }
    if (device.kind === 'ac-split') {
      const on = device.setting > 0;
      state.flap = easeTowards(state.flap, on ? 1 : 0, DEVICE_FEEL.flapEase, dt);
      const flap = node(device.objectId, DEVICE_NODE.flap);
      if (flap !== null) flap.rotation.x = -state.flap * DEVICE_FEEL.flapOpenRad;
      const light = node(device.objectId, DEVICE_NODE.light);
      if (light !== null) light.visible = on;
      return;
    }
    const screen = node(device.objectId, DEVICE_NODE.screen);
    if (screen !== null) screen.visible = device.setting > 0;
    /* A socket: the plug pushed home or pulled out, and the set it powers on or off. */
    const plug = node(device.objectId, DEVICE_NODE.plug);
    if (plug !== null) {
      state.flap = easeTowards(
        state.flap,
        device.setting > 0 ? 0 : 1,
        DEVICE_FEEL.flapEase * 2,
        dt,
      );
      /* The node stands at its pivot; remember where, and move from there. */
      const base: unknown = plug.userData['restZ'];
      const restZ = typeof base === 'number' ? base : plug.position.z;
      plug.userData['restZ'] = restZ;
      plug.position.z = restZ + state.flap * PLUG_OUT_M;
      plug.rotation.x = state.flap * 0.5;
    }
    const powers = objects.find((o) => o.id === device.objectId)?.powers;
    if (powers !== undefined) {
      const picture = scene.getObjectByName(tvPictureName(powers));
      if (picture) picture.visible = device.setting > 0;
      /* The set's own glass glows only with power behind it. */
      const glass = node(powers, DEVICE_NODE.screen);
      if (glass !== null) glass.visible = device.setting > 0;
    }
  }

  return null;
}
