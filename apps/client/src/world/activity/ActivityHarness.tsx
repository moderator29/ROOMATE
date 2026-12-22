/**
 * The sports centre harness: the gym and the pool, run and measured.
 *
 * A developer tool at `/activity.html`, like the traffic and district
 * harnesses, and not a screen in the game. It exists so the activities can
 * be judged at the four playing sizes, by day and by night, and their render
 * cost read, before the place they run in (Lane 27's) is on this branch. The
 * building here is the stand-in; the equipment, the stations and the people
 * using them are the activity's own.
 *
 * Query: `?view=gym|pool|hall`, `?time=day|night`, `?panel=0` to hide the
 * read-out for a clean frame.
 */

import { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Color, NeutralToneMapping, PMREMGenerator, type Texture } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LIGHTING, SPORTS_CENTRE_STAND_IN, activityById, type ActivityDef } from '@roomate/content';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { CentrePeople, type GoerCast } from './CentrePeople.tsx';
import { EquipmentSet } from './EquipmentSet.tsx';
import { SportsCentreShell } from './SportsCentreShell.tsx';
import { CENTRE_COLOURS } from './materials.ts';
import './harness.css';
import { WorldLens } from '../../film4/WorldLens.tsx';

type View = 'gym' | 'pool' | 'hall';

/** Where the camera stands for each view: position, then the point it looks at. */
const VIEWS: Readonly<
  Record<
    View,
    {
      readonly from: readonly [number, number, number];
      readonly at: readonly [number, number, number];
    }
  >
> = {
  gym: { from: [-2.2, 5.2, 11.4], at: [-10.5, 0.2, -1.5] },
  pool: { from: [1.0, 5.0, 11.2], at: [10.5, -0.6, -1.2] },
  hall: { from: [0, 24, 30], at: [0, 0, -1] },
};

/** Who works round the gym, and how far into the round each starts. */
const GOERS: readonly GoerCast[] = [
  { characterId: 'gymbro', offsetSeconds: 15 },
  { characterId: 'student', offsetSeconds: 29 },
  { characterId: 'rider', offsetSeconds: 43 },
  { characterId: 'nightowl', offsetSeconds: 57 },
  { characterId: 'influencer', offsetSeconds: 71 },
  { characterId: 'freeloader', offsetSeconds: 85 },
];

/** Real seconds each station holds a goer in the harness: about a set. */
const BEAT_SECONDS = 14;

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

/** `?cam=x,y,z,lx,ly,lz` overrides the view: a close crop of one station. */
function customCamera(): { from: [number, number, number]; at: [number, number, number] } | null {
  const raw = query('cam');
  if (raw === null) return null;
  const n = raw.split(',').map(Number);
  if (n.length !== 6 || n.some((v) => !Number.isFinite(v))) return null;
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = n;
  return { from: [a, b, c], at: [d, e, f] };
}

function Camera({ view }: { readonly view: View }): null {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    const { from, at } = customCamera() ?? VIEWS[view];
    camera.position.set(...from);
    camera.lookAt(...at);
    camera.updateProjectionMatrix();
  }, [camera, view]);
  return null;
}

/** The room environment for reflections: chrome, glass and water need something to show. */
function Reflections({ night }: { readonly night: boolean }): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const env: Texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    /* The room is a reflection, not a second sun: walls and deck stay their own colour. */
    scene.environmentIntensity = night ? 0.06 : 0.35;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, night]);
  return null;
}

function Lights({ night }: { readonly night: boolean }): React.JSX.Element {
  return night ? (
    <>
      {/* Night: little sky light, so each fixture throws its own pool, warm on the gym, cool on the pool. */}
      <hemisphereLight args={['#1a2240', '#0d0b0a', 0.12]} />
      {[-15, -9, -3].map((x) => (
        <pointLight
          key={`g-${String(x)}`}
          position={[x, 5.2, 1]}
          intensity={42}
          distance={11}
          decay={1.6}
          color="#ffd9a8"
        />
      ))}
      {[-12, -5].map((x) => (
        <pointLight
          key={`gb-${String(x)}`}
          position={[x, 5.2, -7]}
          intensity={30}
          distance={10}
          decay={1.6}
          color="#ffd9a8"
        />
      ))}
      {[5, 10, 15].map((x) => (
        <pointLight
          key={`p-${String(x)}`}
          position={[x, 5.2, 0]}
          intensity={40}
          distance={11}
          decay={1.6}
          color="#d8efff"
        />
      ))}
      <pointLight position={[10, -0.9, 0]} intensity={26} distance={12} color="#4fd2e6" />
    </>
  ) : (
    <>
      <hemisphereLight args={['#dbe9f2', '#8a8274', 0.55]} />
      <directionalLight
        position={[-14, 22, 30]}
        intensity={1.7}
        color="#fff3df"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-9, 5.2, -4]} intensity={5} distance={18} color="#fff4e0" />
      <pointLight position={[9, 5.2, -4]} intensity={5} distance={18} color="#fff4e0" />
    </>
  );
}

export function ActivityHarness(): React.JSX.Element {
  const view: View = (['gym', 'pool', 'hall'] as const).find((v) => v === query('view')) ?? 'gym';
  const night = query('time') === 'night';
  const showPanel = query('panel') !== '0';
  const [cost, setCost] = useState<RenderCost | null>(null);
  const gym = useMemo<ActivityDef | undefined>(() => activityById('gym-workout'), []);
  const background = useMemo(
    () => new Color(night ? CENTRE_COLOURS.sky.night : CENTRE_COLOURS.sky.day),
    [night],
  );
  const layout = SPORTS_CENTRE_STAND_IN;

  return (
    <div className="activity-harness" data-ready={cost === null ? 'no' : 'yes'}>
      <Canvas
        dpr={[1, 2]}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
        }}
        camera={{ fov: 50, near: 0.1, far: 400, position: [...VIEWS[view].from] }}
        scene={{ background }}
      >
        <fog attach="fog" args={[background, 60, 160]} />
        <Camera view={view} />
        <Reflections night={night} />
        <Lights night={night} />
        <SportsCentreShell layout={layout} night={night} />
        <EquipmentSet anchors={layout.anchors} />
        {gym !== undefined ? (
          <Suspense fallback={null}>
            <CentrePeople layout={layout} gym={gym} goers={GOERS} beatSeconds={BEAT_SECONDS} />
          </Suspense>
        ) : null}
        <Measure onSample={setCost} />
        <WorldLens />
      </Canvas>
      {showPanel ? (
        <div className="activity-harness__panel">
          <h1 className="activity-harness__title">Sports centre (stand-in shell)</h1>
          <dl className="activity-harness__stats">
            <div>
              <dt>View</dt>
              <dd>
                {view}, {night ? 'night' : 'day'}
              </dd>
            </div>
            <div>
              <dt>Draw calls</dt>
              <dd data-testid="cost-calls">{cost?.calls ?? '-'}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd data-testid="cost-triangles">
                {cost ? cost.triangles.toLocaleString('en') : '-'}
              </dd>
            </div>
            <div>
              <dt>Geometries</dt>
              <dd>{cost?.geometries ?? '-'}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd data-testid="cost-textures">{cost?.textures ?? '-'}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  );
}
