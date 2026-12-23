/**
 * The walking guide, asked for from a mission: the small map in the corner
 * and his prints on the pavement, to where the mission is waiting.
 *
 * The guide knows every street, so it is fetched when it is first wanted and
 * never with the card that offers it.
 */

import { storyLine } from '@roomate/content';
import { loadChunk } from '../../platform/loadChunk.ts';
import { useToasts } from '../../state/toasts.ts';

const guide = () => loadChunk(() => import('../../nav/guideStore.ts'));

function refused(): void {
  useToasts.getState().push(storyLine('noWay'));
}

export function showWay(place: string): void {
  void guide().then(({ useGuide }) => {
    if (!useGuide.getState().toPlace(place)) refused();
  }, refused);
}

export function hideWay(): void {
  void guide().then(({ useGuide }) => {
    useGuide.getState().stop();
  }, refused);
}
