import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { characterIdSchema } from '@roomate/shared';
import {
  BUILD_RANGE,
  DEFAULT_BUILD,
  DEFAULT_CHARACTER_ID,
  MESS_STATES,
  INTERIORS,
  MOVEMENT,
  messObjects,
  type CharacterBuild,
  type InteriorObjectDef,
  type MessId,
} from '@roomate/content';
import { HouseScene } from '../scene/HouseScene.tsx';
import { CharacterRig, useStaticMotion } from '../scene/CharacterRig.tsx';
import { exposeStatsForDebug, perfStats } from '../perf/stats.ts';

export interface RoomPreviewProps {
  readonly query: URLSearchParams;
}

/** Dev only: one raccoon of a given build, standing still for a screenshot. */
function Standing({
  characterId,
  x,
  z,
  build,
}: {
  readonly characterId: string;
  readonly x: number;
  readonly z: number;
  readonly build?: CharacterBuild;
}): React.JSX.Element {
  const motion = useStaticMotion(x, z, 160);
  const picked = characterIdSchema.safeParse(characterId);
  return (
    <CharacterRig
      characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID}
      motion={motion}
      build={build}
    />
  );
}

/**
 * The builds the founder asked to see, side by side at one camera. They
 * stand on the diagonal the camera looks along, so all four are the same
 * distance away and perspective cannot flatter one of them.
 */
const LINE_UP: readonly {
  readonly x: number;
  readonly z: number;
  readonly build: CharacterBuild;
}[] = [
  { x: 4.1, z: 3.5, build: { height: BUILD_RANGE.height.min, girth: 0.95 } },
  { x: 4.75, z: 2.85, build: DEFAULT_BUILD },
  { x: 5.4, z: 2.2, build: { height: BUILD_RANGE.height.max, girth: 1.02 } },
  { x: 6.05, z: 1.55, build: { height: 0.94, girth: BUILD_RANGE.girth.max } },
];

/**
 * Dev only: what the preview costs, for a spec to read.
 *
 * `AdaptiveQuality` reports the same two numbers in the game, but it also
 * moves the pixel ratio when the frame rate sags — and this container
 * renders in software, so in here it would quietly halve the resolution of
 * every screenshot taken through the preview. This reads the counters and
 * changes nothing.
 */
function CostMeter(): null {
  const gl = useThree((state) => state.gl);
  useEffect(exposeStatsForDebug, []);
  useFrame(() => {
    perfStats.drawCalls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;
  });
  return null;
}

/**
 * Dev only: how dirty to draw the flat, from `?mess=`.
 *
 * `?mess=100` is a spotless flat and `?mess=0` one that has been let go
 * completely; `?faults` adds the five breakages on top, which nothing in
 * the sim reports yet. It is the pair of shots that proves this lane: the
 * same room, the same camera, clean and filthy.
 */
function messFrom(query: URLSearchParams): readonly InteriorObjectDef[] {
  const raw = query.get('mess');
  if (raw === null) return [];
  const cleanliness = Number(raw);
  if (!Number.isFinite(cleanliness)) return [];
  const faults: readonly MessId[] = query.has('faults')
    ? MESS_STATES.filter((state) => state.cause.kind === 'fault').map((state) => state.id)
    : [];
  return messObjects({ cleanliness, faults });
}

/** Dev only: the room with one raccoon in it, for screenshots and eyeballing. */
export function RoomPreview({ query }: RoomPreviewProps): React.JSX.Element {
  const picked = characterIdSchema.safeParse(query.get('character'));
  const characterId = picked.success ? picked.data : DEFAULT_CHARACTER_ID;
  const gait = query.get('gait');
  const motion = useStaticMotion(5.2, 2.6, 160);
  motion.current.speed =
    gait === 'run' ? MOVEMENT.runSpeed : gait === 'walk' ? MOVEMENT.walkSpeed : 0;
  const mess = useMemo(() => messFrom(query), [query]);
  /* `?room&place=<place id>` shows any interior the world has, not only the flat. */
  const interior = INTERIORS[query.get('place') ?? ''];
  const aim: readonly [number, number, number] =
    interior === undefined ? [5.2, 0, 2.6] : [interior.width / 2, 0, interior.depth / 2];

  return (
    <div style={{ height: '100%' }} data-testid="house-scene">
      <HouseScene
        plan={query.has('plan')}
        focus={aim}
        extras={mess}
        {...(interior === undefined ? {} : { interior })}
      >
        <CostMeter />
        {query.has('builds') ? (
          LINE_UP.map((entry) => (
            <Standing
              key={entry.x}
              characterId={characterId}
              x={entry.x}
              z={entry.z}
              build={entry.build}
            />
          ))
        ) : (
          <CharacterRig characterId={characterId} motion={motion} />
        )}
      </HouseScene>
    </div>
  );
}
