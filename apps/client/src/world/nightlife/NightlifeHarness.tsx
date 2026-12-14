/**
 * The nightlife harness: Lampside's quarter, by night or by day, measured.
 *
 * A developer tool, like the traffic harness, and not a screen in the
 * game: Lane 2 has not placed Lampside in the city yet, so this is where
 * the quarter is looked at, shot beside its references and costed.
 * Served by the dev server only; `build:web` never includes it.
 *
 * `?time=night|day`, `?view=corner|lane|parade|door|overview`,
 * `?tier=low|mid|high`, `?day=` the sim day, `?minute=` minutes since
 * midnight, `?panel=off` for a clean picture. The last render cost is also
 * left on `window.__quarterCost` for the screenshot script.
 */

import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { QUARTER_VIEWS, type QuarterViewId } from '@roomate/content';
import { seedFromString } from '@roomate/sim';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { QuarterScene } from './QuarterScene.tsx';
import type { QuarterTier, QuarterTime } from './mood.ts';
import '../transit/harness.css';

declare global {
  interface Window {
    __quarterCost?: RenderCost;
  }
}

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function isView(value: string | null): value is QuarterViewId {
  return value !== null && value in QUARTER_VIEWS;
}

const SEED = seedFromString('lampside');

export function NightlifeHarness(): React.JSX.Element {
  const time: QuarterTime = query('time') === 'day' ? 'day' : 'night';
  const tierAsked = query('tier');
  const tier: QuarterTier = tierAsked === 'low' || tierAsked === 'high' ? tierAsked : 'mid';
  const viewAsked = query('view');
  const view = QUARTER_VIEWS[isView(viewAsked) ? viewAsked : 'corner'];
  /* Saturday by default: the headline night, every venue busy. */
  const day = Number(query('day') ?? '2');
  const minute = Number(query('minute') ?? (time === 'night' ? '1380' : '840'));
  const showPanel = query('panel') !== 'off';
  const [cost, setCost] = useState<RenderCost | null>(null);

  const record = (sample: RenderCost): void => {
    window.__quarterCost = sample;
    setCost(sample);
  };

  return (
    <div className="harness">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1 }}
        camera={{ fov: 50, near: 0.3, far: 1400, position: [...view.position] }}
        onCreated={({ camera }) => camera.lookAt(view.target[0], view.target[1], view.target[2])}
      >
        <QuarterScene
          time={time}
          tier={tier}
          day={Number.isFinite(day) ? day : 2}
          minute={Number.isFinite(minute) ? minute : 1380}
          seed={SEED}
          viewer={{ x: view.position[0], z: view.position[2] }}
        />
        <Measure onSample={record} />
      </Canvas>
      {showPanel && cost !== null && (
        <div className="harness__panel">
          <h1 className="harness__title">Lampside</h1>
          <dl className="harness__stats">
            <div>
              <dt>Draw calls</dt>
              <dd>{cost.calls}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{cost.triangles}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd>{cost.textures}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
