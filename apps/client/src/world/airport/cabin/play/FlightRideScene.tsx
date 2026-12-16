/**
 * The flight, drawn (`flightRideAt`): the cabin with its entry and jet
 * bridge, everyone aboard, him walking to his seat and flying in it, the
 * seatbelt signs, the pitch and the rumble, the sounds, and the camera
 * cutting between the framings of `flightDirector.ts`.
 *
 * The cabin tilts and shakes as one group; the lens follows it, taking a
 * little less of the pitch than the cabin, so the floor is seen to tilt.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { type Group, PerspectiveCamera, Vector3 } from 'three';
import {
  FLIGHT_RIDE_LENS as L,
  cabinSitForward,
  type CharacterBuild,
  type CharacterClip,
  type CharacterId,
  type FlightRideShotId,
  type Outfit,
} from '@roomate/content';
import { flightRideAt, type FlightRideFrame, type FlightRidePose } from '@roomate/sim';
import { loopSound, playSound, setSoundGain, stopSound } from '../../../../audio/bus.ts';
import { CharacterRig, type MotionRef } from '../../../../scene/CharacterRig.tsx';
import { AirlinerCabin } from '../AirlinerCabin.tsx';
import { LapBelt, cabinSeatOrigin, type CabinSeat } from '../CabinPeople.tsx';
import { flightLens, flightShot, type FlightLens } from './flightDirector.ts';

const X_AXIS = new Vector3(1, 0, 0);
/** Steps the belt is drawn in as he pulls it across. */
const BELT_DRAW_STEPS = 12;

/** The clip each pose plays; walking with no clip is the rig's own walk. */
function clipFor(pose: FlightRidePose, aboard: boolean): CharacterClip | null {
  switch (pose) {
    case 'walk':
      return aboard ? 'aisle-walk' : null;
    case 'sit-down':
      return 'seat-slide';
    case 'seated':
      return 'seated';
    case 'belt':
      return 'seat-belt';
    case 'unbelt':
      return 'seat-unbelt';
    case 'stand':
    case 'rise':
      return null;
  }
}

/** Him: along the bridge, down the aisle, into the seat, flying, and back out. */
function Flyer({
  frameRef,
  characterId,
  build,
  worn,
}: {
  readonly frameRef: { readonly current: FlightRideFrame };
  readonly characterId: CharacterId;
  readonly build?: CharacterBuild | undefined;
  readonly worn?: Outfit | undefined;
}): React.JSX.Element {
  const motion = useMemo<MotionRef>(() => {
    const p = frameRef.current.player;
    return { current: { x: p.x, z: p.z, facing: p.facing, speed: 0, action: null } };
  }, [frameRef]);
  useFrame(() => {
    const p = frameRef.current.player;
    const m = motion.current;
    m.x = p.x;
    m.z = p.z;
    m.facing = p.facing;
    m.speed = p.speed;
    m.action = null;
    m.rest = null;
    m.clip = clipFor(p.pose, p.aboard);
    m.expression = frameRef.current.phase === 'takeoff' ? 'surprised' : null;
  });
  /* Where his body really is, for the debug read-out (`?debug=1`): hips and toes off the floor. */
  const body = useMemo(() => ({ x: 0, y: 0, z: 0 }), []);
  return (
    <CharacterRig
      characterId={characterId}
      motion={motion}
      build={build}
      worn={worn}
      body={body}
      player
    />
  );
}

/** The cabin's sounds: the hum all flight, the runway under the wheels, the chime, the click. */
function Sounds({ frameRef }: { readonly frameRef: { readonly current: FlightRideFrame } }): null {
  const last = useRef<{ sign: boolean; belted: boolean } | null>(null);
  useEffect(() => {
    loopSound('acHum');
    loopSound('toneRunway');
    setSoundGain('toneRunway', 0);
    return () => {
      stopSound('acHum');
      stopSound('toneRunway');
    };
  }, []);
  useFrame(() => {
    const f = frameRef.current;
    const was = last.current;
    if (was !== null) {
      if (f.sign !== was.sign) playSound('callChime');
      if (f.belted !== was.belted) playSound('latch');
    }
    last.current = { sign: f.sign, belted: f.belted };
    setSoundGain('toneRunway', Math.min(1, f.rumble));
  });
  return null;
}

/** The lens: the framing for this moment, in the tilted cabin's frame, with the shake. */
function Lens({
  frameRef,
  secondsRef,
  seat,
  shot,
  eye,
}: {
  readonly frameRef: { readonly current: FlightRideFrame };
  readonly secondsRef: { readonly current: number };
  readonly seat: CabinSeat;
  readonly shot: FlightRideShotId | null;
  readonly eye: FlightLens | null;
}): null {
  const camera = useThree((state) => state.camera);
  const scratch = useMemo(() => ({ eye: new Vector3(), at: new Vector3() }), []);
  useFrame(() => {
    const f = frameRef.current;
    const t = secondsRef.current;
    const lens =
      eye ?? flightLens(shot ?? flightShot(f, t, seat.row, seat.seat), f, seat.row, seat.seat);
    /* He sits in the tilted cabin; the lens looks a little less tilted than the cabin is. */
    const shake = f.rumble * L.shakeM;
    scratch.at.set(...lens.at).sub(scratch.eye.set(...lens.eye));
    scratch.at.applyAxisAngle(X_AXIS, -f.pitch * L.pitchShare);
    scratch.eye.applyAxisAngle(X_AXIS, -f.pitch);
    scratch.eye.x += Math.sin(t * 53) * shake;
    scratch.eye.y += Math.sin(t * 71 + 1) * shake;
    scratch.at.add(scratch.eye);
    camera.position.copy(scratch.eye);
    camera.lookAt(scratch.at);
    if (camera instanceof PerspectiveCamera && camera.fov !== lens.fov) {
      camera.fov = lens.fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

export interface FlightRideSceneProps {
  readonly secondsRef: { readonly current: number };
  readonly seat: CabinSeat;
  readonly characterId: CharacterId;
  readonly build?: CharacterBuild | undefined;
  readonly worn?: Outfit | undefined;
  /** Hold one framing (the harness, for stills); the director cuts otherwise. */
  readonly shot?: FlightRideShotId | null;
  /** A lens placed by hand, in the cabin's frame (the harness's `?eye=`): wins over `shot`. */
  readonly eye?: FlightLens | null;
  /** Play the cabin's sounds (off in the harness, which has no tap to unlock them). */
  readonly sound?: boolean;
}

export function FlightRideScene({
  secondsRef,
  seat,
  characterId,
  build,
  worn,
  shot = null,
  eye = null,
  sound = true,
}: FlightRideSceneProps): React.JSX.Element {
  /* How far onto the cushion his build sits him (`cabinSitForward`). */
  const sitAhead = cabinSitForward(characterId);
  const frameRef = useRef<FlightRideFrame>(
    flightRideAt(secondsRef.current, seat.row, seat.seat, sitAhead),
  );
  const signRef = useRef(frameRef.current.sign);
  const cabin = useRef<Group | null>(null);
  /* What changes the cabin's own drawing: the windows, the trolley, how far his belt is drawn. */
  const [look, setLook] = useState(() => ({
    airborne: frameRef.current.airborne,
    service: frameRef.current.service,
    belt: frameRef.current.beltDrawn,
  }));
  useFrame(() => {
    const f = flightRideAt(secondsRef.current, seat.row, seat.seat, sitAhead);
    frameRef.current = f;
    signRef.current = f.sign;
    const g = cabin.current;
    if (g !== null) {
      g.rotation.x = -f.pitch;
      g.position.y = Math.sin(secondsRef.current * 61) * f.rumble * L.shakeM * 0.5;
    }
    /* The belt's draw in steps, so pulling it across does not re-render every frame. */
    const belt =
      f.beltDrawn === null ? null : Math.round(f.beltDrawn * BELT_DRAW_STEPS) / BELT_DRAW_STEPS;
    if (f.airborne !== look.airborne || f.service !== look.service || belt !== look.belt) {
      setLook({ airborne: f.airborne, service: f.service, belt });
    }
  });
  const [sx, sz] = cabinSeatOrigin(seat.row, seat.seat, characterId);
  return (
    <>
      <Lens frameRef={frameRef} secondsRef={secondsRef} seat={seat} shot={shot} eye={eye} />
      {sound && <Sounds frameRef={frameRef} />}
      <hemisphereLight args={['#f6f3ee', '#8a8f96', 1.4]} />
      <directionalLight position={[2, 6, 3]} intensity={0.8} color="#eef4ff" />
      <ambientLight intensity={0.35} />
      <group ref={cabin}>
        <AirlinerCabin
          airborne={look.airborne}
          free={seat}
          service={look.service}
          signRef={signRef}
          entry
        />
        <Flyer frameRef={frameRef} characterId={characterId} build={build} worn={worn} />
        {look.belt !== null && <LapBelt x={sx} z={sz} who={characterId} closed={look.belt} />}
      </group>
    </>
  );
}
