/**
 * Quay Galleria, whole: the shell, the planting, the moving escalators and
 * lifts, the automatic doors, the people and the floor's reflection probe. This is what
 * the game mounts inside Lane 11's plaza complex; the light belongs to the
 * scene that holds it (`MallLight.tsx` in the harness).
 */

import { useMemo } from 'react';
import { MALL_STOREY, mallLevelY, type MallLevelId } from '@roomate/content';
import { useSoundZone } from '../../audio/engine/hooks.ts';
import { EntranceDoors, type Sensed } from './EntranceDoors.tsx';
import { Escalators } from './Escalators.tsx';
import { FloorProbe } from './FloorProbe.tsx';
import { type LiftDesk, Lifts } from './Lifts.tsx';
import { MallShell } from './MallShell.tsx';
import { PlayShell } from './PlayShell.tsx';
import { MallDressing } from './MallDressing.tsx';
import { AdScreens } from './AdScreens.tsx';
import { MallBanners } from './MallBanners.tsx';
import { FoodHall } from './FoodHall.tsx';
import { MallSurfaces } from './MallSurfaces.tsx';
import { ParkedCars } from './ParkedCars.tsx';
import { MallPeople } from './people/MallPeople.tsx';
import { ShopFronts } from './ShopFronts.tsx';
import { SockMobile } from './SockMobile.tsx';
import { ConcourseNotes } from './ConcourseNotes.tsx';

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
  /** The hour of day, for shop hours. */
  readonly hour: number;
  /** Pressing a shop's doorway. */
  readonly onEnterUnit?: (unitId: string) => void;
  /** Where the eye is, for which of the people are drawn in full. */
  readonly viewerRef: {
    readonly current: { readonly x: number; readonly z: number; readonly floorY?: number };
  };
  /** Shops that run their own flows, drawn by the caller. */
  readonly ownFlows?: readonly string[];
  /**
   * The game, with the player on this floor: that floor's shops and
   * furniture, a crowd of `crowd` at most, and nothing of the car park or
   * the food hall, which nobody on this floor can see.
   */
  readonly play?:
    | {
        readonly floor: MallLevelId;
        readonly crowd: number;
        readonly lite: { readonly fromMetres: number; readonly cell: number };
      }
    | undefined;
}

/** The atrium's sound zone, while the mall is the place the ear is in. */
const ZONE = 'mall-atrium';

export function Mall({
  desk,
  seconds,
  sensed,
  ambient,
  night,
  hour,
  onEnterUnit,
  viewerRef,
  ownFlows,
  play,
}: MallProps): React.JSX.Element {
  useSoundZone(ZONE);
  const between = useMemo((): readonly [number, number] | undefined => {
    if (play === undefined) return undefined;
    const y = mallLevelY(play.floor);
    return [y - 0.5, y + MALL_STOREY.height - 0.5];
  }, [play]);
  return (
    <group>
      {play === undefined ? (
        <MallShell hour={hour} />
      ) : (
        <PlayShell hour={hour} floor={play.floor} viewerRef={viewerRef} />
      )}
      <MallDressing between={between} viewerRef={viewerRef} />
      <MallSurfaces />
      <SockMobile />
      <ConcourseNotes />
      <AdScreens />
      <MallBanners night={night ? 1 : 0} />
      {play === undefined ? <FoodHall /> : null}
      {play === undefined ? <ParkedCars /> : null}
      <ShopFronts night={night} {...(onEnterUnit === undefined ? {} : { onEnter: onEnterUnit })} />
      <Escalators seconds={seconds} />
      <Lifts desk={desk} ambient={ambient} seconds={seconds} />
      <EntranceDoors sensed={sensed} />
      <MallPeople
        hour={hour}
        seconds={seconds}
        viewerRef={viewerRef}
        capacity={play?.crowd}
        lite={play?.lite}
        {...(ownFlows === undefined ? {} : { ownFlows })}
      />
      <FloorProbe eyeY={(play === undefined ? 0 : mallLevelY(play.floor)) + 1.6} />
    </group>
  );
}
