/**
 * Dev only: a lifted garment (`tools/garments`) on the design lane's stage.
 *
 *   ?garments=full-suit&on=student&beside=banker
 *
 * Top row, the raccoon the cloth came off, as approved. Bottom row, another
 * raccoon wearing it. Front and three-quarter, on the calibrated stage the
 * creator, the wardrobe and the till all use, so what is judged here is what
 * a player sees. `pose` and `turn` (degrees) change the stance and the angle;
 * `close` shows the two three-quarter views alone, twice the size. `bare-feet`
 * among the garments takes the wearer's own shoes off and gives him feet.
 *
 * Each cell carries `data-who` and, once he is dressed, `data-marks`: where
 * his neck, wrists and ankles are in the picture, so a close crop is cut at
 * the collar, the cuff and the hem and never guessed at. A `#turn=180` turns
 * everyone where they stand, without loading the page again.
 */

import { useEffect, useRef, useState } from 'react';
import { invalidate } from '@react-three/fiber';
import { Vector3, type Camera, type SkinnedMesh, type WebGLRenderer } from 'three';
import {
  CHARACTERS,
  LIFTED_MODELS,
  slotFor,
  type CharacterId,
  type Outfit,
  type WearSlot,
} from '@roomate/content';
import { liftedOnNow, wearOver } from '../scene/LiftedGarment.tsx';
import { RaccoonStage, type StageClip, type StageTurn } from '../scene/studio/RaccoonStage.tsx';

const POSES: readonly StageClip[] = ['idle', 'walk', 'run', 'lean', 'stand-use'];

/**
 * The outfit by slot. Not `equip`: that knows hats and chains only, and
 * would drop a garment (reported to commerce).
 */
function outfitOf(itemIds: readonly string[]): Outfit {
  const outfit: Partial<Record<WearSlot, string>> = {};
  for (const itemId of itemIds) {
    const slot = slotFor(itemId) ?? LIFTED_MODELS[itemId]?.slots[0];
    if (slot !== undefined) outfit[slot] = itemId;
  }
  return outfit;
}

/** The joints a close crop is cut at: the collar, the cuffs and the hems. */
const MARKS = ['Neck', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'] as const;

const marked = new WeakSet<SkinnedMesh>();

/** Writes where a dressed raccoon's `MARKS` are on the page to the cell he stands in. */
function mark(mesh: SkinnedMesh): void {
  if (marked.has(mesh)) return;
  marked.add(mesh);
  const at = new Vector3();
  mesh.onBeforeRender = (renderer: WebGLRenderer, _scene, camera: Camera) => {
    const cell = renderer.domElement.closest<HTMLElement>('[data-who]');
    if (cell === null) return;
    const box = renderer.domElement.getBoundingClientRect();
    const marks: Record<string, readonly [number, number]> = {};
    for (const bone of mesh.skeleton.bones) {
      const name = MARKS.find((one) => bone.name.replace(/^mixamorig:?/, '') === one);
      if (name === undefined) continue;
      at.setFromMatrixPosition(bone.matrixWorld).project(camera);
      marks[name] = [
        Math.round(box.left + ((at.x + 1) / 2) * box.width),
        Math.round(box.top + ((1 - at.y) / 2) * box.height),
      ];
    }
    cell.dataset['marks'] = JSON.stringify(marks);
  };
  /* A still stage has drawn its last frame already: one more, to write them. */
  invalidate();
}

function Cell({
  who,
  worn,
  facing,
  clip,
  moving,
  onSeated,
}: {
  readonly who: CharacterId;
  readonly worn: Outfit;
  readonly facing: number;
  readonly clip: StageClip;
  readonly moving: boolean;
  readonly onSeated: () => void;
}): React.JSX.Element {
  const turn = useRef<StageTurn>({ yaw: facing, dragging: false });
  useEffect(() => {
    turn.current.yaw = facing;
    /* A stage of its own on this page draws on demand: ask them all for a frame. */
    invalidate();
  }, [facing]);
  return (
    <div
      data-rm="day"
      data-who={who}
      style={{ position: 'relative', minWidth: 0, minHeight: 0, overflow: 'hidden' }}
    >
      <RaccoonStage
        characterId={who}
        animated={moving}
        clip={clip}
        turn={turn}
        rock={false}
        worn={worn}
        set="day"
        onSeated={onSeated}
      />
    </div>
  );
}

function castId(asked: string | null, otherwise: CharacterId): CharacterId {
  return CHARACTERS.find((character) => character.id === asked)?.id ?? otherwise;
}

/** The angle a `#turn=180` asks for, in degrees, or null. */
function turnOf(hash: string): number | null {
  const asked = new URLSearchParams(hash.slice(1)).get('turn');
  return asked === null || !Number.isFinite(Number(asked)) ? null : Number(asked);
}

export function GarmentSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const itemIds = (query.get('garments') ?? '').split(',').filter((id) => id !== '');
  const wearer = castId(query.get('on'), 'student');
  const source = castId(query.get('beside'), 'banker');
  const pose = POSES.find((one) => one === query.get('pose')) ?? 'idle';
  const [turned, setTurned] = useState(() => turnOf(window.location.hash));
  useEffect(() => {
    const read = (): void => {
      setTurned(turnOf(window.location.hash));
      /* Asked for the angle he is already at, he is still drawn again. */
      invalidate();
    };
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('hashchange', read);
    };
  }, []);
  const turn = ((turned ?? Number(query.get('turn') ?? '35')) * Math.PI) / 180;
  const moving = query.get('moving') !== null;
  /* `over=denim-jacket`: a jacket over whatever top is worn (see `wearOver`). */
  wearOver(query.get('over'));
  const worn = outfitOf(itemIds);
  /* How many garments are on, for whoever is taking the picture to wait for. */
  const [dressed, setDressed] = useState(0);
  /* Which cells have their raccoon measured and standing on the ground. */
  const [seated, setSeated] = useState<readonly number[]>([]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const on = liftedOnNow();
      setDressed(on.size);
      on.forEach(mark);
    }, 500);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const close = query.get('close') !== null;
  const all: readonly { who: CharacterId; worn: Outfit; facing: number }[] = [
    { who: source, worn: {}, facing: 0 },
    { who: source, worn: {}, facing: turn },
    { who: wearer, worn, facing: 0 },
    { who: wearer, worn, facing: turn },
  ];
  /* `cast=a,b,c`: the garment on each of them (up to eight), turned, as a catalogue sheet. */
  const cast = (query.get('cast') ?? '')
    .split(',')
    .map((id) => CHARACTERS.find((character) => character.id === id)?.id)
    .filter((id): id is CharacterId => id !== undefined)
    .slice(0, 8);
  const cells =
    cast.length > 0
      ? cast.map((who) => ({ who, worn, facing: turn }))
      : close
        ? all.filter((cell) => cell.facing !== 0)
        : all;
  return (
    <div
      data-testid="garment-sheet"
      data-dressed={dressed}
      data-seated={seated.length}
      data-cells={cells.length}
      style={{
        height: '100%',
        display: 'grid',
        gridTemplateColumns: cast.length > 0 || !close ? '1fr 1fr' : '1fr',
        gridTemplateRows: `repeat(${String(Math.ceil(cells.length / (cast.length > 0 || !close ? 2 : 1)))}, 1fr)`,
      }}
    >
      {cells.map((cell, at) => (
        <Cell
          key={`${cell.who}-${String(at)}`}
          who={cell.who}
          worn={cell.worn}
          facing={cell.facing}
          clip={pose}
          moving={moving}
          onSeated={() => {
            setSeated((now) => (now.includes(at) ? now : [...now, at]));
          }}
        />
      ))}
    </div>
  );
}
