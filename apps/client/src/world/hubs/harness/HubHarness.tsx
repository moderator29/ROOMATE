/**
 * The hubs harness: one of the city's hero hubs (`HUBS`) on its own, from
 * the road, the kerb, the doors and the air. A developer tool, like
 * `airport.html`, served by the dev server only.
 *
 * `?hub=harbourlight|central|fernhollow` picks the hub; `?view=` a framing
 * (see `VIEWS`); `?hour=21` the light, so a night still is a night.
 */

import { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { HUBS, HUB_IDS, type HubDef, type HubId } from '@roomate/content';
import { skyAt } from '../../../scene/lighting/timeOfDay.ts';
import { setLandsideNight } from '../../airport/buildings/structureMaterials.ts';
import { HubScene } from '../HubScene.tsx';

type Vec = readonly [number, number, number];
type View = { position: Vec; target: Vec; fov?: number };

/** Framings in the hub's own frame, scaled to its hall. */
function views(hub: HubDef): Readonly<Record<string, View>> {
  const l = hub.hall.length;
  const road = hub.kerbZ + hub.lanes * 3.4;
  return {
    /* Across the road at eye level: the whole front, the name, the kerb. */
    front: {
      position: [-l * 0.12, 1.7, road + 3],
      target: [0, hub.hall.height * 0.62, 0],
      fov: 64,
    },
    /* On the far kerb, low and wide, the vehicles in front. */
    kerb: { position: [l * 0.42, 1.6, road + 4], target: [-l * 0.1, 2.6, hub.kerbZ - 2], fov: 60 },
    /* At the doors under the canopy, looking along the walk. */
    doors: {
      position: [-l * 0.36, 1.8, hub.canopy.depth * 0.7],
      target: [l * 0.1, 1.6, 2],
      fov: 58,
    },
    /* A drone over the road: the roof's shape and what is behind. */
    aerial: {
      position: [l * 0.9, l * 0.85, road + l * 0.9],
      target: [0, 4, -hub.hall.depth * 0.6],
      fov: 45,
    },
  };
}

function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

function hubFromQuery(): HubId {
  const asked = query().get('hub');
  return HUB_IDS.find((id) => id === asked) ?? 'harbourlight';
}

function hourFromQuery(): number {
  const asked = Number(query().get('hour'));
  return Number.isFinite(asked) && asked > 0 ? asked : 13;
}

export function HubHarness(): React.JSX.Element {
  const hub = HUBS[hubFromQuery()];
  const hour = hourFromQuery();
  const night = hour < 6.5 || hour > 18.5;
  const all = views(hub);
  const view = all[query().get('view') ?? 'front'] ??
    all.front ?? { position: [0, 2, 60], target: [0, 4, 0] };
  const sky = useMemo(() => {
    const now = skyAt(hour, [0, 0]);
    const noon = skyAt(13, [0, 0]);
    return {
      sun: `#${now.sun.getHexString()}`,
      sunIntensity: (2.6 * now.sunIntensity) / noon.sunIntensity,
      fill: (0.6 * now.hemisphere) / noon.hemisphere,
      skyColour: `#${now.sky.getHexString()}`,
      ground: `#${now.ground.getHexString()}`,
      backdrop: `#${now.backdrop.getHexString()}`,
    };
  }, [hour]);
  useEffect(() => setLandsideNight(night), [night]);
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        gl={{ antialias: true, toneMapping: NeutralToneMapping }}
        camera={{ fov: view.fov ?? 45, near: 0.3, far: 3000, position: [...view.position] }}
      >
        <color attach="background" args={[sky.backdrop]} />
        <fog attach="fog" args={[sky.backdrop, 220, 1600]} />
        <hemisphereLight args={[sky.skyColour, sky.ground, sky.fill]} />
        <directionalLight
          position={[-80, 120, 110]}
          color={sky.sun}
          intensity={sky.sunIntensity}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-90}
          shadow-camera-right={90}
          shadow-camera-top={90}
          shadow-camera-bottom={-90}
          shadow-camera-far={500}
          shadow-bias={-0.0004}
          shadow-normalBias={0.6}
        />
        <HubScene hub={hub} night={night} minute={hour * 60} />
        <OrbitControls target={[...view.target]} makeDefault />
      </Canvas>
    </div>
  );
}
