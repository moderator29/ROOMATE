/**
 * Everybody else in the flat.
 *
 * Each remote raccoon is drawn a fixed delay behind the newest snapshot and
 * interpolated between the two either side of that moment, so ten updates a
 * second read as smooth movement. A raccoon that joins appears where the
 * server put it; one that leaves is removed on the next frame.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { NET } from '@roomate/shared';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { useNet, type RemoteRaccoon } from './NetProvider.tsx';
import { useNetStore } from './store.ts';
import { Nameplate } from './Nameplate.tsx';
import { useChatStore } from '../hud/chat/chatStore.ts';
import { useLiveVoiceOn } from '../hud/chat/livePrefs.ts';
import { getCharacter, interiorAt } from '@roomate/content';
import { outfitOfWorn, seatFrameIn } from '@roomate/sim';
import { usePlace } from '../world/place/placeStore.ts';
import { reportCharacters, useCharacterSource } from '../world/presence/characterSpots.ts';

function RemoteRaccoonView({
  raccoon,
  worn,
  live,
  quiet,
}: {
  readonly raccoon: RemoteRaccoon;
  /** Worn item ids, space separated, as the room state holds them. */
  readonly worn: string;
  readonly live: 'open' | 'speaking' | undefined;
  readonly quiet: boolean;
}): React.JSX.Element {
  const latest = raccoon.buffer.latest();
  const motion = useRef<Motion>({
    x: latest?.x ?? 0,
    z: latest?.z ?? 0,
    facing: latest?.facing ?? 0,
    speed: 0,
    action: null,
  });
  /* In a seat the server says is theirs: drawn in it, as they see themselves. */
  const place = usePlace((state) => state.place);
  const hold = useNetStore((state) =>
    state.holds?.find((one) => one.by === raccoon.sessionId && one.phase === 'settled'),
  );
  const rest = useMemo(() => {
    const room = interiorAt(place);
    if (room === null || hold?.verb !== 'sit') return null;
    return seatFrameIn(room, hold.objectId, hold.seat);
  }, [place, hold]);
  /* Where this raccoon is drawn, so no vehicle drives through them either. */
  const presence = useCharacterSource('remote');
  const standing = useMemo(() => [motion.current], []);
  /* Dressed from the server's list, read through the same slot rules as a purchase. */
  const outfit = useMemo(() => outfitOfWorn(worn === '' ? [] : worn.split(' ')), [worn]);

  useFrame(() => {
    const sample = raccoon.buffer.sampleAt(performance.now() - NET.interpolationDelayMs);
    if (!sample) return;
    motion.current.x = sample.x;
    motion.current.z = sample.z;
    motion.current.facing = sample.facing;
    motion.current.speed = rest === null ? sample.speed : 0;
    motion.current.action = rest === null ? null : 'sit';
    motion.current.rest = rest;
    reportCharacters(presence, standing);
  });

  return (
    <>
      <CharacterRig characterId={raccoon.characterId} motion={motion} worn={outfit} makesWay />
      <Nameplate
        motion={motion}
        name={raccoon.name}
        role={getCharacter(raccoon.characterId).name}
        live={live}
        quiet={quiet}
      />
    </>
  );
}

export function RemoteRaccoons(): React.JSX.Element {
  const net = useNet();
  // The roster comes from the store, which the connection updates directly.
  // A timer would be wrong here: a browser throttles timers in a tab that is
  // not in front, and the other raccoons would stop appearing.
  const roommates = useNetStore((state) => state.roommates);
  const muted = useNetStore((state) => state.muted);
  const speaking = useChatStore((state) => state.speaking);
  const hearLive = useLiveVoiceOn();
  const bubbles = useChatStore((state) => state.bubbles);
  const liveOf = (id: string, micOn: boolean): 'open' | 'speaking' | undefined => {
    if (!hearLive || !micOn || muted.includes(id)) return undefined;
    return speaking.includes(id) ? 'speaking' : 'open';
  };

  return (
    <>
      {roommates
        // A dropped player keeps their place for the reconnect window, but is
        // not drawn standing in the room while they are gone: a closed tab
        // would otherwise leave a statue behind for a minute.
        .filter((mate) => !mate.isYou && mate.connected)
        .map((mate) => {
          const raccoon = net.remotes.current.get(mate.sessionId);
          return raccoon ? (
            <RemoteRaccoonView
              key={mate.sessionId}
              raccoon={raccoon}
              worn={mate.worn}
              live={liveOf(mate.sessionId, mate.liveMic)}
              quiet={bubbles.some((bubble) => bubble.by === mate.sessionId)}
            />
          ) : null;
        })}
    </>
  );
}
