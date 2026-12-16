/**
 * A flat reel with a held freeze: the 3am thief as the game plays it.
 *
 * The reel keeps a clock of its own and drives the scene clock from it,
 * standing still through the hold while the five answers are up, as the
 * game holds the beat while the player chooses. The answers are the game's
 * own sheet (`ChoiceSheet`), offered the bit's own choices.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { bitById, heldSceneTime, type FilmHold, type FilmReel } from '@roomate/content';
import { ChoiceSheet } from '../../comedy/ChoiceSheet.tsx';
import { useComedyView } from '../../comedy/useComedyView.ts';
import { sceneClock } from '../../comedy/directed/DirectedStage.tsx';
import { FlatReel } from './FlatReel.tsx';
import { ownClock } from './filmClock.ts';

/** The longest step one frame may move the reel, so a hitch never skips a beat. */
const MAX_STEP_S = 0.25;

type HeldFlatReel = Extract<FilmReel, { readonly set: 'flat' | 'grocer' }> & {
  readonly hold: FilmHold;
};

function Driver({
  clock,
  hold,
}: {
  readonly clock: ReturnType<typeof ownClock>;
  readonly hold: FilmHold;
}): null {
  const offer = useMemo(() => {
    const bit = bitById(hold.bit);
    return {
      runId: `film-${hold.bit}`,
      title: bit?.title ?? '',
      options: (bit?.choices ?? []).map((c) => ({ kind: c.kind, label: c.label })),
    };
  }, [hold]);
  const shown = useMemo(() => ({ current: false }), []);
  useFrame((_, delta) => {
    /* Nothing moves until the cast is in, as in the game. */
    clock.ready = sceneClock.ready;
    if (!sceneClock.ready) return;
    clock.advance(Math.min(delta, MAX_STEP_S));
    sceneClock.time = heldSceneTime(hold, clock.time);
    const inHold = clock.time >= hold.at && clock.time < hold.at + hold.seconds;
    const view = useComedyView.getState();
    if (inHold && !shown.current) {
      shown.current = true;
      view.set({ choice: offer });
    } else if (!inHold && shown.current) {
      shown.current = false;
      if (view.choice !== null) view.set({ choice: null });
    }
  });
  return null;
}

export function HeldReel({ reel }: { readonly reel: HeldFlatReel }): React.JSX.Element {
  const clock = useMemo(ownClock, []);
  return (
    <FlatReel
      scene={reel.scene}
      script={reel.script}
      seconds={reel.seconds}
      night={reel.night}
      clock={clock}
      inStage={<Driver clock={clock} hold={reel.hold} />}
      over={<ChoiceSheet />}
    />
  );
}
