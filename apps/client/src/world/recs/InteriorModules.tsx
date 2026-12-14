/**
 * The recommendation modules standing in an interior, drawn.
 *
 * The one mount an interior scene needs: give it the interior's id and how
 * far night has come, and it draws every glass threshold placed there
 * (`thresholdsIn`). It draws nothing for an interior that has none, so
 * mounting it changes no place until a module is placed.
 */

import { useMemo } from 'react';
import { thresholdsIn } from '@roomate/content';
import { PartsView } from './kit/PartsView.tsx';
import { thresholdParts } from './make/threshold.ts';

interface InteriorModulesProps {
  readonly interiorId: string;
  /** 0 by day, 1 after dark. */
  readonly night: number;
}

export function InteriorModules({
  interiorId,
  night,
}: InteriorModulesProps): React.JSX.Element | null {
  const parts = useMemo(
    () => thresholdsIn(interiorId).flatMap((def) => thresholdParts(def, 0).parts),
    [interiorId],
  );
  if (parts.length === 0) return null;
  return <PartsView parts={parts} night={night} />;
}
