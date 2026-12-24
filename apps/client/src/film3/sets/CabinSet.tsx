/**
 * The airliner's cabin (`world/airport/cabin/AirlinerCabin.tsx`, the game's
 * own, with its passengers and crew), twice:
 *
 * - 106.0 to 116.2 s, on the ground: the armrest war in row 15 and the
 *   window-blind war in row 16, the blind going down and up on the beat.
 * - 176.6 to 181.6 s, home in the air: the Freeloader, sunburnt, stiff in
 *   his seat, and the Gym Bro's finger coming for his arm.
 *
 * The crew sit on the seats the cabin's own passengers leave free; a few
 * more travellers fill the rows round them, so the cabin reads full.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX, type CharacterId } from '@roomate/content';
import { AirlinerCabin } from '../../world/airport/cabin/AirlinerCabin.tsx';
import { SeatedRaccoon } from '../../world/airport/cabin/CabinPeople.tsx';
import { cabinSeatFrame } from '../../world/airport/cabin/cabinSeat.ts';
import { wallX } from '../../world/airport/cabin/cabinKit.ts';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { MotionRef } from '../../scene/motion.ts';
import { Actors, act, motionAt, sit, type Cast } from '../cast.tsx';
import { filmSeconds, smooth } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

/** Row 15 (index 14) and row 16 (index 15), the left block, window to aisle. */
const FRONT = 14;
const BACK = 15;

const SEATS: Readonly<Record<Who, readonly [number, number]>> = {
  gymbro: [FRONT, 0],
  freeloader: [FRONT, 1],
  boss: [FRONT, 2],
  billpayer: [BACK, 0],
  nightowl: [BACK, 1],
};

/** Travellers round the crew, so the rows read full. */
const FILLERS: readonly (readonly [number, number, CharacterId])[] = [
  [13, 4, 'nurse'],
  [14, 3, 'student'],
  [14, 5, 'rider'],
  [15, 4, 'cook'],
  [16, 0, 'banker'],
  [16, 2, 'techbro'],
  [16, 5, 'musician'],
  [17, 1, 'shopkeeper'],
];

/** Everybody this film seats, for the cabin's own crowd to leave those seats alone. */
const SEATED = [
  ...FILLERS.map(([row, seat, who]) => ({ row, seat, who })),
  ...(Object.keys(SEATS) as Who[]).map((who) => ({ row: SEATS[who][0], seat: SEATS[who][1], who })),
];

function seatZ(row: number): number {
  return cabinRowZ(row) + C.sitForward;
}

/** The window-blind war is filmed from where row 15's heads are: they are off the set for it. */
const BACK_ROW_FROM = 112.15;
const OFF_SET_Y = -8;

/** Over the seat backs of the row ahead, looking back at a seat's face. */
function faceCam(row: number, seat: number, dx = 0, lean = 0): readonly [number, number, number] {
  return [cabinSeatX(seat) + dx, 1.44 + lean, seatZ(row) + 1.2];
}
function face(row: number, seat: number): readonly [number, number, number] {
  return [cabinSeatX(seat), 1.02, seatZ(row)];
}

const GROUND_SHOTS: readonly Shot[] = [
  {
    from: 106.0,
    to: 108.98,
    drift: 0.006,
    keys: [
      { t: 106.0, pos: faceCam(FRONT, 1, 0.1), look: face(FRONT, 0.6), fov: 46 },
      { t: 108.98, pos: faceCam(FRONT, 1, 0.05), look: face(FRONT, 0.6), fov: 40 },
    ],
  },
  {
    from: 108.98,
    to: 112.15,
    drift: 0.006,
    keys: [
      { t: 108.98, pos: faceCam(FRONT, 0, -0.2), look: face(FRONT, 0), fov: 40 },
      { t: 112.15, pos: faceCam(FRONT, 0, -0.18), look: face(FRONT, 0), fov: 35 },
    ],
  },
  {
    from: BACK_ROW_FROM,
    to: 116.2,
    drift: 0.006,
    keys: [
      {
        t: BACK_ROW_FROM,
        pos: faceCam(BACK, 1, -0.05),
        look: [1.3, 1.06, seatZ(BACK) + 0.05],
        fov: 46,
      },
      { t: 116.2, pos: faceCam(BACK, 1, -0.02), look: [1.3, 1.06, seatZ(BACK) + 0.05], fov: 42 },
    ],
  },
];

const HOME_SHOTS: readonly Shot[] = [
  {
    from: 176.6,
    to: 181.6,
    drift: 0.006,
    keys: [
      { t: 176.6, pos: faceCam(FRONT, 1, -0.24, 0.2), look: face(FRONT, 1), fov: 44 },
      { t: 181.6, pos: faceCam(FRONT, 1, -0.2, 0.16), look: face(FRONT, 1), fov: 37 },
    ],
  },
];

/** The blind on the Bill-Payer's window: down, up, down again. */
function blindShare(t: number): number {
  const down = smooth(t, 112.45, 113.05);
  const up = smooth(t, 114.55, 114.95);
  const again = smooth(t, 115.45, 115.9);
  return Math.max(0, Math.min(1, down - up + again));
}

function Blind({ row }: { readonly row: number }): React.JSX.Element {
  const mesh = useRef<Mesh>(null);
  const h = C.windowSize[1];
  const x = wallX(C.windowY) - 0.03 - 0.022;
  const top = C.windowY + h / 2;
  useFrame(() => {
    const m = mesh.current;
    if (m === null) return;
    const share = Math.max(0.001, blindShare(filmSeconds()));
    m.scale.y = share;
    m.position.y = top - (h * share) / 2;
  });
  return (
    <mesh ref={mesh} position={[x, top, cabinRowZ(row) + 0.3]}>
      <boxGeometry args={[0.006, h, C.windowSize[0] + 0.01]} />
      <meshStandardMaterial color="#e8e4dc" roughness={0.8} />
    </mesh>
  );
}

/** A cabin crew member walking the aisle behind the rows, checking belts. */
function AisleCrew({ from }: { readonly from: number }): React.JSX.Element {
  const motion = useMemo<MotionRef>(
    () => ({
      current: { x: 0, z: cabinRowZ(18), facing: 0, speed: 0, action: null, clip: 'talk' },
    }),
    [],
  );
  useFrame(() => {
    const t = filmSeconds() - from;
    const m = motion.current;
    m.z = cabinRowZ(18.2) + Math.min(1.1, Math.max(0, t * 0.22));
    m.speed = t > 0 && t < 5 ? 0.22 : 0;
  });
  return <CharacterRig characterId={C.crew.who} motion={motion} framed />;
}

function newCast(): Cast<Who> {
  return {
    freeloader: motionAt(0, 0),
    gymbro: motionAt(0, 0),
    billpayer: motionAt(0, 0),
    nightowl: motionAt(0, 0),
    boss: motionAt(0, 0),
  };
}

const WHO: Readonly<Record<Who, Who>> = {
  freeloader: 'freeloader',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
  boss: 'boss',
};

function Cabin({ home }: { readonly home: boolean }): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const direct = (): void => {
    const t = filmSeconds();
    for (const who of Object.keys(SEATS) as Who[]) {
      const [row, seat] = SEATS[who];
      /* As the passengers sit: his back on the backrest, his knees over the edge. */
      const rest = cabinSeatFrame(row, seat);
      const { x, z } = rest.head;
      const y = !home && row === FRONT && t >= BACK_ROW_FROM ? OFF_SET_Y : 0;
      sit(cast[who], x, C.cushionY, z, 0);
      cast[who].rest = { ...rest, origin: { x, y: rest.origin.y + y, z } };
    }
    const { freeloader: fl, gymbro: gb, billpayer: bp, nightowl: no, boss } = cast;
    if (home) {
      act(fl, null, t > 179.0 ? 'angry' : 'frustrated');
      act(gb, t > 177.4 ? 'argue-point' : null, 'happy');
      act(boss, null, 'smug');
      act(bp, null, 'asleep');
      act(no, 'phone', 'happy');
      return;
    }
    act(
      fl,
      t >= 106.0 && t < 108.98 ? 'pose-arms-folded' : null,
      t >= 108.98 ? 'frustrated' : 'smug',
    );
    act(gb, t >= 108.98 && t < 112.1 ? 'pose-flex' : null, t >= 108.98 ? 'smug' : 'happy');
    act(boss, null, 'happy');
    act(bp, null, t >= 112.15 && t < 114.2 ? 'sleepy' : t >= 114.2 ? 'angry' : 'neutral');
    act(no, t >= 114.2 && t < 115.5 ? 'argue-point' : null, t >= 114.2 ? 'happy' : 'neutral');
  };
  return (
    <FilmStage shots={home ? HOME_SHOTS : GROUND_SHOTS} tone="agx" exposure={1.1} far={120}>
      <color attach="background" args={['#cdd9df']} />
      <hemisphereLight args={['#f6f3ee', '#8a8f96', 1.4]} />
      <directionalLight position={[2, 6, 3]} intensity={0.8} color="#eef4ff" />
      <ambientLight intensity={0.35} />
      <AirlinerCabin airborne={home} seated={SEATED} />
      {FILLERS.map(([row, seat, who]) => (
        <SeatedRaccoon key={`${String(row)}-${String(seat)}`} row={row} seat={seat} who={who} />
      ))}
      {home ? null : <Blind row={BACK} />}
      <AisleCrew from={home ? 176.6 : 106.0} />
      <Actors
        cast={cast}
        who={WHO}
        direct={direct}
        burn={(k) => (home && k === 'freeloader' ? 1 : 0)}
      />
    </FilmStage>
  );
}

export function CabinSet(): React.JSX.Element {
  return <Cabin home={false} />;
}

export function HomewardSet(): React.JSX.Element {
  return <Cabin home />;
}
