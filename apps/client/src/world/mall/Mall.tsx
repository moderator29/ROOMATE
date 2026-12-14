/**
 * Quay Galleria, whole: the shell, the planting, the moving escalators and
 * lifts, the automatic doors and the floor's reflection probe. This is what
 * the game mounts inside Lane 11's plaza complex; the light belongs to the
 * scene that holds it (`MallLight.tsx` in the harness).
 */

import { EntranceDoors, type Sensed } from './EntranceDoors.tsx';
import { Escalators } from './Escalators.tsx';
import { FloorProbe } from './FloorProbe.tsx';
import { type LiftDesk, Lifts } from './Lifts.tsx';
import { MallPlanting } from './MallPlanting.tsx';
import { MallShell } from './MallShell.tsx';
import { ShopFronts } from './ShopFronts.tsx';

interface MallProps {
  /** Where lift calls are posted and car states read. */
  readonly desk: LiftDesk;
  /** Sim seconds: steps, cars and doors are functions of it. */
  readonly seconds: () => number;
  /** Everyone the automatic doors can sense this frame. */
  readonly sensed: () => readonly Sensed[];
  /** Whether the lifts take a round of shoppers' calls on their own. */
  readonly ambient: boolean;
  /** After dark: the signs switch to their night faces. */
  readonly night: boolean;
  /** Pressing a shop's doorway. */
  readonly onEnterUnit?: (unitId: string) => void;
}

export function Mall({
  desk,
  seconds,
  sensed,
  ambient,
  night,
  onEnterUnit,
}: MallProps): React.JSX.Element {
  return (
    <group>
      <MallShell />
      <MallPlanting />
      <ShopFronts night={night} {...(onEnterUnit === undefined ? {} : { onEnter: onEnterUnit })} />
      <Escalators seconds={seconds} />
      <Lifts desk={desk} ambient={ambient} seconds={seconds} />
      <EntranceDoors sensed={sensed} />
      <FloorProbe />
    </group>
  );
}
