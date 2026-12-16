/**
 * Riding the train, drawn (`trainRideAt` says what happens when): the
 * platform at Riverside Central in the sun, the Moss Line running in, the
 * doors opening by themselves, the player stepping in and walking to his
 * seat, sitting, the doors closing, the city sliding past the windows with
 * the carriage swaying, the next station sliding in, the doors opening, and
 * him standing and stepping out onto its platform.
 *
 * The train stands still once it has run in; the station and the lineside
 * move past it. The carriage, its riders and the inside lens sway together,
 * so it is the world out of the window that rocks.
 *
 * Mounted by the game while a train journey runs (`TrainRide.tsx`) and by
 * the station harness (`/rail.html?view=ride`) for the films.
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import { Matrix4, Vector3, type Group } from 'three';
import {
  GRAPHICS_TIERS,
  HERO_RAIL_TRACK,
  RAIL_STOP_X,
  TRAIN_RIDE,
  TRAIN_RIDE_SHOTS,
  type CharacterBuild,
  type CharacterId,
  type GraphicsTier,
  type Outfit,
  type TrainRideShot,
  type TrainRideShotId,
} from '@roomate/content';
import { trainRideAt, type TrainRideFrame } from '@roomate/sim';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';
import { CityTowers } from '../../city/CityTowers.tsx';
import { Crowd } from '../../life/Crowd.tsx';
import { Concourse } from '../Concourse.tsx';
import { Platforms } from '../Platforms.tsx';
import { StaticBatch } from '../StaticBatch.tsx';
import { StationHall } from '../StationHall.tsx';
import { Surroundings } from '../Surroundings.tsx';
import { STATION_CITY_BOXES } from '../stationCity.ts';
import { stationPeople } from '../stationPeople.ts';
import { useStationMaterials } from '../stationMaterials.ts';
import { Train, type TrainDrive } from '../Train.tsx';
import { Lineside, type LinesideFrame } from './Lineside.tsx';
import { RideCast } from './RideCast.tsx';
import { rideShot } from './rideDirector.ts';
import { StationNames } from './StationNames.tsx';

const R = TRAIN_RIDE;
const SUN: readonly [number, number, number] = [-70, 95, 60];
/** Keep the waiting crowd clear of the way he walks: this far from his doorway, nobody stands. */
const CLEAR_OF_DOOR_M = 6;

export interface TrainRideSceneProps {
  /** Seconds into the ride, read every frame. */
  readonly secondsRef: { readonly current: number };
  readonly cruiseSeconds: number;
  readonly fromName: string;
  readonly toName: string;
  readonly characterId: CharacterId;
  readonly build?: CharacterBuild | undefined;
  readonly worn?: Outfit | undefined;
  /** The sim hour: a sunny midday by default. */
  readonly hour?: number;
  readonly tier?: GraphicsTier | undefined;
  /** Hold one framing instead of the director's (the films), named or placed. */
  readonly shot?: TrainRideShotId | TrainRideShot | null;
}

function Light({
  night,
  tier,
}: {
  readonly night: boolean;
  readonly tier: GraphicsTier;
}): React.JSX.Element {
  const { shadows, shadowMapSize } = GRAPHICS_TIERS[tier];
  return (
    <>
      <hemisphereLight
        args={[night ? '#25324a' : '#dbe9f4', night ? '#1c1812' : '#bfb39f', night ? 0.35 : 1.0]}
      />
      <ambientLight intensity={night ? 0.1 : 0.25} />
      <directionalLight
        position={SUN}
        intensity={night ? 0.25 : 2.7}
        color={night ? '#9fb4e0' : '#fff0d6'}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-far={300}
      />
      {/* The carriage's own ceiling light, so faces inside are never in shadow. */}
      <pointLight
        position={[RAIL_STOP_X - 30, 2.15, HERO_RAIL_TRACK.trackZ]}
        intensity={night ? 7 : 3.5}
        distance={14}
        color="#fff6e8"
      />
      <Environment resolution={128} frames={1}>
        <Lightformer
          intensity={night ? 0.25 : 2}
          position={[0, 30, 0]}
          rotation-x={Math.PI / 2}
          scale={[80, 80, 1]}
          color={night ? '#334466' : '#ffffff'}
        />
        <Lightformer
          intensity={night ? 0.15 : 1}
          position={[-40, 10, 20]}
          scale={[40, 12, 1]}
          color={night ? '#ffb070' : '#dfeaf5'}
        />
      </Environment>
      {!night && (
        <Sky
          distance={4500}
          sunPosition={SUN}
          turbidity={5}
          rayleigh={1.1}
          mieCoefficient={0.004}
        />
      )}
    </>
  );
}

/** The lens: the director's framing (or the one asked for), carried with the carriage when inside. */
function Lens({
  frameRef,
  secondsRef,
  cruiseSeconds,
  carriage,
  shot,
  insideRef,
}: {
  readonly frameRef: { readonly current: TrainRideFrame };
  readonly secondsRef: { readonly current: number };
  readonly cruiseSeconds: number;
  readonly carriage: { readonly current: Group | null };
  readonly shot: TrainRideShotId | TrainRideShot | null;
  /** Written every frame: whether the lens is aboard. */
  readonly insideRef: { current: boolean };
}): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const state = useRef<{
    id: TrainRideShotId | null;
    placed: TrainRideShot | null;
    eye: Vector3;
    at: Vector3;
  }>({
    id: null,
    placed: null,
    eye: new Vector3(),
    at: new Vector3(),
  });
  const scratch = useMemo(() => ({ eye: new Vector3(), at: new Vector3(), m: new Matrix4() }), []);
  useFrame((_, delta) => {
    const frame = frameRef.current;
    const id =
      shot === null
        ? rideShot(frame, secondsRef.current, cruiseSeconds)
        : typeof shot === 'string'
          ? shot
          : 'seat';
    const placed = shot !== null && typeof shot !== 'string' ? shot : null;
    const want = placed ?? TRAIN_RIDE_SHOTS[id];
    scratch.eye.set(want.eye[0], want.eye[1], want.eye[2]);
    scratch.at.set(want.at[0], want.at[1], want.at[2]);
    const g = carriage.current;
    if (want.inside && g !== null) {
      g.updateWorldMatrix(true, false);
      scratch.eye.applyMatrix4(g.matrixWorld);
      scratch.at.applyMatrix4(g.matrixWorld);
    }
    const s = state.current;
    const was = s.id === null ? null : TRAIN_RIDE_SHOTS[s.id];
    /* Inside to inside eases; anything through the car's wall cuts, and so does a new placed framing (a film's edit). */
    const cut = was === null || was.inside !== want.inside || !want.inside || placed !== s.placed;
    if (cut && (s.id !== id || placed !== s.placed)) {
      s.eye.copy(scratch.eye);
      s.at.copy(scratch.at);
    } else {
      const k = 1 - Math.exp(-delta * (s.id === id ? 12 : 2.4));
      s.eye.lerp(scratch.eye, k);
      s.at.lerp(scratch.at, k);
    }
    s.id = id;
    s.placed = placed;
    insideRef.current = want.inside;
    camera.position.copy(s.eye);
    camera.lookAt(s.at);
    if ('fov' in camera) {
      const aspect = size.width / Math.max(1, size.height);
      const fov = aspect < 1.5 ? want.fov * (1.5 / aspect) ** 0.6 : want.fov;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  });
  return null;
}

/** The player: waiting, walking in, sitting, riding, standing, walking out. */
function Rider({
  frameRef,
  characterId,
  build,
  worn,
}: {
  readonly frameRef: { readonly current: TrainRideFrame };
  readonly characterId: CharacterId;
  readonly build?: CharacterBuild | undefined;
  readonly worn?: Outfit | undefined;
}): React.JSX.Element {
  const motion = useMemo<MotionRef>(
    () => ({
      current: { x: R.places.wait[0], z: R.places.wait[1], facing: 0, speed: 0, action: null },
    }),
    [],
  );
  useFrame(() => {
    const p = frameRef.current.player;
    const m = motion.current;
    /* Seated, he stands under the cushion's middle and the clip sits him on it. */
    m.x = p.seated ? R.places.seat[0] : p.x;
    m.z = p.seated ? R.places.seat[1] : p.z;
    m.facing = p.facing;
    m.speed = p.speed;
    m.action = null;
    m.rest = null;
    m.clip = p.seated ? 'seated' : p.aboard && p.speed > 0 ? 'aisle-walk' : null;
    m.expression = p.seated && frameRef.current.speedMps > 1 ? 'happy' : null;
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

export function TrainRideScene({
  secondsRef,
  cruiseSeconds,
  fromName,
  toName,
  characterId,
  build,
  worn,
  hour = 13,
  tier = 'high',
  shot = null,
}: TrainRideSceneProps): React.JSX.Element {
  const night = hour >= 19 || hour < 6;
  const materials = useStationMaterials(night);
  const frameRef = useRef<TrainRideFrame>(trainRideAt(secondsRef.current, cruiseSeconds));
  const drive = useRef<TrainDrive>({ offsetM: 0, doors: 0, travelM: 0 });
  const lineside = useRef<LinesideFrame>({ runM: 0, stationX: 0 });
  const station = useRef<Group>(null);
  const fromBoards = useRef<Group>(null);
  const toBoards = useRef<Group>(null);
  const sway = useRef<Group>(null);
  const carriage = useRef<Group>(null);
  /* The riders run in with the train, and the bubbles show only with the lens aboard. */
  const castGroup = useRef<Group>(null);
  const insideRef = useRef(false);
  const minuteRef = useRef(1440 + hour * 60);
  const people = useMemo(
    () =>
      stationPeople(false).filter(
        (p) => Math.hypot(p.x - R.places.doorway[0], p.z - R.places.doorway[1]) > CLEAR_OF_DOOR_M,
      ),
    [],
  );
  const peopleRef = useRef(people);
  const viewerRef = useRef({ x: R.places.wait[0], z: R.places.wait[1] });
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  const camera = useThree((s) => s.camera);

  useFrame(() => {
    const seconds = secondsRef.current;
    const frame = trainRideAt(seconds, cruiseSeconds);
    frameRef.current = frame;
    drive.current = { offsetM: frame.trainOffsetM, doors: frame.doors, travelM: frame.runM };
    lineside.current = {
      runM: frame.runM,
      stationX: frame.station === 'none' ? null : frame.worldShiftM,
    };
    if (castGroup.current !== null)
      castGroup.current.position.x = HERO_RAIL_TRACK.heading * frame.trainOffsetM;
    const s = station.current;
    if (s !== null) {
      s.visible = frame.station !== 'none';
      s.position.x = frame.worldShiftM;
    }
    if (fromBoards.current !== null) fromBoards.current.visible = frame.station === 'from';
    if (toBoards.current !== null) toBoards.current.visible = frame.station === 'to';
    viewerRef.current = { x: camera.position.x - frame.worldShiftM, z: camera.position.z };
    /* The sway: a slow roll about the rails and a little bounce, with the speed. */
    const c = sway.current;
    if (c !== null) {
      const share = Math.min(1, frame.speedMps / R.cruiseMps);
      const phase = (seconds / R.sway.seconds) * Math.PI * 2;
      c.rotation.x = share * ((R.sway.rollDeg * Math.PI) / 180) * Math.sin(phase);
      c.position.y =
        share *
        (R.sway.bounceM * Math.sin(phase * 2.3) +
          R.sway.jolt * Math.max(0, Math.sin(phase * 0.37)) ** 24);
    }
  });

  return (
    <>
      <fog
        attach="fog"
        args={[night ? '#0b1220' : '#cddbe6', night ? 90 : 220, night ? 520 : 1100]}
      />
      <Light night={night} tier={tier} />
      <group ref={station}>
        <StaticBatch>
          <StationHall materials={materials} night={night} />
          <Concourse materials={materials} minuteRef={minuteRef} minuteOfDay={hour * 60} />
          <Platforms materials={materials} minuteRef={minuteRef} />
          <Surroundings materials={materials} night={night} />
        </StaticBatch>
        <CityTowers boxes={STATION_CITY_BOXES} night={night ? 1 : 0} shadows={false} hour={hour} />
        <group ref={fromBoards}>
          <StationNames name={fromName} materials={materials} />
        </group>
        <group ref={toBoards} visible={false}>
          <StationNames name={toName} materials={materials} />
        </group>
        <Crowd peopleRef={peopleRef} capacity={48} viewerRef={viewerRef} rolesRef={rolesRef} />
      </group>
      <Lineside frame={lineside} materials={materials} hour={hour} />
      <group ref={sway} position={[0, 0, HERO_RAIL_TRACK.trackZ]}>
        <group ref={carriage} position={[0, 0, -HERO_RAIL_TRACK.trackZ]}>
          <Train
            lineId={R.lineId}
            direction={HERO_RAIL_TRACK.direction}
            trackZ={HERO_RAIL_TRACK.trackZ}
            heading={HERO_RAIL_TRACK.heading}
            platformSide={HERO_RAIL_TRACK.side}
            minuteRef={minuteRef}
            materials={materials}
            tier={tier}
            drive={drive}
          />
          <group ref={castGroup}>
            <RideCast secondsRef={secondsRef} insideRef={insideRef} />
          </group>
          <Rider frameRef={frameRef} characterId={characterId} build={build} worn={worn} />
        </group>
      </group>
      <Lens
        frameRef={frameRef}
        secondsRef={secondsRef}
        cruiseSeconds={cruiseSeconds}
        carriage={carriage}
        shot={shot}
        insideRef={insideRef}
      />
    </>
  );
}
