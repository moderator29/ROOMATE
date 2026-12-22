/**
 * Dev only: `?frame=apartment` plays the pitch's apartment scene, Flat 3B at
 * 3am with three raccoons (`KITCHEN_3AM`), with no interface on screen but
 * the bubbles. `&hour=15` relights the same scene by day, for the day stills.
 *
 * Everything on screen is worked out from the scene's own clock, which
 * `window.__styleFrame.reset()` sets back to zero; the capture script
 * (`tools/render/style-frame.ts`) steps the browser's clock one frame at a
 * time, so the video is smooth however slow the renderer is.
 */

import { useEffect, useMemo } from 'react';
import { DAY_HOME, DEAD_OF_NIGHT_HOME, FLAT_3B, KITCHEN_3AM, NIGHT_HOME } from '@roomate/content';
import { HouseScene } from '../../scene/HouseScene.tsx';
import { ContainerContents } from '../../scene/things/ContainerContents.tsx';
import {
  DirectedStage,
  sceneClock,
  type SceneClock,
} from '../../comedy/directed/DirectedStage.tsx';

declare global {
  interface Window {
    __styleFrame?: SceneClock;
  }
}

/** `&hour=` relights the scene at another time of day. */
function frameHour(fallback: number): number {
  const raw = Number(new URLSearchParams(window.location.search).get('hour'));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

/** Late evening to dawn is the night look; the rest of the day, the clock's own. */
function isNight(hour: number): boolean {
  return hour < 6 || hour >= 21;
}

export function StyleFrame(): React.JSX.Element {
  const scene = KITCHEN_3AM;
  const hour = frameHour(scene.hour);
  useEffect(() => {
    window.__styleFrame = sceneClock;
    return () => {
      delete window.__styleFrame;
    };
  }, []);
  // The flat as this scene dresses it: what stands in the blocking is struck.
  const set = useMemo(
    () => ({
      ...FLAT_3B,
      objects: FLAT_3B.objects.filter((object) => !scene.struck.includes(object.id)),
    }),
    [scene.struck],
  );
  const room = useMemo(
    () => ({ ...set, objects: [...set.objects, ...scene.dressing] }),
    [set, scene.dressing],
  );
  return (
    <div style={{ height: '100%' }} data-testid="style-frame">
      <HouseScene
        director
        hours={hour}
        focus={[8.6, 0, 2.6]}
        interior={set}
        extras={scene.dressing}
        homeLight={
          hour >= 1 && hour < 5 ? DEAD_OF_NIGHT_HOME : isNight(hour) ? NIGHT_HOME : DAY_HOME
        }
        outside="winter"
      >
        <DirectedStage scene={scene} room={room} />
        <ContainerContents objects={set.objects} chillerStock={scene.fridge} />
      </HouseScene>
    </div>
  );
}
