/**
 * One boat's body and its name plates on both quarters, drawn with every
 * other boat's by the harbour's yard (`boatYard.ts`), wherever the group it
 * is put in goes.
 */

import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import type { BoatSpec } from '@roomate/content';
import { BOAT_SLOTS, type BoatParts } from './boatKit.ts';
import type { BoatYard, Paint } from './boatYard.ts';

/** The yard of the harbour a boat is in. */
export const YardContext = createContext<BoatYard | null>(null);

/** A plate's size on a boat of size 1, metres. */
const PLATE = { width: 2.3, height: 0.58 } as const;

export function BoatBody({
  parts,
  paint,
  spec,
  plate,
}: {
  readonly parts: BoatParts;
  readonly paint: Paint;
  readonly spec: BoatSpec;
  readonly plate: {
    readonly name: string;
    readonly registration: string;
    readonly dark: boolean;
    readonly size: number;
  };
}): React.JSX.Element {
  const yard = useContext(YardContext);
  const place = useRef<Group>(null);
  const build = useMemo(() => {
    const { name, registration, dark, size } = plate;
    /* The size counts twice: once for the plate and once for the hull it is on. */
    const by = size * size;
    const lettered = {
      name,
      registration,
      dark,
      width: PLATE.width * by,
      height: PLATE.height * by,
    };
    return { parts, paint, spec, plate: lettered };
  }, [parts, paint, spec, plate]);
  useEffect(() => {
    if (yard === null || place.current === null) return undefined;
    return yard.add(build, place.current);
  }, [yard, build]);
  useEffect(
    () => () => {
      BOAT_SLOTS.forEach((slot) => parts[slot]?.dispose());
    },
    [parts],
  );
  return <group ref={place} />;
}
