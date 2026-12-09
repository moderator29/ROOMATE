/**
 * Bubbles over the heads of the people in the flat.
 *
 * The board's bottom-left panel: a raccoon with "Another day in this crazy
 * house..." in a bubble over his head. A typed line, a quick line and a
 * voice note all land here, over whoever said them — your own raccoon
 * included — in the same bubble the single-player flat uses. A voice note
 * is the same bubble with a waveform that moves while it plays.
 *
 * Placement is the shared anchor register: this layer registers each bubble
 * and the point over its speaker's head, and `TagProjector` inside the
 * canvas moves it there every frame. A bubble stops short of the controls
 * on the right edge (`rightControlRail`) and, if its speaker walks out of
 * shot, gives its words to a stack under the top strip so nothing said is
 * missed. Anybody else's bubble is a button: one tap opens their options,
 * which is where mute and report are.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { tc } from '@roomate/content';
import { NET } from '@roomate/shared';
import { SpeechBubble } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { clearAnchor, setAnchor, type WorldPoint } from '../../game/anchors.ts';
import { MARGIN, applyAnchorFit, fitAnchor, type AnchorInset } from '../../overlay/anchorFit.ts';
import { rightControlRail } from '../../overlay/controlRail.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { useNetStore } from '../../net/store.ts';
import { useChatStore, type ChatBubble } from './chatStore.ts';
import { nameOf, voiceLabel } from './names.ts';
import styles from './chat.module.css';

/** How far above a raccoon's feet the bubble's tail lands, in metres. */
const BUBBLE_HEIGHT = 2.15;

/**
 * The top band a bubble may not rise into: the status strip lives there.
 * A raccoon standing high on the screen gets its bubble lowered to clear
 * it, rather than having its words cut off by the glass.
 */
const TOP_CLEAR = 64;

/** Lower a bubble just enough that its top clears the status strip. */
function dropUnderTop(element: HTMLElement): void {
  const body = element.firstElementChild;
  if (!(body instanceof HTMLElement)) return;
  const current = Number.parseFloat(element.style.getPropertyValue('--drop')) || 0;
  const top = body.getBoundingClientRect().top - current;
  const drop = Math.max(0, TOP_CLEAR - top);
  if (Math.abs(drop - current) > 0.5) element.style.setProperty('--drop', `${drop.toFixed(0)}px`);
}

/** How often the layer re-decides which bubbles are out of shot. */
const FIT_MS = 180;

export interface NetSpeechLayerProps {
  /** Where the player's own raccoon is: the camera's focus, updated every frame. */
  readonly selfAt: { readonly current: readonly [number, number, number] };
}

export function NetSpeechLayer({ selfAt }: NetSpeechLayerProps): React.JSX.Element | null {
  const net = useNet();
  const bubbles = useChatStore((s) => s.bubbles);
  const openPerson = useChatStore((s) => s.openPerson);
  const selfId = useNetStore((s) => s.selfId);
  const muted = useNetStore((s) => s.muted);
  // Read so a name appears once the roster arrives.
  useNetStore((s) => s.roommates);

  const anchors = useRef(new Map<string, HTMLDivElement>());
  const adriftNow = useRef<readonly string[]>([]);
  const [adrift, setAdrift] = useState<readonly string[]>([]);

  useEffect(() => {
    let frame = 0;
    const tick = (): void => {
      frame = requestAnimationFrame(tick);
      const width = window.innerWidth;
      const height = window.innerHeight;
      const inset: AnchorInset = { left: MARGIN, right: rightControlRail() };
      const out: string[] = [];
      for (const [key, element] of anchors.current) {
        const seen = fitAnchor(element, width, height, inset);
        if (!seen) continue;
        if (applyAnchorFit(element, seen.x, seen.y, width, height, inset).off) {
          out.push(key);
          continue;
        }
        dropUnderTop(element);
      }
      adriftNow.current = out;
    };
    frame = requestAnimationFrame(tick);
    const timer = window.setInterval(() => {
      const out = adriftNow.current;
      setAdrift((current) =>
        current.length === out.length && current.every((key) => out.includes(key)) ? current : out,
      );
    }, FIT_MS);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);

  const pointOf = useCallback(
    (by: string): WorldPoint => {
      if (by === useNetStore.getState().selfId) {
        return [selfAt.current[0], BUBBLE_HEIGHT, selfAt.current[2]];
      }
      const sample = net.remotes.current
        .get(by)
        ?.buffer.sampleAt(performance.now() - NET.interpolationDelayMs);
      return [sample?.x ?? 0, BUBBLE_HEIGHT, sample?.z ?? 0];
    },
    [net, selfAt],
  );

  const anchor = useCallback(
    (bubble: ChatBubble) => (element: HTMLDivElement | null) => {
      const id = `chat-${bubble.key}`;
      if (element === null) {
        anchors.current.delete(bubble.key);
        clearAnchor(id);
        return;
      }
      anchors.current.set(bubble.key, element);
      setAnchor(id, element, () => pointOf(bubble.by));
    },
    [pointOf],
  );

  const shown = bubbles.filter((bubble) => !muted.includes(bubble.by));
  if (shown.length === 0) return null;
  const stacked = shown.filter((bubble) => adrift.includes(bubble.key));

  const drawn = (bubble: ChatBubble, tail: 'centre' | 'left'): React.JSX.Element => {
    const speaker = nameOf(bubble.by);
    return (
      <SpeechBubble
        text={bubble.kind === 'voice' ? voiceLabel(bubble.durationMs) : bubble.text}
        tail={tail}
        {...(speaker === '' ? {} : { speaker })}
        {...(bubble.kind === 'voice' ? { voice: { playing: bubble.playing } } : {})}
        testId={`chat-bubble-${bubble.kind}`}
      />
    );
  };

  const body = (bubble: ChatBubble, tail: 'centre' | 'left'): React.JSX.Element =>
    bubble.by === selfId ? (
      drawn(bubble, tail)
    ) : (
      <button
        type="button"
        className={styles.bubbleButton}
        onClick={() => openPerson(bubble.by)}
        aria-label={tc('chat.who', { name: nameOf(bubble.by) })}
      >
        {drawn(bubble, tail)}
      </button>
    );

  return (
    <>
      <div className={styles.worldLayer} data-testid="chat-world">
        {shown.map((bubble) => (
          <div
            key={bubble.key}
            className={cx(styles.anchor, adrift.includes(bubble.key) && styles.anchorAway)}
            ref={anchor(bubble)}
            data-by={bubble.by}
            data-kind={bubble.kind}
            data-playing={bubble.playing ? 'true' : 'false'}
            data-testid="chat-anchor"
            aria-hidden={adrift.includes(bubble.key)}
          >
            {body(bubble, 'centre')}
          </div>
        ))}
      </div>
      {stacked.length === 0 ? null : (
        <div className={styles.stack} data-testid="chat-stack">
          {stacked.map((bubble) => (
            <div key={bubble.key} className={styles.stackItem}>
              {body(bubble, 'left')}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
