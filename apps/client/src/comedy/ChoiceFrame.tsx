/**
 * While an answer is owed, the picture frames the player and whoever it is about.
 *
 * The sheet takes the bottom of an upright phone, which is where the player
 * stands: his face went under his own answers. The camera stays the camera
 * rig's. This only chooses which window of its picture is shown
 * (`setViewOffset`), so the marks and bubbles over their heads, which are
 * projected with the same camera, move with them. It eases in, holds while
 * they move, and gives the whole picture back when he has answered.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { SPEECH_TIMING } from '@roomate/content';
import { useGameStore, type AgentView } from '../game/store.ts';
import { playerBody } from '../scene/cameraView.ts';
import { speaking } from '../scene/camera/speakerTurn.ts';
import { prefersReducedMotion } from '../ui/index.ts';
import { WHOLE, sceneRoom, shotOf, type Rect, type Shot } from './choiceShot.ts';
import { cardOwed } from './cardOwed.ts';
import { isSelf } from './names.ts';
import { useShowcase } from './showcase/useShowcase.ts';
import { useComedyView } from './useComedyView.ts';

/** Heights up a raccoon, in metres, and half as wide as he is with his tail. */
const BODY = { feet: 0, chin: 1, crown: 1.7, half: 0.4 } as const;
/** How fast the shot arrives and leaves: most of the way in a third of a second. */
const EASE = 7;
const SETTLED = 0.5;
/** Slower than this, in metres a second, he has stopped. */
const STANDING = 0.1;

const point = new Vector3();

type Size = { readonly width: number; readonly height: number };

/** Where somebody at `x`, `z` is on screen, from `foot` up to his ears, or null behind the lens. */
function onScreen(
  camera: PerspectiveCamera,
  size: Size,
  x: number,
  z: number,
  foot: number,
): Rect | null {
  const at = (y: number): { x: number; y: number } | null => {
    point.set(x, y, z).project(camera);
    if (point.z > 1) return null;
    return { x: (point.x * 0.5 + 0.5) * size.width, y: (0.5 - point.y * 0.5) * size.height };
  };
  const low = at(foot);
  const crown = at(BODY.crown);
  if (low === null || crown === null) return null;
  const half = (Math.abs(low.y - crown.y) * BODY.half) / (BODY.crown - foot);
  return {
    left: Math.min(low.x, crown.x) - half,
    right: Math.max(low.x, crown.x) + half,
    top: Math.min(low.y, crown.y),
    bottom: Math.max(low.y, crown.y),
  };
}

/** Through the window he is seen in now, back to the camera's whole picture. */
const unframed = (rect: Rect, now: Shot): Rect => ({
  left: rect.left * now.scale + now.x,
  right: rect.right * now.scale + now.x,
  top: rect.top * now.scale + now.y,
  bottom: rect.bottom * now.scale + now.y,
});

/** Dev builds write where he is on the card itself, so a test can hold the card to it. */
function noteWhereHeIs(card: Element | null, him: Rect | null): void {
  if (!import.meta.env.DEV || !(card instanceof HTMLElement) || him === null) return;
  card.dataset['playerBox'] = [him.left, him.top, him.right, him.bottom].map(Math.round).join(' ');
}

/**
 * Who the picture is to have in it beside the player: the last of the others
 * to have spoken in a scene, whoever is answering him, or the one he has
 * stopped beside and is offered a word with.
 */
function lastToSpeak(): AgentView | undefined {
  const id = useComedyView
    .getState()
    .bubbles.filter((one) => !isSelf(one.actorId))
    .at(-1)?.actorId;
  const { agents, spokeTo, pair, action } = useGameStore.getState();
  const answering =
    spokeTo !== null && performance.now() - spokeTo.at < SPEECH_TIMING.holdSeconds * 1000
      ? spokeTo.id
      : undefined;
  const beside = playerBody.speed < STANDING && action === null ? pair?.id : undefined;
  const who = id ?? answering ?? beside;
  return who === undefined ? undefined : agents.find((one) => one.id === who);
}

export function ChoiceFrame({
  focusRef,
}: {
  /** Where the player stands. */
  readonly focusRef: RefObject<readonly [number, number, number]>;
}): null {
  const size = useThree((s) => s.size);
  const shot = useRef<Shot>(WHOLE);

  useEffect(
    () => () => {
      speaking.id = null;
    },
    [],
  );

  useFrame(({ camera }, delta) => {
    /* The lens turns to him (`scene/camera/speakerTurn.ts`). */
    const agent = lastToSpeak();
    speaking.id = agent?.id ?? null;
    if (agent !== undefined) {
      speaking.x = agent.x;
      speaking.z = agent.z;
    }
    if (!(camera instanceof PerspectiveCamera)) return;
    /* The first morning has a shot of its own for the question. */
    const directed = useShowcase.getState().run?.play.kind === 'breakfast';
    const owed = cardOwed() && !directed;
    const now = shot.current;
    if (!owed && now === WHOLE) return;

    let wanted = WHOLE;
    if (owed) {
      const [x, , z] = focusRef.current;
      const his = onScreen(camera, size, x, z, BODY.feet);
      const theirs =
        agent === undefined ? null : onScreen(camera, size, agent.x, agent.z, BODY.chin);
      if (his !== null) {
        const sheet = document.querySelector('[data-move-card]');
        noteWhereHeIs(sheet, his);
        const room = sceneRoom(size.width, size.height, sheet?.getBoundingClientRect() ?? null);
        wanted = shotOf(unframed(his, now), theirs === null ? null : unframed(theirs, now), room);
      }
    }

    const ease = (from: number, to: number): number =>
      prefersReducedMotion() ? to : MathUtils.damp(from, to, EASE, delta);
    const next = {
      x: ease(now.x, wanted.x),
      y: ease(now.y, wanted.y),
      scale: ease(now.scale, wanted.scale),
    };
    if (!owed && Math.hypot(next.x, next.y) < SETTLED) {
      shot.current = WHOLE;
      camera.clearViewOffset();
      return;
    }
    shot.current = next;
    const { width, height } = size;
    camera.setViewOffset(width, height, next.x, next.y, width * next.scale, height * next.scale);
  });

  return null;
}
