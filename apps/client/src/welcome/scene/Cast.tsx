/**
 * The cast on the promenade: the player's own raccoon in front, two
 * housemates behind, all of them the approved models, idling in the
 * evening light with their backs to the sea.
 *
 * Each one is measured and seated the way the studio does it (the files do
 * not honour the model contract), and stays hidden until seated so nobody
 * pops in at three times life size.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import type { Group } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTERS, STAGE_FACING, getCharacter, type CharacterId } from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
  type Normalisation,
} from '../../scene/normaliseCharacter.ts';
import { tuneCharacterMaterials } from '../../scene/studio/characterMaterial.ts';

const SEAT_AFTER = 3;
/**
 * The cast stands a little over life size on the title (wave 52): at a
 * phone's 390 px they were three small figures beside the wordmark.
 */
const TITLE_CAST_SCALE = 1.25;
const SEAT_OVER = 18;

interface MemberProps {
  readonly characterId: CharacterId;
  readonly url: string;
  readonly position: readonly [number, number, number];
  /** Radians round from facing the camera. */
  readonly turn: number;
  /** Seconds the idle clip is offset by, so three do not breathe in step. */
  readonly offset: number;
}

function Member({ characterId, url, position, turn, offset }: MemberProps): React.JSX.Element {
  const wrapper = useRef<Group>(null);
  const gltf = useGLTF(url);
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, wrapper);
  const renderer = useThree((state) => state.gl);
  const frames = useRef(0);
  const tallest = useRef<Normalisation | null>(null);
  const seated = useRef(false);

  useEffect(() => {
    tuneCharacterMaterials(scene, renderer, characterId);
    scene.traverse((child) => {
      child.castShadow = true;
    });
  }, [scene, renderer, characterId]);

  useEffect(() => {
    const idle = actions['idle'];
    if (!idle) return;
    idle.reset().play();
    idle.time = offset;
    return () => {
      idle.stop();
    };
  }, [actions, offset]);

  useFrame(() => {
    const group = wrapper.current;
    if (!group || seated.current) return;
    frames.current += 1;
    group.visible = false;
    if (frames.current < SEAT_AFTER) return;
    const n = measureNormalisation(group, CHARACTER_HEIGHT_M);
    if (n.posed && (tallest.current === null || n.measuredHeight > tallest.current.measuredHeight))
      tallest.current = n;
    if (frames.current >= SEAT_OVER) {
      applyNormalisation(group, tallest.current ?? n);
      seated.current = true;
      group.visible = true;
    }
  });

  const facing = STAGE_FACING[characterId] ?? 0;
  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation-y={turn + facing}
      scale={TITLE_CAST_SCALE}
    >
      <group ref={wrapper} visible={false}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

/** The player's raccoon, and the first two other modelled ones. */
export function castFor(player: CharacterId): readonly CharacterId[] {
  const others = CHARACTERS.filter((c) => c.playable && c.model !== null && c.id !== player).map(
    (c) => c.id,
  );
  return [player, ...others.slice(0, 2)];
}

interface Spot {
  readonly position: readonly [number, number, number];
  /** Radians round from facing the camera. */
  readonly turn: number;
}

const SPOTS: readonly Spot[] = [
  /* Spread by bearing from the camera, so no one stands behind another. */
  { position: [5.0, 0.12, 7.3], turn: -0.5 },
  { position: [5.0, 0.12, 3.6], turn: -0.62 },
  { position: [3.8, 0.12, 2.5], turn: -0.2 },
];

/** Closer in, for the narrow shot down the pavement (`UPRIGHT_EYE`). */
const UPRIGHT_SPOTS: readonly Spot[] = [
  { position: [4.75, 0.12, 9.1], turn: 0.1 },
  { position: [5.75, 0.12, 7.2], turn: -0.3 },
  { position: [3.95, 0.12, 6.7], turn: 0.32 },
];

export interface CastProps {
  readonly player: CharacterId;
  readonly upright: boolean;
}

export function Cast({ player, upright }: CastProps): React.JSX.Element {
  const ids = castFor(player);
  return (
    <group>
      {ids.map((id, index) => {
        const url = getCharacter(id).model;
        const spot = (upright ? UPRIGHT_SPOTS : SPOTS)[index];
        if (url === null || spot === undefined) return null;
        return (
          <Member
            key={id}
            characterId={id}
            url={url}
            position={spot.position}
            turn={spot.turn}
            offset={index * 0.7}
          />
        );
      })}
    </group>
  );
}
