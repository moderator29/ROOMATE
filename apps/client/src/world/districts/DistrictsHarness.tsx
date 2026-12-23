/**
 * The districts review page at `/districts.html` (developer tool, never in
 * `build:web`): DISTRICTS' places, one at a time, each loaded only when
 * asked for.
 *
 * `?district=` coast (default); `?view=` one of the district's shots, or
 * `game` for the game's own street camera behind a raccoon; `?hour=` and
 * `?minute=` the sim time (default the district's best hour); `?freeze=1`
 * holds the clock for a still; `?tier=` low, mid or high (default high);
 * `?eye=` and `?look=` stand the camera anywhere (`devEye`);
 * `?panel=off` hides the read-out of draw calls, triangles and textures.
 */

import { lazy, Suspense, useLayoutEffect, useMemo, useState, type ComponentType } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AgXToneMapping, Vector3 } from 'three';
import { GRAPHICS_TIERS, type GraphicsTier } from '@roomate/content';
import { clockAt } from '@roomate/sim';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { PostStack } from '../../render/PostStack.tsx';
import { devEye } from '../preview/devEye.ts';
import { gameShot, type DistrictModule, type DistrictShot } from './types.ts';
import '../transit/harness.css';
import { WorldLens } from '../../film4/WorldLens.tsx';

/** Every district, by id, as a module fetched on first visit. */
const LOADERS: Readonly<Record<string, () => Promise<DistrictModule>>> = {
  coast: () => import('../coast/CoastTown.tsx').then((m) => m.coastTown),
  station: () => import('../stationQuarter/StationQuarter.tsx').then((m) => m.stationQuarter),
  lake: () => import('../lakeResort/LakeResort.tsx').then((m) => m.lakeResort),
  park: () => import('../podiumPark/PodiumPark.tsx').then((m) => m.podiumPark),
  corner: () => import('../duskCorner/DuskCorner.tsx').then((m) => m.duskCorner),
  green: () => import('../theGreen/GreenScene.tsx').then((m) => m.theGreen),
};

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

function Camera({ shot }: { readonly shot: DistrictShot }): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useLayoutEffect(() => {
    camera.position.set(...shot.eye);
    camera.lookAt(new Vector3(...shot.at));
    if ('fov' in camera) {
      const aspect = size.width / Math.max(1, size.height);
      camera.fov = aspect < 1.5 ? shot.fov * (1.5 / aspect) ** 0.6 : shot.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, shot, size.width, size.height]);
  return null;
}

function isTier(value: string | null): value is GraphicsTier {
  return value === 'low' || value === 'mid' || value === 'high';
}

function DistrictView({ district }: { readonly district: DistrictModule }): React.JSX.Element {
  const view = query('view') ?? 'street';
  const hour = Number(query('hour'));
  const minute = Number(query('minute') ?? '0');
  const frozen = query('freeze') === '1';
  const showPanel = query('panel') !== 'off';
  const asked = query('tier');
  const tier: GraphicsTier = isTier(asked) ? asked : 'high';
  const settings = GRAPHICS_TIERS[tier];
  const isGame = view === 'game';
  const [close] = useState(devEye);
  const framed: DistrictShot = isGame
    ? gameShot(district.raccoon)
    : (district.shots[view] ?? district.shots['street'] ?? gameShot(district.raccoon));
  const shot = useMemo(
    () => (close === null ? framed : { ...framed, ...close, fov: 24 }),
    [close, framed],
  );
  const minuteOfDay =
    query('hour') !== null && Number.isFinite(hour)
      ? hour * 60 + (Number.isFinite(minute) ? minute : 0)
      : (shot.minute ?? district.bestMinute);
  const viewer = useMemo(() => ({ x: shot.eye[0], z: shot.eye[2] }), [shot]);
  const [cost, setCost] = useState<RenderCost | null>(null);
  const { Scene } = district;

  return (
    <div className="harness" data-testid="districts-harness" data-district={district.id}>
      <Canvas
        shadows={settings.shadows}
        dpr={[1, 2]}
        camera={{ near: 0.1, far: 6000 }}
        gl={{ antialias: !settings.post, toneMapping: AgXToneMapping, toneMappingExposure: 1.05 }}
      >
        <Camera shot={shot} />
        <WorldLens />
        <Scene
          minuteOfDay={minuteOfDay}
          frozen={frozen}
          viewer={viewer}
          raccoon={isGame ? district.raccoon : null}
        />
        {settings.post ? <PostStack settings={settings} /> : null}
        <Measure onSample={setCost} />
      </Canvas>
      {showPanel && (
        <div className="harness__panel">
          <h1 className="harness__title">{district.title}</h1>
          <dl className="harness__stats">
            <div>
              <dt>View</dt>
              <dd>{view}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockAt(minuteOfDay)}</dd>
            </div>
            <div>
              <dt>Tier</dt>
              <dd>{tier}</dd>
            </div>
            <div>
              <dt>Draw calls</dt>
              <dd>{cost?.calls ?? '…'}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{cost?.triangles ?? '…'}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd>{cost?.textures ?? '…'}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

export function DistrictsHarness(): React.JSX.Element {
  const id = query('district') ?? 'coast';
  const Loaded: ComponentType = useMemo(
    () =>
      lazy(async () => {
        const load = LOADERS[id] ?? LOADERS['coast'];
        if (load === undefined) throw new Error('No districts are registered.');
        const district = await load();
        return { default: () => <DistrictView district={district} /> };
      }),
    [id],
  );
  return (
    <Suspense fallback={null}>
      <Loaded />
    </Suspense>
  );
}
