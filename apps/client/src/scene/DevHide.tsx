/**
 * Dev only: `?hide=duvet` stops drawing every node of that name in the room.
 *
 * For a picture of something with one of its named parts turned back (a bed
 * with its made duvet gone) before anything in the game does it. It reads
 * the address once, does nothing in a build, and runs no frame work unless
 * the address asks.
 */

import { useFrame } from '@react-three/fiber';

const ASKED =
  import.meta.env.DEV && typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('hide')
    : null;

function Hide({ name }: { readonly name: string }): null {
  useFrame(({ scene }) => {
    scene.traverse((node) => {
      if (node.name === name && node.visible) node.visible = false;
    });
  });
  return null;
}

export function DevHide(): React.JSX.Element | null {
  return ASKED === null || ASKED === '' ? null : <Hide name={ASKED} />;
}
