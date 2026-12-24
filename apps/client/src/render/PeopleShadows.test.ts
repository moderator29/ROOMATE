/** The spot lies under his feet, wherever he is drawn. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { InstancedMesh, Vector3 } from 'three';
import { bodyAt, bodyHere } from '../scene/bodiesHere.ts';

const frames = vi.hoisted((): (() => void)[] => []);
vi.mock('@react-three/fiber', () => ({
  useFrame: (frame: () => void) => frames.push(frame),
  useThree: () => null,
}));
const { FootSpots } = await import('./PeopleShadows.tsx');

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('lies at his own feet when he has stepped aside, and not a step further', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
  renderToStaticMarkup(createElement(FootSpots));
  const lies: [number, number][] = [];
  vi.spyOn(InstancedMesh.prototype, 'setMatrixAt').mockImplementation(function (
    this: InstancedMesh,
    _,
    place,
  ) {
    const { x, z } = new Vector3().setFromMatrixPosition(place);
    lies.push([x, z]);
    return this;
  });

  /* His walk has him at 10, 20; he is drawn a step aside of it, as `CharacterRig` writes him. */
  const aside = bodyAt('boss', true, { x: 10, z: 20, facing: 0 });
  Object.assign(aside.aside, { x: 0.5, z: -0.25 });
  Object.assign(aside, { x: 10.5, z: 19.75 });
  const others = [aside, bodyAt('nurse', true, { x: 4, z: 7, facing: 0 })].map(bodyHere);
  for (const frame of frames) frame();
  for (const gone of others) gone();
  expect(lies).toEqual([
    [10.5, 19.75],
    [4, 7],
  ]);
});
