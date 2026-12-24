/** The spot lies under his feet, wherever he is drawn, and there is one. */
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { InstancedMesh, Scene, Vector3 } from 'three';
import { FOOT_SPOTS } from '@roomate/content';
import { bodyAt, bodyHere } from '../scene/bodiesHere.ts';

const fiber = vi.hoisted((): { frames: (() => void)[]; scene: object | null } => ({
  frames: [],
  scene: null,
}));
vi.mock('@react-three/fiber', () => ({
  useFrame: (frame: () => void) => fiber.frames.push(frame),
  useThree: (pick: (state: { scene: unknown }) => unknown) => pick(fiber),
}));
const { FootSpots } = await import('./FootSpots.tsx');

/** Where spots are put, a frame after `parts` came up together in one scene. */
function putBy(parts: readonly ReactElement[]): { x: number; y: number; z: number }[] {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
  fiber.frames.length = 0;
  fiber.scene = new Scene();
  for (const part of parts) renderToStaticMarkup(part);
  const lies: { x: number; y: number; z: number }[] = [];
  vi.spyOn(InstancedMesh.prototype, 'setMatrixAt').mockImplementation(function (
    this: InstancedMesh,
    _,
    place,
  ) {
    const { x, y, z } = new Vector3().setFromMatrixPosition(place);
    lies.push({ x, y, z });
    return this;
  });
  for (const frame of fiber.frames) frame();
  return lies;
}

const pen = {
  createRadialGradient: () => ({ addColorStop: () => undefined }),
  fillRect: () => undefined,
};
const LIFT = FOOT_SPOTS.hall.liftM;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('lies at his own feet when he has stepped aside, on the floor he is on', () => {
  /* His walk has him at 10, 20; he is drawn a step aside of it, as `CharacterRig` writes him. */
  const aside = bodyAt('boss', true, { x: 10, z: 20, facing: 0 });
  Object.assign(aside.aside, { x: 0.5, z: -0.25 });
  Object.assign(aside, { x: 10.5, z: 19.75, y: 1.5 });
  const gone = [aside, bodyAt('nurse', true, { x: 4, z: 7, facing: 0 })].map(bodyHere);
  const lies = putBy([createElement(FootSpots)]);
  for (const go of gone) go();
  expect(lies).toEqual([
    { x: 10.5, y: expect.closeTo(1.5 + LIFT, 5) as number, z: 19.75 },
    { x: 4, y: expect.closeTo(LIFT, 5) as number, z: 7 },
  ]);
});

it('is one, though a hall and a home in the same scene both ask for it', () => {
  const gone = bodyHere(bodyAt('boss', true, { x: 1, z: 2, facing: 0 }));
  const lies = putBy([
    createElement(FootSpots),
    createElement(FootSpots, { look: FOOT_SPOTS.home }),
  ]);
  gone();
  expect(fiber.frames).toHaveLength(2);
  expect(lies).toHaveLength(1);
});
