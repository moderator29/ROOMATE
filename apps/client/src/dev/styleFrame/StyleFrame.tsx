/**
 * Dev only: `?frame=flat` plays Frame 1, thirty staged seconds of Flat 3B
 * for the founder (`docs/STYLE-FRAMES.md`), with no interface on screen.
 *
 * Everything on screen is worked out from the scene's own clock, which
 * `window.__styleFrame.reset()` sets back to zero; the capture script
 * (`tools/render/style-frame.ts`) steps the browser's clock one frame at a
 * time, so the video is smooth however slow the renderer is.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { FLAT_3B, getCharacter } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { HouseScene } from '../../scene/HouseScene.tsx';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { glide, stateAt } from './script.ts';
import { FLAT_CAMERA, FLAT_CAST, type CastMember } from './flatScript.ts';

const DEG = Math.PI / 180;
/** The light of a sunny late afternoon: warm, low and soft. */
const FRAME_HOUR = 16.5;

interface FrameControl {
  /** Seconds into the scene. */
  time: number;
  /** True once every raccoon's model has loaded. */
  ready: boolean;
  reset: () => void;
}

declare global {
  interface Window {
    __styleFrame?: FrameControl;
  }
}

const control: FrameControl = {
  time: 0,
  ready: false,
  reset() {
    control.time = 0;
  },
};

/** The scene clock and the home camera's glide. Mounted first, so it runs first each frame. */
function Director(): null {
  const keys = useMemo(
    () =>
      FLAT_CAMERA.map((key) => ({
        t: key.t,
        values: [...key.target, key.azimuth, key.pitch, key.distance],
      })),
    [],
  );
  useFrame(({ camera }, delta) => {
    control.time += delta;
    const [tx = 0, ty = 0, tz = 0, azimuth = 0, pitch = 45, distance = 8] = glide(
      keys,
      control.time,
    );
    const flat = Math.cos(pitch * DEG) * distance;
    camera.position.set(
      tx + Math.sin(azimuth * DEG) * flat,
      ty + Math.sin(pitch * DEG) * distance,
      tz + Math.cos(azimuth * DEG) * flat,
    );
    camera.lookAt(tx, ty, tz);
  });
  return null;
}

/** Suspends until every raccoon's model is in, then says so. */
function Ready({ urls }: { readonly urls: readonly string[] }): null {
  useGLTF([...urls]);
  useEffect(() => {
    control.ready = true;
  }, []);
  return null;
}

function Actor({ member }: { readonly member: CastMember }): React.JSX.Element {
  const motion = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: null });
  const [carrying, setCarrying] = useState<readonly string[]>([]);
  const carried = useRef('');
  useFrame(() => {
    const state = stateAt(member.beats, control.time);
    const seat =
      state.rest === null ? undefined : FLAT_3B.objects.find((one) => one.id === state.rest);
    const m = motion.current;
    m.x = state.x;
    m.z = state.z;
    m.facing = state.facing;
    m.speed = state.speed;
    m.action = state.action;
    m.clip = state.clip;
    m.expression = state.expression;
    m.rest = seat === undefined ? null : (restFrameFor(seat, 'sit', 0) ?? null);
    const key = state.carry.join(',');
    if (key !== carried.current) {
      carried.current = key;
      setCarrying(state.carry);
    }
  });
  return <CharacterRig characterId={member.id} motion={motion} carrying={carrying} />;
}

export function StyleFrame(): React.JSX.Element {
  useEffect(() => {
    window.__styleFrame = control;
    return () => {
      delete window.__styleFrame;
    };
  }, []);
  const urls = useMemo(
    () =>
      FLAT_CAST.map((member) => getCharacter(member.id)?.model).filter(
        (url): url is string => typeof url === 'string',
      ),
    [],
  );
  return (
    <div style={{ height: '100%' }} data-testid="style-frame">
      <HouseScene director hours={FRAME_HOUR} focus={[7, 0, 2.6]}>
        <Director />
        <Suspense fallback={null}>
          <Ready urls={urls} />
        </Suspense>
        {FLAT_CAST.map((member) => (
          <Actor key={member.id} member={member} />
        ))}
      </HouseScene>
    </div>
  );
}
