/**
 * A blocked scene, drawn: each actor a real raccoon rig driven from
 * `poseAt`, their lines in bubbles over their heads and their marks over
 * those. The clock is the frame's own, so a recording stepped a frame at a
 * time draws exactly what a live run does.
 *
 * Faces go through `Motion.expression` (the characters lane's face rig),
 * clips through `Motion.clip` (with the adapter's stand-ins until the
 * authored clips land), and a slip or a fall tips the whole body about its
 * feet, which no clip has to know about.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Group } from 'three';
import {
  ANIM_HINTS,
  type AnimHint,
  type CharacterClip,
  PERSON_HEIGHT_M,
  type ComedyMark,
  type ComedySting,
  type StageClip,
} from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { ReactionMark, SpeechBubble } from '../../ui/index.ts';
import { OverHead } from '../../scene/OverHead.tsx';
import { poseAt, stingsBetween, type Blocking, type StagePose } from './blocking.ts';
import {
  reportCharacters,
  useCharacterSource,
  type CharacterSpot,
} from '../../world/presence/characterSpots.ts';

/** How far over the feet a bubble floats, metres. */
const BUBBLE_Y = PERSON_HEIGHT_M + 0.75;
/** And a mark, over the bubble's height when there is no line. */
const MARK_Y = PERSON_HEIGHT_M + 0.6;

/** The library's marks the shared plate can draw. The rest show only on the face. */
const PLATE: Readonly<Partial<Record<ComedyMark, EmoteMark>>> = {
  exclaim: 'alert',
  question: 'question',
  heart: 'heart',
  zzz: 'zzz',
  anger: 'alert',
  stars: 'alert',
};

export interface StagedCastProps {
  readonly blocking: Blocking;
  /** Milliseconds of quiet after the end before it plays again. */
  readonly restMs?: number;
  /** Told the stage each frame: the camera can follow its focus. */
  readonly onPose?: (pose: StagePose, t: number) => void;
  /** Played as the clock passes each sting. */
  readonly onSting?: (sting: ComedySting) => void;
  /**
   * The scene's time, in milliseconds, when something else keeps it (a
   * film's camera). Unset, the cast keeps its own and loops.
   */
  readonly time?: () => number;
  /**
   * Told about each actor once the beats have posed them, to add what no
   * beat says (a film's lift onto a seat, a clip, getting into a car): the
   * motion the rig reads, the body group and the group inside it the rig
   * hangs from.
   */
  readonly onActor?: (actor: StagedActor) => void;
  /** Played over the running game, controls and all, and not to a film's own frame. */
  readonly overGame?: boolean;
}

/** One actor as `onActor` is handed it, after the beats have posed it. */
export interface StagedActor {
  readonly character: string;
  readonly t: number;
  readonly motion: Motion;
  readonly body: Group;
  readonly rig: Group;
}

interface Shown {
  readonly key: string;
  readonly kind: 'line' | 'mark';
}

/** A stage clip as the rig takes it: an action pose by its hint, anything else by name. */
function played(clip: StageClip | null): {
  readonly clip: CharacterClip | null;
  readonly action: AnimHint | null;
} {
  if (clip === null || clip === 'idle') return { clip: null, action: null };
  const hint = ANIM_HINTS.find((h) => h === clip);
  return hint === undefined
    ? { clip: clip as CharacterClip, action: null }
    : { clip: null, action: hint };
}

function sameShown(a: readonly Shown[], b: readonly Shown[]): boolean {
  return a.length === b.length && a.every((s, i) => s.key === b[i]?.key);
}

export function StagedCast({
  blocking,
  restMs = 3000,
  onPose,
  onSting,
  time,
  onActor,
  overGame = false,
}: StagedCastProps): React.JSX.Element {
  const clock = useRef(0);
  const last = useRef<StagePose>(poseAt(blocking, 0));
  const groups = useRef(new Map<string, Group>());
  const tips = useRef(new Map<string, Group>());
  const motions = useMemo(
    () =>
      new Map(
        blocking.actors.map((actor): [string, { current: Motion }] => [
          actor.id,
          { current: { x: 0, z: 0, facing: 0, speed: 0, action: null } },
        ]),
      ),
    [blocking],
  );
  const [shown, setShown] = useState<readonly Shown[]>([]);
  /* The actors on stage, so a vehicle stops short of a scene as of anyone. */
  const presence = useCharacterSource('staged');
  const onStage = useRef<CharacterSpot[]>([]);

  useFrame((_, delta) => {
    const span = blocking.endMs + restMs;
    const before = clock.current;
    clock.current =
      time === undefined
        ? (clock.current + Math.min(delta, 0.1) * 1000) % span
        : Math.min(blocking.endMs + restMs, Math.max(0, time()));
    const t = clock.current;
    if (onSting !== undefined && t > before) {
      for (const sting of stingsBetween(blocking, before, t)) onSting(sting);
    }
    const pose = poseAt(blocking, t);
    last.current = pose;
    onStage.current = pose.actors.filter((actor) => actor.onStage);
    reportCharacters(presence, onStage.current);
    for (const actor of pose.actors) {
      const motion = motions.get(actor.id)?.current;
      const group = groups.current.get(actor.id);
      const tip = tips.current.get(actor.id);
      if (motion === undefined || group === undefined || tip === undefined) continue;
      group.visible = actor.onStage;
      group.position.set(actor.x, 0, actor.z);
      group.rotation.y = actor.facing;
      tip.rotation.set(-actor.pitch, 0, actor.roll);
      motion.speed = actor.speed;
      const asked = played(actor.clip);
      motion.clip = asked.clip;
      motion.action = asked.action;
      motion.expression = actor.expression;
      motion.sauce = pose.props.some(
        (p) => p.prop === 'sauce-face' && p.place.kind === 'face' && p.place.who === actor.id,
      )
        ? 1
        : 0;
      onActor?.({ character: actor.character, t, motion, body: group, rig: tip });
    }
    onPose?.(pose, t);
    const next: Shown[] = [
      ...pose.bubbles.map((b) => ({ key: b.key, kind: 'line' as const })),
      ...pose.marks.map((m) => ({ key: m.key, kind: 'mark' as const })),
    ];
    if (!sameShown(next, shown)) setShown(next);
  });

  const pose = last.current;
  return (
    <>
      {blocking.actors.map((actor) => {
        const motion = motions.get(actor.id);
        if (motion === undefined) return null;
        const bubble = pose.bubbles.find((b) => b.who === actor.id);
        const mark = pose.marks.find((m) => m.who === actor.id);
        const plate = mark === undefined ? undefined : PLATE[mark.mark];
        return (
          <group
            key={actor.id}
            ref={(g) => {
              if (g === null) groups.current.delete(actor.id);
              else groups.current.set(actor.id, g);
            }}
          >
            <group
              ref={(g) => {
                if (g === null) tips.current.delete(actor.id);
                else tips.current.set(actor.id, g);
              }}
            >
              <CharacterRig characterId={actor.character} motion={motion} />
            </group>
            {bubble === undefined ? null : overGame ? (
              /* In play a line keeps on the glass and off the controls. */
              <OverHead position={[0, BUBBLE_Y, 0]}>
                <SpeechBubble text={bubble.line} tone={bubble.tone} tail="centre" />
              </OverHead>
            ) : (
              <Html position={[0, BUBBLE_Y, 0]} center zIndexRange={[20, 10]}>
                <div
                  className="film-keep"
                  style={{ transform: 'translateY(-50%)', width: 'max-content', maxWidth: 280 }}
                >
                  <SpeechBubble text={bubble.line} tone={bubble.tone} tail="centre" />
                </div>
              </Html>
            )}
            {plate === undefined || bubble !== undefined ? null : (
              <Html position={[0, MARK_Y, 0]} center zIndexRange={[20, 10]}>
                <div className="film-keep">
                  <ReactionMark mark={plate} label={mark?.mark ?? ''} size="s" />
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </>
  );
}
