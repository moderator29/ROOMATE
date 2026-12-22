/**
 * The cast on the promenade: the player's own raccoon in front, two
 * housemates behind, in the evening light with their backs to the sea.
 *
 * They are the game's own bodies (`scene/CharacterRig.tsx`), so whoever the
 * player meets here has the face, the fur and the breath he has in the flat.
 * The housemates mind their own business; the player's raccoon looks at the
 * player, and puts his hands on his hips once the menu is up.
 */

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CHARACTERS, getCharacter, type CharacterId } from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { Motion } from '../../scene/motion.ts';
import { CharacterEnvIntensity, OUTDOOR_ENV_INTENSITY } from '../../scene/lighting/characterEnv.ts';
import { useFrontDoor } from '../frontDoorState.ts';

/**
 * The cast stands a little over life size on the title (wave 52): at a
 * phone's 390 px they were three small figures beside the wordmark.
 */
const TITLE_CAST_SCALE = 1.25;

interface MemberProps {
  readonly characterId: CharacterId;
  readonly spot: Spot;
  /** The player's own raccoon: he looks at whoever is holding the phone. */
  readonly lead: boolean;
}

function Member({ characterId, spot, lead }: MemberProps): React.JSX.Element {
  const camera = useThree((state) => state.camera);
  const motion = useMemo<{ readonly current: Motion }>(
    () => ({
      current: {
        x: 0,
        z: 0,
        facing: 0,
        speed: 0,
        action: null,
        expression: lead ? 'happy' : 'neutral',
      },
    }),
    [lead],
  );
  const [x, y, z] = spot.position;
  useFrame(() => {
    if (!lead) return;
    /* The lens as he has it: from his own spot, his own way round, at his size. */
    const dx = camera.position.x - x;
    const dz = camera.position.z - z;
    const sin = Math.sin(-spot.turn);
    const cos = Math.cos(-spot.turn);
    motion.current.lookAt = {
      x: (dx * cos + dz * sin) / TITLE_CAST_SCALE,
      y: (camera.position.y - y) / TITLE_CAST_SCALE,
      z: (dz * cos - dx * sin) / TITLE_CAST_SCALE,
    };
    motion.current.clip = useFrontDoor.getState().beat === 'menu' ? 'hands-hips' : null;
  });
  return (
    <group position={[x, y, z]} rotation-y={spot.turn} scale={TITLE_CAST_SCALE}>
      <CharacterRig characterId={characterId} motion={motion} framed />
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
      <CharacterEnvIntensity value={OUTDOOR_ENV_INTENSITY}>
        {ids.map((id, index) => {
          const spot = (upright ? UPRIGHT_SPOTS : SPOTS)[index];
          if (getCharacter(id).model === null || spot === undefined) return null;
          return <Member key={id} characterId={id} spot={spot} lead={index === 0} />;
        })}
      </CharacterEnvIntensity>
    </group>
  );
}
