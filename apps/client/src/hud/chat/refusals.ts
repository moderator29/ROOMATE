/**
 * A refusal code from the server, in the player's words.
 *
 * The server never writes a sentence a player reads. It sends a code; this
 * picks the line, and every line says what to do next.
 */

import { tc, ts, type ChatCopyId } from '@roomate/content';
import type { SocialRefused } from '@roomate/shared';

const CHAT: Partial<Record<SocialRefused['code'], ChatCopyId>> = {
  'too-soon': 'chat.too.soon',
  'too-long': 'chat.too.long',
  empty: 'chat.empty.line',
  link: 'chat.link',
  unkind: 'chat.unkind',
};

const VOICE: Partial<Record<SocialRefused['code'], ChatCopyId>> = {
  'too-soon': 'voice.too.soon',
  'too-long': 'voice.too.long',
};

/** The line for a refusal, or null when it is not the chat's to answer. */
export function refusalLine(refused: SocialRefused): string | null {
  switch (refused.of) {
    case 'chat':
      return tc(CHAT[refused.code] ?? 'chat.failed');
    case 'voice':
      return tc(VOICE[refused.code] ?? 'voice.failed');
    case 'say':
      return refused.code === 'too-soon' ? ts('say.too.soon') : tc('chat.failed');
    case 'report':
      return refused.code === 'too-soon' ? ts('report.too.soon') : null;
    case 'gift':
      return null;
  }
}
