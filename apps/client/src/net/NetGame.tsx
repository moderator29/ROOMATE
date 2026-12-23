/**
 * The flat, played over the network.
 *
 * This is the network layer's own harness: the scene, the controls, the
 * roommate count and the invite, with the connection wrapped round them. The
 * real game screen (Agent A1's shell, Agent A3's HUD) can render exactly this
 * tree — `<NetProvider>` with `<NetworkedPlayer>`, `<RemoteRaccoons>` and
 * `<AdaptiveQuality>` inside the canvas — and keep its own interface outside.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { Hand, Megaphone } from '../ui/icons/index.ts';
import { FLAT_3B, t } from '@roomate/content';
import type { CharacterId } from '@roomate/shared';
import { buildObstacles, type MoverState } from '@roomate/sim';
import { HouseScene } from '../scene/HouseScene.tsx';
import { Joystick } from '../input/Joystick.tsx';
import { useInput } from '../input/useInput.ts';
import type { Motion } from '../scene/CharacterRig.tsx';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { perfStats } from '../perf/stats.ts';
import { DebugOverlay } from '../perf/DebugOverlay.tsx';
import { Footsteps } from '../audio/Footsteps.tsx';
import { RoomTone } from '../audio/RoomTone.tsx';
import { SoundListener } from '../audio/SoundListener.tsx';
import { useGameSounds } from '../audio/useGameSounds.ts';
import { NetProvider, useNet } from './NetProvider.tsx';
import { NetworkedPlayer } from './NetworkedPlayer.tsx';
import { RemoteRaccoons } from './RemoteRaccoons.tsx';
import { ConnectionOverlay } from './ConnectionOverlay.tsx';
import { NetHud } from './NetHud.tsx';
import { useNetStore } from './store.ts';
import { TagProjector } from '../game/TagProjector.tsx';
import { StickFlag } from '../hud/HudFlags.tsx';
import { ChatButton } from '../hud/chat/ChatButton.tsx';
import { ChatSheet } from '../hud/chat/ChatSheet.tsx';
import { NetSpeechLayer } from '../hud/chat/NetSpeechLayer.tsx';
import { useChatWiring } from '../hud/chat/useChatWiring.ts';
import { useChatStore } from '../hud/chat/chatStore.ts';
import { LiveMicButton } from '../hud/chat/LiveMicButton.tsx';
import { LiveRings } from '../hud/chat/LiveRings.tsx';
import { useLiveVoice } from '../hud/chat/useLiveVoice.ts';
import './net.css';
import './actions.css';

/** How far up the raccoon the camera aims, in metres. */
const CAMERA_AIM_HEIGHT = 0.6;

/** The fridge's standing spot, and how close counts, matching the server. */
const FRIDGE = FLAT_3B.objects.find((object) => object.id === 'fridge');
const REACH_M = 1.2;

export interface NetGameProps {
  readonly name: string;
  readonly characterId: CharacterId;
  readonly code: string | null;
}

function Inside({ characterId }: { readonly characterId: CharacterId }): React.JSX.Element {
  const net = useNet();
  const input = useInput();
  const obstacles = useMemo(() => buildObstacles(FLAT_3B), []);
  useGameSounds();
  useChatWiring();
  // The cluster sits over the game at z 50; under an open sheet it steps back.
  const chatOpen = useChatStore((s) => s.open);

  const spawn = FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 };
  const start: MoverState = { x: spawn.x, z: spawn.z, facing: 0, speed: 0 };

  const focus = useRef<[number, number, number]>([start.x, CAMERA_AIM_HEIGHT, start.z]);
  useLiveVoice(focus);
  const motion = useRef<Motion>({ ...start, action: null });
  const nearFridge = useRef(false);
  // Only the change crosses into React: this is read every frame.
  const [inReach, setInReach] = useState(false);

  const onMove = useCallback((state: MoverState): void => {
    focus.current[0] = state.x;
    focus.current[2] = state.z;
    motion.current.x = state.x;
    motion.current.z = state.z;
    motion.current.speed = state.speed;
    motion.current.facing = state.facing;
    // Read by the ?debug=1 overlay only.
    perfStats.x = state.x;
    perfStats.z = state.z;
    const point = FRIDGE?.interactAt;
    const near = point !== undefined && Math.hypot(state.x - point.x, state.z - point.z) <= REACH_M;
    if (near !== nearFridge.current) {
      nearFridge.current = near;
      setInReach(near);
    }
  }, []);

  const fridgeOpen = useNetStore((s) => s.fridgeOpen);
  const pushToast = useNetStore((s) => s.pushToast);

  const useFridge = useCallback(() => {
    // Optimistic: the tap answers at once, and the server's event is what
    // actually swings the door for everyone.
    navigator.vibrate?.(8);
    if (!nearFridge.current) {
      // The button is disabled out of reach; this is the belt and braces.
      pushToast('Walk to the fridge first', 'info');
      return;
    }
    net.connection.sendInteract('fridge', fridgeOpen ? 'close' : 'open');
  }, [net, fridgeOpen, pushToast]);

  const emote = useCallback(() => {
    navigator.vibrate?.(8);
    net.connection.sendEmote('alert');
  }, [net]);

  return (
    <>
      <HouseScene focusRef={focus}>
        <AdaptiveQuality />
        <NetworkedPlayer
          characterId={characterId}
          start={start}
          obstacles={obstacles}
          input={input}
          onMove={onMove}
        />
        <RemoteRaccoons />
        <TagProjector />
        <Footsteps motion={motion} />
        <SoundListener motion={motion} />
        <RoomTone motion={motion} />
      </HouseScene>

      <NetHud />
      <LiveRings selfAt={focus} />
      <NetSpeechLayer selfAt={focus} />
      <Joystick onChange={input.setStick} />
      <StickFlag />

      <div className={chatOpen ? 'net-actions net-actions--under' : 'net-actions'}>
        <ChatButton />
        <LiveMicButton />
        <button
          type="button"
          className="net-button net-action"
          onClick={emote}
          data-testid="emote"
          aria-label={t('hud.emote')}
        >
          <Megaphone size={20} aria-hidden />
        </button>
        <button
          type="button"
          className="net-button net-action net-action--primary"
          onClick={useFridge}
          disabled={!inReach}
          data-testid="use-fridge"
          title={inReach ? undefined : 'Walk to the fridge to use it'}
        >
          <Hand size={20} aria-hidden />
          {fridgeOpen ? 'Close fridge' : 'Open fridge'}
        </button>
      </div>

      <ChatSheet />
      <ConnectionOverlay />
      <DebugOverlay />
    </>
  );
}

export function NetGame({ name, characterId, code }: NetGameProps): React.JSX.Element {
  return (
    <div className="net-game" data-testid="net-game">
      <NetProvider name={name} characterId={characterId} code={code}>
        <Inside characterId={characterId} />
      </NetProvider>
    </div>
  );
}
