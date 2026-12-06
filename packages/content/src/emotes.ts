/**
 * The copy id for each emote mark.
 *
 * Kept as a record rather than built with a template string, so the ids
 * stay literal: a `t(`emote.${mark}`)` would typecheck against nothing and
 * a renamed mark would fail at runtime in a screen reader, where nobody
 * would hear it.
 */

import type { EmoteMark } from '@roomate/shared';
import type { CopyId } from './copy.js';

export const EMOTE_COPY: Readonly<Record<EmoteMark, CopyId>> = {
  alert: 'emote.alert',
  question: 'emote.question',
  heart: 'emote.heart',
  zzz: 'emote.zzz',
};
