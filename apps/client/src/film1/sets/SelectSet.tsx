/**
 * The real character select: the game's Create Your Raccoon screen, with
 * the player's thumb tapping along the cast strip, one raccoon after
 * another, and landing on the Boss as he says "Choose me". Every tap is a
 * click on the strip's own buttons; the screen's own code swaps the raccoon
 * on the stage.
 */

import { useLayoutEffect, useMemo, useState } from 'react';
import { MEET_FPS, meetSet, type ReelScript } from '@roomate/content';
import { CreateCharacterScreen } from '../../screens/CreateCharacterScreen.tsx';
import { useProfile } from '../../state/profile.ts';
import { ThumbMarks } from '../../dev/film/ThumbMarks.tsx';
import { thumbsFor, type ThumbMark } from '../../dev/film/thumbs.ts';
import { useFilmFrame } from '../clock.ts';
import '../../styles/global.css';

const SET = meetSet('select');

/** The taps, in seconds into the set: through the cast, landing on the Boss. */
const SELECT_SCRIPT: ReelScript = {
  player: 'boss',
  day: 1,
  minutes: [9 * 60, 9 * 60],
  purseMinor: 0,
  meters: { health: [80, 80], hunger: [60, 60], sanity: [70, 70] },
  rooms: [],
  closeUps: [],
  taps: [
    { t: 0.9, target: 'pedestal-nightowl' },
    { t: 1.7, target: 'pedestal-gymbro' },
    { t: 2.5, target: 'pedestal-freeloader' },
    { t: 3.35, target: 'pedestal-boss' },
  ],
  typing: [],
  stick: [],
};

export function SelectSet(): React.JSX.Element {
  useMemo(() => {
    useProfile.setState({ characterId: 'billpayer', name: 'Rocco' });
  }, []);
  const thumbs = useMemo(() => thumbsFor(SELECT_SCRIPT), []);
  const frame = useFilmFrame();
  const [marks, setMarks] = useState<readonly ThumbMark[]>([]);
  useLayoutEffect(() => {
    setMarks(thumbs.step(frame / MEET_FPS - SET.from, null));
  }, [frame, thumbs]);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CreateCharacterScreen />
      <ThumbMarks marks={marks} />
    </div>
  );
}
