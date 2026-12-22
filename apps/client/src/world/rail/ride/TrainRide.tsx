/**
 * The train journey in play (`state/trainRide.ts`): the ride's canvas,
 * mounted by the game in place of the place he left, and loaded only then.
 * Its frames are the journey's clock, so the ride and the arrival can never
 * disagree.
 */

import { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ACESFilmicToneMapping, Color } from 'three';
import type { CharacterId, Outfit } from '@roomate/content';
import { useGameStore } from '../../../game/store.ts';
import { useGraphicsTier } from '../../../render/graphicsTier.ts';
import { PlaceComing } from '../../../perf/PlaceComing.tsx';
import { WorldWarmUp } from '../../../perf/WorldWarmUp.tsx';
import { worldPending } from '../../../perf/worldLoad.ts';
import { useTrainRide } from '../../../state/trainRide.ts';
import { TrainRideScene } from './TrainRideScene.tsx';
import { WorldLens } from '../../../film4/WorldLens.tsx';

/** Spends each drawn frame on the ride and the journey. */
function Clock({ secondsRef }: { readonly secondsRef: { current: number } }): null {
  useFrame((_, delta) => {
    /* Behind its door nothing has happened yet. */
    if (worldPending()) return;
    useTrainRide.getState().advance(delta);
    secondsRef.current = useTrainRide.getState().seconds;
  });
  return null;
}

export function TrainRide({
  characterId,
  worn,
}: {
  readonly characterId: CharacterId;
  readonly worn?: Outfit | undefined;
}): React.JSX.Element | null {
  const riding = useTrainRide((s) => s.riding);
  /* The light is the hour he set off at: it does not turn to night mid-ride. */
  const [hour] = useState(() => Math.round(useGameStore.getState().clock.minuteOfDay / 60));
  const tier = useGraphicsTier().tier;
  const secondsRef = useRef(useTrainRide.getState().seconds);
  if (riding === null) return null;
  return (
    <Canvas
      resize={{ offsetSize: true }}
      shadows={tier === 'low' ? false : 'percentage'}
      dpr={[1, 2]}
      camera={{ near: 0.05, far: 1800 }}
      gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.9 }}
      scene={{ background: new Color('#bcd4e6') }}
      data-testid="train-ride"
    >
      <Clock secondsRef={secondsRef} />
      <WorldWarmUp post={false} />
      <Suspense fallback={<PlaceComing />}>
        <TrainRideScene
          secondsRef={secondsRef}
          cruiseSeconds={riding.cruiseSeconds}
          fromName={riding.fromName}
          toName={riding.toName}
          characterId={characterId}
          worn={worn}
          hour={hour}
          tier={tier}
        />
      </Suspense>
      <WorldLens />
    </Canvas>
  );
}
