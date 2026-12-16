/**
 * Dev only: `?film=1&reel=<id>` plays one reel of pitch film 1
 * (`FILM_1`). The capture script (`tools/render/film.ts`) opens each reel in
 * turn and steps it a frame at a time from its start.
 */

import { FILM_1 } from '@roomate/content';
import { CardReel } from './CardReel.tsx';
import { FlatReel } from './FlatReel.tsx';
import { HeldReel } from './HeldReel.tsx';
import { LineupReel } from './LineupReel.tsx';
import { RoomStill } from './RoomStill.tsx';

export function FilmPage({ reelId }: { readonly reelId: string }): React.JSX.Element {
  if (reelId === 'room') return <RoomStill />;
  const reel = FILM_1.reels.find((one) => one.id === reelId) ?? FILM_1.reels[0];
  if (reel === undefined) return <></>;
  if ('card' in reel) return <CardReel card={reel.card} seconds={reel.seconds} />;
  if ('lineup' in reel) return <LineupReel lineup={reel.lineup} />;
  if (reel.set === 'street') return <></>;
  if (reel.hold !== undefined) return <HeldReel reel={{ ...reel, hold: reel.hold }} />;
  return (
    <FlatReel scene={reel.scene} script={reel.script} seconds={reel.seconds} night={reel.night} />
  );
}
