/**
 * Stands in for a place while its code and its shell are on their way, and
 * keeps its door shut until they are in: the `Suspense` fallback of every
 * place that draws its own world (`worldLoad.ts`, `placeComing`).
 */

import { useLayoutEffect } from 'react';
import { placeComing } from './worldLoad.ts';

export function PlaceComing(): null {
  useLayoutEffect(placeComing, []);
  return null;
}
