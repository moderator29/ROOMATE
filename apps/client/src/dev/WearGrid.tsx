/**
 * Dev only: the accessory grid. Every modelled raccoon in a row, facing the
 * camera, all wearing the one item `?weargrid=` names.
 *
 * A thing that shows on the cook and sinks into the Boss's fur is found
 * here, one look along the row, before anybody buys it. A new raccoon joins
 * the row the day its model is set in `packages/content`, so a fresh Meshy
 * model is checked against every accessory without anybody remembering to.
 * `tests/e2e/wear-grid.spec.ts` photographs it once per head and face item.
 */

import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  PLAYABLE_CHARACTERS,
  WORK_COSTUMES,
  garmentFor,
  wearableFor,
  workerForCast,
  type CharacterId,
  type CostumeId,
  type Outfit,
} from '@roomate/content';
import { Box3, SkinnedMesh, type Object3D } from 'three';
import { CharacterRig, useStaticMotion } from '../scene/CharacterRig.tsx';
import { exposeStatsForDebug, perfStats } from '../perf/stats.ts';

/** Metres between two raccoons in the row: one fluffy head's width and a gap. */
const SPACING = 1.25;
/** The most raccoons in one row, and how far behind the first the second stands. */
const ROW_MAX = 10;
const ROW_GAP = 2.2;
/** The phone's width over its height: the framing is set for it, and pulled back on squarer screens. */
const WIDEST = 844 / 390;

function aspectOf(): number {
  return window.innerWidth / Math.max(1, window.innerHeight);
}

function Standing({
  characterId,
  x,
  z,
  worn,
  facing,
}: {
  readonly characterId: (typeof PLAYABLE_CHARACTERS)[number]['id'];
  readonly x: number;
  readonly z: number;
  readonly worn: Outfit;
  readonly facing: number;
}): React.JSX.Element {
  /* Facing the camera, which stands on +Z looking back down the row, or
     turned away from it when what is being judged is worn on the back. */
  const motion = useStaticMotion(x, z, facing);
  return <CharacterRig characterId={characterId} motion={motion} worn={worn} />;
}

function Meter(): null {
  const gl = useThree((state) => state.gl);
  useEffect(exposeStatsForDebug, []);
  useFrame(() => {
    perfStats.drawCalls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;
  });
  return null;
}

/** What the grid found, for `tests/e2e/wear-grid.spec.ts` to read. */
export interface WearGridCheck {
  /** Raccoons in the row. */
  readonly cast: number;
  /** Worn things drawn, one per raccoon when all is well. */
  readonly pieces: number;
  /** Of those, how many touch a raccoon's body rather than hang in the air. */
  readonly onBody: number;
  /** Of those, how many have a size: a thing scaled to nothing is not worn. */
  readonly sized: number;
}

declare global {
  interface Window {
    __wearGridCheck?: WearGridCheck;
  }
}

const PIECE_BOX = new Box3();
const BODY_BOX = new Box3();

/**
 * Every half second, checks that each worn thing touches the raccoon wearing
 * it. A cap floating off the side of a head, or sunk into nothing, fails
 * here before a person has to spot it in a screenshot.
 */
function Checker({ itemId }: { readonly itemId: string }): null {
  const scene = useThree((state) => state.scene);
  const since = useRef(0);
  useFrame((_, dt) => {
    since.current += dt;
    if (since.current < 0.5) return;
    since.current = 0;
    const pieces: Object3D[] = [];
    const bodies: Box3[] = [];
    scene.traverse((child) => {
      if (child.name === `worn-${itemId}`) pieces.push(child);
      if (child instanceof SkinnedMesh) {
        /* Skinned, so the box is the pose the raccoon is in, not its bind pose. */
        child.computeBoundingBox();
        if (child.boundingBox !== null)
          bodies.push(child.boundingBox.clone().applyMatrix4(child.matrixWorld));
      }
    });
    let onBody = 0;
    let sized = 0;
    for (const piece of pieces) {
      PIECE_BOX.setFromObject(piece);
      if (PIECE_BOX.isEmpty()) continue;
      if (PIECE_BOX.max.x - PIECE_BOX.min.x > 0.02) sized += 1;
      if (bodies.some((body) => BODY_BOX.copy(body).intersectsBox(PIECE_BOX))) onBody += 1;
    }
    window.__wearGridCheck = {
      cast: PLAYABLE_CHARACTERS.length,
      pieces: pieces.length,
      onBody,
      sized,
    };
  });
  return null;
}

/**
 * What a cast member wears on their own main shift (`docs/design/CAST-AT-WORK.md`):
 * the costume of the first rota line that has one, main jobs before side
 * jobs. Nothing over their own look when their own look is the uniform.
 */
export function shiftCostumeFor(characterId: CharacterId): Outfit {
  const rota = workerForCast(characterId)?.rota ?? [];
  const ordered = [
    ...rota.filter((line) => line.side !== true),
    ...rota.filter((line) => line.side === true),
  ];
  const costume = ordered.find((line) => line.costume !== null)?.costume ?? null;
  return costume === null ? {} : WORK_COSTUMES[costume];
}

export function WearGrid({
  itemId,
  from = 'front',
  only = '',
}: {
  readonly itemId: string;
  /** `back` turns the row away from the camera: a pack is judged from behind. */
  readonly from?: string;
  /** Comma-separated character ids: a short row, close up, to judge a fit. */
  readonly only?: string;
}): React.JSX.Element {
  /* Degrees: `useStaticMotion` takes them that way round. */
  const facing = from === 'back' ? 180 : 0;
  const slot = wearableFor(itemId)?.slot ?? garmentFor(itemId)?.slot;
  /* `?weargrid=costume:site-crew` dresses the row in a whole work costume. */
  const costume = itemId.startsWith('costume:')
    ? WORK_COSTUMES[itemId.slice('costume:'.length) as CostumeId]
    : undefined;
  const worn: Outfit = costume ?? (slot === undefined ? {} : { [slot]: itemId });
  /* `?weargrid=atwork` dresses each raccoon for their own shift instead. */
  const atWork = itemId === 'atwork';
  const picked = only.split(',').filter((id) => id !== '');
  const cast =
    picked.length === 0
      ? PLAYABLE_CHARACTERS
      : PLAYABLE_CHARACTERS.filter((character) => picked.includes(character.id));
  /*
   * Two staggered rows once the cast outgrows one: eighteen raccoons in a
   * single file are forty pixels each on a phone, too small to judge a cap.
   */
  const rows = cast.length > ROW_MAX ? 2 : 1;
  const perRow = Math.ceil(cast.length / rows);
  const half = ((perRow - 1) * SPACING) / 2;
  const placeOf = (i: number): { x: number; z: number } => {
    const row = Math.floor(i / perRow);
    return { x: (i % perRow) * SPACING - half + row * (SPACING / 2), z: -row * ROW_GAP };
  };
  return (
    <div style={{ height: '100%', background: '#cfdcc4' }} data-testid="wear-grid">
      <Canvas
        camera={{
          position: [
            0,
            1.6 + (rows - 1) * 2.9,
            (perRow * 0.9 * WIDEST) / Math.min(WIDEST, aspectOf()),
          ],
          fov: 38,
        }}
        onCreated={({ camera }) => camera.lookAt(0, 0.5, -(rows - 1) * ROW_GAP * 0.5)}
      >
        <Meter />
        <Checker itemId={itemId} />
        <ambientLight intensity={1.4} />
        <directionalLight position={[2, 6, 5]} intensity={1.6} />
        <Suspense fallback={null}>
          {cast.map((character, i) => (
            <Standing
              key={character.id}
              characterId={character.id}
              x={placeOf(i).x}
              z={placeOf(i).z}
              worn={atWork ? shiftCostumeFor(character.id) : worn}
              facing={facing}
            />
          ))}
        </Suspense>
      </Canvas>
    </div>
  );
}
