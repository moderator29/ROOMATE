/**
 * A refusal code from the server, in the player's words.
 *
 * The server never writes a sentence a player reads. It sends a code; this
 * picks the line, and every line says what to do next.
 */

import { tc, ts, type ChatCopyId, type SocialCopyId } from '@roomate/content';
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

/**
 * Why a gift did not go. `unavailable` is the server with sending switched
 * off: a build that offers no gifts never hears it, so this is the last net.
 */
const GIFT: Readonly<Record<string, SocialCopyId>> = {
  unavailable: 'give.unavailable',
  'no-gift': 'give.no.gift',
  'not-near': 'give.not.near',
  'too-soon': 'give.too.soon',
  'day-cap': 'give.day.cap',
  'player-cap': 'give.player.cap',
  short: 'give.short',
  closed: 'give.closed',
  blocked: 'give.blocked',
  gone: 'give.gone',
  self: 'give.self',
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
      return ts(GIFT[refused.code] ?? 'give.failed');
  }
}
