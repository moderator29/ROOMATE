/**
 * React face of `DuetStage`: `useDuet(leadMotion, otherMotion, kind, onDone)`.
 * Pass a kind to start a duet between the two where they stand; pass null
 * to stop one. `onDone` runs once when a duet plays to its end.
 */

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { CLIP_CUES, type DuetKind, type StageClip } from '@roomate/content';
import type { Motion } from '../motion.ts';
import { playCue } from '../../comedy/sound/player.ts';
import { DuetStage } from './duetStage.ts';

/** What a raccoon is performing, by the name the cue table knows it by. */
function performing(motion: Motion): StageClip | null {
  return motion.clip ?? motion.action ?? null;
}

/** The cue table's sounds for a clip that has just started: the clap of a high-five. */
function cueClip(clip: StageClip | null, pan: number): void {
  if (clip === null) return;
  for (const hit of CLIP_CUES[clip] ?? []) {
    playCue(hit.sound, { gain: hit.gain ?? 1, pan, delaySeconds: hit.at });
  }
}

export function useDuet(
  lead: RefObject<Motion>,
  other: RefObject<Motion>,
  kind: DuetKind | null,
  onDone?: () => void,
): void {
  const stage = useMemo(() => new DuetStage(), []);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (kind === null) {
      if (stage.playing !== null) stage.stop(lead.current, other.current);
      return;
    }
    stage.start(kind, lead.current, other.current);
  }, [kind, stage, lead, other]);
  const heard = useRef<{ lead: StageClip | null; other: StageClip | null }>({
    lead: null,
    other: null,
  });
  /* Ahead of the rigs (priority -1), so they draw this frame's marks, clips and faces. */
  useFrame((_, delta) => {
    if (stage.update(delta, lead.current, other.current)) done.current?.();
    if (stage.playing === null) {
      heard.current.lead = null;
      heard.current.other = null;
      return;
    }
    /* A clip that changes on either of them is heard once, as it starts. */
    const now = { lead: performing(lead.current), other: performing(other.current) };
    if (now.lead !== heard.current.lead) cueClip(now.lead, -0.15);
    if (now.other !== heard.current.other) cueClip(now.other, 0.15);
    heard.current.lead = now.lead;
    heard.current.other = now.other;
  }, -1);
}
