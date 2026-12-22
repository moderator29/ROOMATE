/**
 * His boxes. Card that has been carried up a flight of stairs: a little
 * bulged, its corners knocked in, taped shut and written on.
 *
 * The big one says what the raccoon standing here gives it to say, and jumps
 * as he stops if there is nothing in it (`STAGE_ARRIVALS`). The one marked
 * socks shuffles now and then, because it is not socks.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, MathUtils, Vector3, type BufferGeometry, type Mesh } from 'three';
import { STAGE_HOME, arrivalOf, type CharacterId } from '@roomate/content';
import { useCalm } from './calm.ts';
import { shuffleAt, type HallCues } from './hallCues.ts';
import { setMaterial } from './moveInMaterial.ts';
import { setWords } from './setWords.ts';

const { boxes, alive, leave } = STAGE_HOME;

type MovingBox = (typeof boxes)[number];

/** A number from 0 to 1 that is the same for the same corner every time. */
const knock = (seed: number): number => {
  const value = Math.sin(seed * 91.7) * 43758.5453;
  return value - Math.floor(value);
};

/** A box that has been used: sides bowed out by what is in it, corners pushed in. */
export function cardBox(width: number, height: number, depth: number): BufferGeometry {
  const box = new BoxGeometry(width, height, depth, 10, 10, 10);
  const at = box.getAttribute('position');
  const half = new Vector3(width / 2, height / 2, depth / 2);
  const point = new Vector3();
  const crush = 0.055;
  for (let i = 0; i < at.count; i += 1) {
    point.fromBufferAttribute(at, i);
    const share = point.clone().divide(half);
    const bow = 0.007;
    point.x += Math.sign(share.x) * bow * (1 - share.y ** 2) * (1 - share.z ** 2) * share.x ** 2;
    point.z += Math.sign(share.z) * bow * (1 - share.y ** 2) * (1 - share.x ** 2) * share.z ** 2;
    point.y -= share.y > 0.99 ? 0.004 * (1 - share.x ** 2) * (1 - share.z ** 2) : 0;
    /* Each corner has its own knock; a foot never lifts off what it stands on. */
    const corner = new Vector3(Math.sign(share.x), Math.sign(share.y), Math.sign(share.z));
    const near = point.distanceTo(corner.clone().multiply(half));
    if (near < crush && corner.y > 0) {
      const deep = 0.006 + 0.014 * knock(corner.x * 3 + corner.z * 7 + width * 50);
      point.addScaledVector(corner, -deep * (1 - near / crush));
    }
    at.setXYZ(i, point.x, point.y, point.z);
  }
  box.computeVertexNormals();
  return box;
}

interface BoxProps {
  readonly box: MovingBox;
  readonly says: readonly string[];
  readonly empty: boolean;
  readonly cues: HallCues;
}

function Box({ box, says, empty, cues }: BoxProps): React.JSX.Element {
  const [width, height, depth] = box.size;
  const on = 'on' in box ? box.on : 0;
  const occupied = 'occupied' in box;
  const his = 'his' in box;
  const mesh = useRef<Mesh>(null);
  const card = useMemo(() => cardBox(width, height, depth), [width, height, depth]);
  const words = says.join('\n');
  const material = useMemo(
    () =>
      setMaterial({
        surface: 'card',
        colour: STAGE_HOME.card,
        second: STAGE_HOME.tape,
        third: STAGE_HOME.ink,
        fourth: STAGE_HOME.cardEdge,
        size: [width, height, depth],
        words:
          words === ''
            ? null
            : setWords(
                words.split('\n'),
                width / height,
                0.38,
                words.includes('\n') ? 0.2 : 0.25,
                -0.04,
                his ? 0.43 : 0.5,
                his ? 0.74 : 0.84,
              ),
      }),
    [words, his, width, height, depth],
  );
  const calm = useCalm();
  useFrame((state) => {
    const it = mesh.current;
    if (calm || it === null) return;
    const clock = state.clock.elapsedTime;
    let up = 0;
    let swing = 0;
    if (occupied) {
      const at = shuffleAt(clock, alive.box);
      swing = Math.sin(at * Math.PI * 7) * Math.sin(at * Math.PI);
      up = Math.abs(swing) * alive.box.hop;
    } else if (empty && cues.landedAt !== null) {
      /* One light jump and a smaller one after it. */
      const at = (clock - cues.landedAt) / alive.empty.for;
      if (at > 0 && at < 1) {
        const second = at > 0.62;
        const hop = second ? (at - 0.62) / 0.38 : at / 0.62;
        up = 4 * hop * (1 - hop) * alive.empty.up * (second ? 0.28 : 1);
        swing = Math.sin(at * Math.PI * 2) * (1 - at);
      }
    }
    const { carried } = cues;
    if ((his || occupied) && carried.up > 0) {
      /* In his arms: the big one against his chest, the socks riding on top and not quite with it. */
      const rides = occupied ? Math.sin(clock * 13) * 0.05 * carried.up : 0;
      const ahead = leave.ahead;
      const lift = carried.up;
      it.position.set(
        MathUtils.lerp(box.at[0], carried.x + Math.sin(carried.heading) * ahead, lift),
        MathUtils.lerp(on, on + leave.height, lift) + height / 2,
        MathUtils.lerp(box.at[1], carried.z + Math.cos(carried.heading) * ahead, lift),
      );
      const round = Math.atan2(
        Math.sin(carried.heading + Math.PI - box.turn),
        Math.cos(carried.heading + Math.PI - box.turn),
      );
      it.rotation.set(0, box.turn + round * lift, rides);
      return;
    }
    it.rotation.set(0, box.turn + swing * alive.box.twist, swing * alive.box.tilt);
    it.position.set(box.at[0], on + height / 2 + up, box.at[1]);
  });
  return (
    <mesh
      ref={mesh}
      geometry={card}
      material={material}
      position={[box.at[0], on + height / 2, box.at[1]]}
      rotation={[0, box.turn, 0]}
      castShadow
      receiveShadow
    />
  );
}

export function MoveInBoxes({
  characterId,
  cues,
}: {
  readonly characterId: CharacterId;
  readonly cues: HallCues;
}): React.JSX.Element {
  const arrival = arrivalOf(characterId);
  return (
    <>
      {boxes.map((box) => {
        const his = 'his' in box;
        return (
          <Box
            key={`${String(box.at[0])},${String(box.at[1])}`}
            box={box}
            says={his ? arrival.boxSays : 'words' in box ? [box.words] : []}
            empty={his && arrival.boxIsEmpty === true}
            cues={cues}
          />
        );
      })}
    </>
  );
}
