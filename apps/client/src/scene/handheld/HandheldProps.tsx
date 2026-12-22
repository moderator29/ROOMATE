/**
 * Draws what the driver holds (`driver.ts`): the things themselves, in the
 * world, beside the raccoon rather than inside his build's scale.
 *
 * The printed labels on the shop's foods are drawn with the game's own
 * typeface, so nothing is built until that has arrived (as the photographer's
 * food stage waits, `stills/food/FoodStage.tsx`).
 */

import { useEffect, useState } from 'react';
import { createPortal, useThree } from '@react-three/fiber';
import type { HandheldDriver } from './driver.ts';

let typeReady: Promise<unknown> | null = null;
let typeIsReady = false;

/** True once the labels can be printed: nothing is built before. */
export function handheldReady(): boolean {
  if (!typeIsReady) void labelsReady();
  return typeIsReady;
}

/** Resolves once the labels can be printed. */
export function labelsReady(): Promise<unknown> {
  typeReady ??=
    typeof document === 'undefined' || !('fonts' in document)
      ? Promise.resolve()
      : document.fonts.load('800 40px "Mona Sans"').catch(() => undefined);
  void typeReady.then(() => {
    typeIsReady = true;
  });
  return typeReady;
}

export function HandheldProps({
  driver,
}: {
  readonly driver: HandheldDriver | null;
}): React.JSX.Element | null {
  const scene = useThree((s) => s.scene);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let wanted = true;
    void labelsReady().then(() => {
      if (wanted) setReady(true);
    });
    return () => {
      wanted = false;
    };
  }, []);
  if (driver === null || !ready) return null;
  return createPortal(<primitive object={driver.holder} />, scene);
}
