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
 */

import { useEffect, useRef, useState } from 'react';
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
  return (
    <div
      data-rm="day"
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

export function GarmentSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const itemIds = (query.get('garments') ?? '').split(',').filter((id) => id !== '');
  const wearer = castId(query.get('on'), 'student');
  const source = castId(query.get('beside'), 'banker');
  const pose = POSES.find((one) => one === query.get('pose')) ?? 'idle';
  const turn = ((Number(query.get('turn') ?? '35') || 35) * Math.PI) / 180;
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
      setDressed(liftedOnNow());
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
