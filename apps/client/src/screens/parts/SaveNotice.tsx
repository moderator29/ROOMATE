/**
 * Telling the player when the game cannot remember.
 *
 * One toast per problem per session, the first time the shell is on screen:
 * a browser refusing storage, a save that could not be read, a week that
 * came back with holes. Each line says what happened and what it means for
 * them, and none of them stops the game — the flat is still playable with
 * nothing saved, and saying so is the whole point.
 */

import { useEffect } from 'react';
import { t, type CopyId } from '@roomate/content';
import { useSaveHealth, type SaveIssue } from '../../state/saveHealth.ts';
import { useToasts } from '../../state/toasts.ts';

const LINE: Readonly<Record<SaveIssue, CopyId>> = {
  blocked: 'save.blocked',
  unreadable: 'save.unreadable',
  partial: 'save.partial',
};

export function SaveNotice(): null {
  const issues = useSaveHealth((s) => s.issues);
  const takeUntold = useSaveHealth((s) => s.takeUntold);
  const pushToast = useToasts((s) => s.push);

  useEffect(() => {
    for (const issue of takeUntold()) pushToast(t(LINE[issue]), 'info');
  }, [issues, takeUntold, pushToast]);

  return null;
}
