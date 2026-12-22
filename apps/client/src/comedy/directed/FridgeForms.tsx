/**
 * Two forms on the fridge, for the week after "It was my breakfast.": one for
 * the victim and one for the suspect, and the same name on both. Only the
 * suspect has signed (`forms-on-fridge`, `comedy/breakfast.ts`).
 *
 * They hang on the freezer door, which does not open, so nobody has to move
 * them to get at the milk.
 */

import { useEffect, useMemo } from 'react';
import {
  calledToHisFace,
  FRIDGE_FORMS,
  type CharacterId,
  type InteriorObjectDef,
} from '@roomate/content';
import { scarUp } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useComedy } from '../../state/comedy.ts';
import { letter, paperTexture } from './paperTexture.ts';

const DEG = Math.PI / 180;
/** One sheet, in metres, and its writing's grain. */
const SHEET = { wide: 0.19, high: 0.25, dots: 384 } as const;
/** Clear of the door they hang on, in metres. */
const OFF_THE_DOOR = 0.046;

interface FormProps {
  readonly title: string;
  readonly name: string;
  readonly signed: boolean;
  readonly x: number;
  readonly tilt: number;
}

function Form({ title, name, signed, x, tilt }: FormProps): React.JSX.Element {
  const page = useMemo(() => {
    const wide = SHEET.dots;
    const high = (wide * SHEET.high) / SHEET.wide;
    return paperTexture(wide, high, (ink) => {
      const edge = wide * 0.09;
      const across = wide - edge * 2;
      letter(ink, title.toUpperCase(), edge, high * 0.14, across, high * 0.17);
      letter(ink, name, edge, high * 0.42, across, high * 0.13, 600);
      ink.fillRect(edge, high * 0.5, across, 4);
      if (signed) {
        ink.save();
        ink.translate(edge, high * 0.76);
        ink.rotate(-6 * DEG);
        letter(ink, name, 0, 0, across * 0.8, high * 0.16, 400);
        ink.restore();
      }
      ink.fillRect(edge, high * 0.86, across, 4);
    });
  }, [title, name, signed]);
  useEffect(
    () => () => {
      page.dispose();
    },
    [page],
  );
  return (
    <mesh position={[x, 0, 0]} rotation={[0, 0, tilt * DEG]} receiveShadow>
      <planeGeometry args={[SHEET.wide, SHEET.high]} />
      <meshStandardMaterial map={page} roughness={0.9} />
    </mesh>
  );
}

export function FridgeForms({
  objects,
  player,
}: {
  readonly objects: readonly InteriorObjectDef[];
  readonly player: CharacterId;
}): React.JSX.Element | null {
  const day = useGameStore((s) => s.clock.day);
  const up = useComedy(
    (s) => s.soloFlat !== null && scarUp(s.soloFlat.desk.memory, 'forms-on-fridge', day),
  );
  const fridge = objects.find((one) => one.kind === 'fridge');
  if (!up || fridge === undefined) return null;
  const name = calledToHisFace(player);
  return (
    <group
      position={[fridge.x, fridge.elevation ?? 0, fridge.z]}
      rotation={[0, fridge.rotation * DEG, 0]}
    >
      <group position={[0, fridge.height * 0.81, fridge.depth / 2 + OFF_THE_DOOR]}>
        <Form title={FRIDGE_FORMS.victim} name={name} signed={false} x={-0.23} tilt={-2} />
        <Form title={FRIDGE_FORMS.suspect} name={name} signed x={-0.01} tilt={1.5} />
      </group>
    </group>
  );
}
