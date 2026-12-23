/**
 * Other people, on the edges of the game.
 *
 * Two pieces, in two corners, because a reading and a control are two
 * different things and one row of both ran into the middle of the screen:
 *
 * - **the chip**, at the end of the HUD's top line — who else is here;
 *   while nobody has answered yet, the search told as story beats
 *   (`story/FindingChip.tsx`), which on a phone held sideways is a key
 *   showing only the beat ring, and is itself the retry key if the search
 *   fails; or, in the flat with nobody invited, "Play together";
 * - **the keys**, in the top-right corner under the hour — chat and the
 *   live microphone once there is a room, **invite** in the flat, which
 *   copies the link to it, and, in a build that allows it
 *   (`state/sendCoin.ts`), **Send Coin** while another raccoon is standing
 *   in front of you.
 *
 * Bubbles over heads, the speaking rings and the chat sheet ride along,
 * because they are all part of the same thing: other people being here.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Link2, Users } from '../../ui/icons/index.ts';
import { COIN_SEND, PLAY_BAR, formatCoins, isPrivateFlat, mp } from '@roomate/content';
import { IconButton } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { useNet, requestRetry } from '../NetProvider.tsx';
import { useNetStore } from '../store.ts';
import { FindingChip, useFindingShown } from '../../story/FindingChip.tsx';
import { timerWork } from './toastTimers.ts';
import { shareLink } from '../config.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { useGameStore } from '../../game/store.ts';
import { canSendCoin } from '../../state/sendCoin.ts';
import { ChatButton } from '../../hud/chat/ChatButton.tsx';
import { ChatSheet } from '../../hud/chat/ChatSheet.tsx';
import { LiveMicButton } from '../../hud/chat/LiveMicButton.tsx';
import { LiveRings } from '../../hud/chat/LiveRings.tsx';
import { NetSpeechLayer } from '../../hud/chat/NetSpeechLayer.tsx';
import { useChatWiring } from '../../hud/chat/useChatWiring.ts';
import { useLiveVoice } from '../../hud/chat/useLiveVoice.ts';
import { SendCoinSheet } from './SendCoinSheet.tsx';
import { usePlayNet } from './playStore.ts';
import { nearestWithin } from './nearest.ts';
import styles from './play.module.css';
import '../net.css';

export interface PlayNetBarProps {
  /** The camera's focus, which is where the player's own raccoon stands. */
  readonly selfAt: { readonly current: [number, number, number] };
}

/** The other raccoon standing within reach, re-read a few times a second. */
function useInFront(selfAt: PlayNetBarProps['selfAt']): string | null {
  const net = useNet();
  const [inFront, setInFront] = useState<string | null>(null);
  useEffect(() => {
    const timer = setInterval(() => {
      const spots = [...net.remotes.current.values()].flatMap((raccoon) => {
        const latest = raccoon.buffer.latest();
        return latest === undefined ? [] : [{ id: raccoon.sessionId, x: latest.x, z: latest.z }];
      });
      const [x, , z] = selfAt.current;
      setInFront(nearestWithin({ x, z }, spots, COIN_SEND.reachMetres));
    }, PLAY_BAR.nearMs);
    return () => clearInterval(timer);
  }, [net, selfAt]);
  return inFront;
}

function Toasts(): React.JSX.Element {
  const toasts = useNetStore((s) => s.toasts);
  const dropToast = useNetStore((s) => s.dropToast);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const running = timers.current;
    const { start, forget } = timerWork(running.keys(), toasts);
    for (const id of forget) {
      const timer = running.get(id);
      if (timer !== undefined) clearTimeout(timer);
      running.delete(id);
    }
    for (const id of start) {
      running.set(
        id,
        setTimeout(() => {
          running.delete(id);
          dropToast(id);
        }, PLAY_BAR.toastMs),
      );
    }
  }, [toasts, dropToast]);
  useEffect(() => {
    const running = timers.current;
    return () => {
      for (const timer of running.values()) clearTimeout(timer);
      running.clear();
    };
  }, []);
  return (
    <div className="net-toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`net-toast net-toast--${toast.tone}`}>
          {toast.text}
        </div>
      ))}
    </div>
  );
}

/** Coin that arrived from somebody, as a toast with the coin sound. */
function useCoinArrivals(): void {
  const received = useNetStore((s) => s.coinReceived);
  useEffect(() => {
    if (received === null) return;
    const store = useNetStore.getState();
    store.pushToast(
      mp('coin.received', { name: received.name, amount: formatCoins(received.amountMinor) }),
      'good',
    );
    store.setCoinReceived(null);
  }, [received]);
}

function Live({ selfAt }: PlayNetBarProps): null {
  useChatWiring();
  useLiveVoice(selfAt);
  useCoinArrivals();
  return null;
}

export function PlayNetBar({ selfAt }: PlayNetBarProps): React.JSX.Element {
  const status = useNetStore((s) => s.status);
  const failure = useNetStore((s) => s.failure);
  const code = useNetStore((s) => s.code);
  const roommates = useNetStore((s) => s.roommates);
  const pushToast = useNetStore((s) => s.pushToast);
  const place = usePlace((s) => s.place);
  const hosting = usePlayNet((s) => s.hosting);
  const flatCode = usePlayNet((s) => s.flatCode);
  const inFront = useInFront(selfAt);
  const [coinTo, setCoinTo] = useState<string | null>(null);

  const connected = status === 'connected';
  const offline = status === 'failed' || (status === 'idle' && failure !== null);
  /* Until somebody answers, the wait is told as the raccoon's own search. */
  const finding = useFindingShown(status, offline);
  const others = roommates.filter((mate) => !mate.isYou && mate.connected).length;
  const inFlat = isPrivateFlat(place);
  const alone = inFlat && !hosting && flatCode === null;
  const front = roommates.find((mate) => mate.sessionId === inFront);
  const frontName = front?.name ?? '';
  const coinName = roommates.find((mate) => mate.sessionId === coinTo)?.name ?? '';

  const invite = useCallback(() => {
    if (code === '') return;
    pushToast(mp('invite.copied'), 'good');
    navigator.clipboard?.writeText(shareLink(code)).catch(() => {
      pushToast(mp('invite.code') + ' ' + code, 'info');
    });
  }, [code, pushToast]);

  const closeCoin = useCallback(() => setCoinTo(null), []);
  // Somebody at the door takes the whole screen: the Coin sheet shuts for them.
  const confronted = useGameStore((s) => s.confrontation !== null);
  useEffect(() => {
    if (confronted) setCoinTo(null);
  }, [confronted]);

  let chip: React.JSX.Element;
  if (alone) {
    chip = (
      <button
        type="button"
        className={cx(styles.chip, styles.chipButton)}
        onClick={() => usePlayNet.getState().host()}
        aria-label={mp('net.open')}
        data-testid="play-together"
      >
        <Users size={18} aria-hidden />
        <span className={styles.words}>{mp('net.open')}</span>
      </button>
    );
  } else if (finding) {
    chip = <FindingChip status={status} failed={offline} onRetry={requestRetry} />;
  } else {
    const words =
      others === 0
        ? mp('net.alone')
        : others === 1
          ? mp('net.here.one')
          : mp('net.here.n', { count: others });
    chip = (
      <span
        className={styles.chip}
        role="status"
        aria-label={words}
        title={words}
        data-testid="net-here"
        data-status={status}
      >
        <Users size={18} aria-hidden />
        <span className={styles.words}>{words}</span>
        <span className={cx(styles.dot, styles.dotOn)} aria-hidden />
      </span>
    );
  }

  return (
    <>
      {connected ? <Live selfAt={selfAt} /> : null}
      {/* Who else is here: a reading, in the left column's slot. */}
      <div className={cx(styles.bar, styles.barLine)} data-testid="play-net" data-hud-rest="">
        {chip}
      </div>
      {/*
        Talking, inviting and paying, in the top-right corner under the hour:
        controls live in the corners and nothing stands in the middle of the
        room. Two to a row, so four keys are a block rather than a rail.
      */}
      {connected ? (
        <div className={styles.keys} data-testid="play-net-keys" data-hud-rest="">
          <ChatButton />
          <LiveMicButton />
          {inFlat ? (
            <IconButton
              icon={<Link2 size={20} aria-hidden />}
              label={mp('invite.copy')}
              onClick={invite}
              disabled={code === ''}
              testId="copy-invite"
            />
          ) : null}
          {/* Offered only to somebody the server says a gift can land with. */}
          {!canSendCoin() || inFront === null || front?.takesCoin !== true ? null : (
            <IconButton
              icon={<Coins size={20} aria-hidden />}
              label={mp('coin.prompt', { name: frontName })}
              onClick={() => setCoinTo(inFront)}
              tone="gold"
              testId="coin-open"
            />
          )}
        </div>
      ) : null}
      {connected ? (
        <>
          <LiveRings selfAt={selfAt} />
          <NetSpeechLayer selfAt={selfAt} />
        </>
      ) : null}
      <ChatSheet />
      {canSendCoin() ? <SendCoinSheet to={coinTo} name={coinName} onClose={closeCoin} /> : null}
      <Toasts />
    </>
  );
}
