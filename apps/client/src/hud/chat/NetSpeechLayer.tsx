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
import { safeSides } from '../../overlay/safeArea.ts';
import { rightControlRail } from '../../overlay/controlRail.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { CHARACTER_HEIGHT_M } from '../../scene/normaliseCharacter.ts';
import { useNetStore } from '../../net/store.ts';
import { useChatStore, type ChatBubble } from './chatStore.ts';
import { nameOf, voiceLabel } from './names.ts';
import styles from './chat.module.css';

/**
 * How far above a raccoon's feet the bubble's tail lands, in metres: just
 * over the ears. The nameplate fades while a bubble is up (the bubble names
 * the speaker), so the tail can sit where the plate was.
 */
const BUBBLE_HEIGHT = CHARACTER_HEIGHT_M + 0.2;

/** How far below the screen's top, or a top bar's foot, a bubble keeps. */
const TOP_GAP = 6;

interface Band {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * What a bubble may not rise into: the screen's own top, and the top bars.
 *
 * Read from the page, not a fixed number, because the bar is a full-width
 * strip in the game and two chips at the left in the test harness: a fixed
 * band either cut a bubble off under the strip or pushed one down over its
 * raccoon's face where nothing was in the way. A surface marks its bar with
 * `data-top-strip`; `"items"` means each child is its own block.
 */
function topBands(): readonly Band[] {
  const bands: Band[] = [];
  for (const strip of document.querySelectorAll<HTMLElement>('[data-top-strip]')) {
    const blocks = strip.dataset['topStrip'] === 'items' ? [...strip.children] : [strip];
    for (const block of blocks) {
      const box = block.getBoundingClientRect();
      if (box.height > 0) bands.push({ left: box.left, right: box.right, bottom: box.bottom });
    }
  }
  return bands;
}

/**
 * Lower a bubble just enough that its top clears whatever is above it.
 *
 * Measured on the anchor, which the drop never moves, and not on the bubble
 * it moves: a bubble that eases into place reports a half-way top, and
 * reading that back made the drop see-saw between two values every frame.
 */
function dropUnderTop(element: HTMLElement, bands: readonly Band[]): void {
  const box = element.getBoundingClientRect();
  const shift = Number.parseFloat(element.style.getPropertyValue('--shift')) || 0;
  const left = box.left + shift;
  const right = box.right + shift;
  let clear = 0;
  for (const band of bands) {
    if (band.right > left && band.left < right) clear = Math.max(clear, band.bottom);
  }
  const drop = Math.max(0, clear + TOP_GAP - box.top);
  const current = Number.parseFloat(element.style.getPropertyValue('--drop')) || 0;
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
      const safe = safeSides();
      const inset: AnchorInset = {
        left: safe.left + MARGIN,
        right: Math.max(rightControlRail(), safe.right + MARGIN),
      };
      const out: string[] = [];
      const bands = anchors.current.size === 0 ? [] : topBands();
      for (const [key, element] of anchors.current) {
        const seen = fitAnchor(element, width, height, inset);
        if (!seen) continue;
        if (applyAnchorFit(element, seen.x, seen.y, width, height, inset).off) {
          out.push(key);
          continue;
        }
        dropUnderTop(element, bands);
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
