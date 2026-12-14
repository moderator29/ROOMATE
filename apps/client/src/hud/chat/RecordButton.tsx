/**
 * Hold to record, let go to send, slide away to cancel.
 *
 * Built on pointer events with the pointer captured, so a finger that drifts
 * off the button keeps being tracked — which is the whole cancel gesture —
 * and a release anywhere still ends the recording. A keyboard gets the
 * same thing on Space or Enter: held down records, let up sends.
 *
 * The kit's `IconButton` answers a click and nothing else, and a hold is not
 * a click, so this is its own control. It wears the kit's tokens and its
 * touch size, and it is never the only way to talk: the typed line and the
 * quick lines sit beside it.
 */

import { useEffect, useRef, useState } from 'react';
import { Mic } from '../../ui/icons/index.ts';
import { CHAT_GUARD, tc } from '@roomate/content';
import { CHAT_WIRE } from '@roomate/shared';
import { feedback } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { canRecord, RecordError, startRecording, type Clip, type Recording } from './recorder.ts';
import styles from './chat.module.css';

export type RecordPhase = 'idle' | 'starting' | 'recording' | 'cancelling';

export interface RecordButtonProps {
  /** Hand a finished clip to whoever sends it. */
  readonly onClip: (clip: Clip) => void;
  /** A short line for the sheet: why nothing was sent. */
  readonly onNotice: (line: string) => void;
  /** Where the recording is, for the strip that says so. */
  readonly onPhase: (phase: RecordPhase, elapsedMs: number) => void;
  readonly disabled?: boolean;
}

export function RecordButton({
  onClip,
  onNotice,
  onPhase,
  disabled = false,
}: RecordButtonProps): React.JSX.Element {
  const supported = useRef(canRecord());
  const [phase, setPhase] = useState<RecordPhase>('idle');
  const recording = useRef<Recording | null>(null);
  /** Set when the finger lifted before the microphone was ready. */
  const released = useRef(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const cancelling = useRef(false);
  const startedAt = useRef(0);

  // The strip's clock: a tenth of a second is fine enough to read.
  useEffect(() => {
    if (phase !== 'recording' && phase !== 'cancelling') {
      onPhase(phase, 0);
      return;
    }
    const tick = (): void => onPhase(phase, performance.now() - startedAt.current);
    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [phase, onPhase]);

  // A player who closes the sheet mid-recording is not sending anything.
  useEffect(
    () => () => {
      recording.current?.cancel();
      recording.current = null;
    },
    [],
  );

  const finish = async (send: boolean): Promise<void> => {
    const live = recording.current;
    recording.current = null;
    setPhase('idle');
    if (live === null) return;
    if (!send) {
      live.cancel();
      feedback('cancel');
      onNotice(tc('voice.cancelled'));
      return;
    }
    const clip = await live.stop();
    if (clip === null) {
      onNotice(tc('voice.short'));
      return;
    }
    if (clip.data.byteLength > CHAT_WIRE.voiceMaxBytes) {
      onNotice(tc('voice.too.big'));
      return;
    }
    feedback('confirm');
    onClip(clip);
  };

  const begin = async (): Promise<void> => {
    if (phase !== 'idle') return;
    released.current = false;
    cancelling.current = false;
    setPhase('starting');
    feedback('tap');
    try {
      const live = await startRecording();
      if (released.current) {
        live.cancel();
        setPhase('idle');
        onNotice(tc('voice.short'));
        return;
      }
      recording.current = live;
      startedAt.current = performance.now();
      setPhase('recording');
      // A thumb resting on the button stops at the cap and sends what it has.
      void live.capped.then(() => {
        if (recording.current === live) void finish(!cancelling.current);
      });
    } catch (error) {
      setPhase('idle');
      onNotice(
        error instanceof RecordError && error.reason === 'unsupported'
          ? tc('voice.none')
          : tc('voice.denied'),
      );
    }
  };

  const end = (): void => {
    released.current = true;
    origin.current = null;
    if (recording.current !== null) void finish(!cancelling.current);
  };

  if (!supported.current) {
    return (
      <button
        type="button"
        className={styles.record}
        disabled
        aria-label={tc('voice.none')}
        title={tc('voice.none')}
        data-testid="chat-record"
      >
        <Mic size={22} aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      className={cx(
        styles.record,
        (phase === 'recording' || phase === 'starting') && styles.recordLive,
        phase === 'cancelling' && styles.recordCancel,
      )}
      disabled={disabled}
      aria-label={tc('voice.hold')}
      title={tc('voice.hold')}
      aria-pressed={phase !== 'idle'}
      data-testid="chat-record"
      data-phase={phase}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        origin.current = { x: event.clientX, y: event.clientY };
        void begin();
      }}
      onPointerMove={(event) => {
        const from = origin.current;
        if (from === null || recording.current === null) return;
        const away =
          Math.hypot(event.clientX - from.x, event.clientY - from.y) >
          CHAT_GUARD.voiceCancelSlidePx;
        if (away !== cancelling.current) {
          cancelling.current = away;
          setPhase(away ? 'cancelling' : 'recording');
          if (away) feedback('select');
        }
      }}
      onPointerUp={end}
      onPointerCancel={() => {
        cancelling.current = true;
        end();
      }}
      onKeyDown={(event) => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          void begin();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          end();
        }
      }}
    >
      <Mic size={22} aria-hidden />
    </button>
  );
}
