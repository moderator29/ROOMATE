/** What stands under a roof: marked, so the lying snow passes it over (`winter/snowCover.ts`). */

import { useLayoutEffect, useRef } from 'react';
import type { Group } from 'three';

export function Indoors({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  const root = useRef<Group>(null);
  useLayoutEffect(() => {
    root.current?.traverse((object) => {
      object.userData.roomateNoSnow = true;
    });
  });
  return <group ref={root}>{children}</group>;
}
