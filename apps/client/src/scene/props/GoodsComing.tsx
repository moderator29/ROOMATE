/**
 * Stands in for a shop's goods while they are on their way. They fill the
 * place and are not the place itself (`fillingComing`): the door waits a few
 * seconds for them, then opens on bare shelves, and they ease in when they
 * come.
 *
 * It goes as soon as the goods stand there, as soon as they are known to be
 * lost, and when he leaves first, so nothing is ever left waiting.
 */

import { useLayoutEffect } from 'react';
import { fillingComing } from '../../perf/worldLoad.ts';

export function GoodsComing(): null {
  useLayoutEffect(fillingComing, []);
  return null;
}
