/**
 * Film 1 in Flat 3B: one of the flat's scenes (`MEET_FLAT`), staged by the
 * game's own director on the game's own flat, with the game's interface
 * over it and the thumbs on the glass. The scene clock is the film's frame,
 * through the set's own mapping, so a held freeze holds and a still is the
 * same frame however it is reached. Voiced lines move mouths and leave the
 * bubbles to the captions.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { MEET_FLAT, bitById, meetSet, type MeetFlatSet, type MeetSetId } from '@roomate/content';
import { ChoiceSheet } from '../../comedy/ChoiceSheet.tsx';
import { useComedyView } from '../../comedy/useComedyView.ts';
import { sceneClock } from '../../comedy/directed/DirectedStage.tsx';
import { FlatReel } from '../../dev/film/FlatReel.tsx';
import { ownClock } from '../../dev/film/filmClock.ts';
import { filmSeconds } from '../clock.ts';
import { waitFor } from '../loading.ts';
import { actWithLips, useFilmLips } from '../lips.ts';
/* The choice sheet is the game's own, and is drawn with the game's own base styles. */
import '../../styles/global.css';

type Clock = ReturnType<typeof ownClock>;

/** Sets both clocks from the film's frame, and offers the answers through a hold. */
function Driver({
  def,
  from,
  clock,
}: {
  readonly def: MeetFlatSet;
  readonly from: number;
  readonly clock: Clock;
}): null {
  const offer = useMemo(() => {
    if (def.hold === undefined) return null;
    const bit = bitById(def.hold.bit);
    return {
      runId: `film-${def.hold.bit}`,
      title: bit?.title ?? '',
      options: (bit?.choices ?? []).map((c) => ({ kind: c.kind, label: c.label })),
    };
  }, [def]);
  useFrame(() => {
    const local = Math.max(0, filmSeconds() - from);
    clock.ready = sceneClock.ready;
    clock.time = local;
    sceneClock.time = def.sceneAt(local);
    const hold = def.hold;
    if (hold === undefined || offer === null) return;
    const inHold = local >= hold.at && local < hold.at + hold.seconds;
    const view = useComedyView.getState();
    if (inHold && view.choice === null) view.set({ choice: offer });
    else if (!inHold && view.choice !== null) view.set({ choice: null });
  }, -10);
  return null;
}

export function FlatSet({ id }: { readonly id: MeetSetId }): React.JSX.Element | null {
  const def = MEET_FLAT[id];
  const set = meetSet(id);
  const clock = useMemo(ownClock, []);
  const lips = useFilmLips();
  const acting = useMemo(() => actWithLips(lips), [lips]);
  useEffect(() => {
    sceneClock.ready = false;
    return waitFor(() => !sceneClock.ready);
  }, []);
  useEffect(() => () => useComedyView.getState().set({ choice: null }), []);
  if (def === undefined) return null;
  return (
    <FlatReel
      scene={def.scene}
      script={def.script}
      seconds={set.to - set.from}
      night={def.night}
      clock={clock}
      inStage={<Driver def={def} from={set.from} clock={clock} />}
      over={def.hold === undefined ? undefined : <ChoiceSheet />}
      bubbles={false}
      acting={acting}
    />
  );
}
