import type { CopyId } from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';

/** What each mark says out loud, for a screen reader. Named, not composed. */
export const MARK_COPY: Readonly<Record<EmoteMark, CopyId>> = {
  heart: 'hud.roommates.mark.heart',
  alert: 'hud.roommates.mark.alert',
  zzz: 'hud.roommates.mark.zzz',
  question: 'hud.roommates.mark.question',
};
