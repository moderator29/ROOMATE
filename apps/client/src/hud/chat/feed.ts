/**
 * Where a line lands when it arrives: the history, the bubble, the speaker.
 *
 * The server has already decided who should hear what — a mute, a switched
 * off setting and the flat's own walls are all enforced there. The checks
 * here are the belt to that pair of braces: a mute tapped a moment ago takes
 * effect on this screen before the server has heard about it.
 */

import { PHRASES, type PhraseDef } from '@roomate/content';
import type { ChatLine, PhraseId, VoiceNote } from '@roomate/shared';
import { useNetStore } from '../../net/store.ts';
import { scheduleDrop, useChatStore } from './chatStore.ts';
import { playVoice, stopAllVoice } from './voicePlayer.ts';

function mutedHere(by: string): boolean {
  return useNetStore.getState().muted.includes(by);
}

/** A typed line from the server. */
export function hearLine(line: ChatLine, selfId: string): void {
  if (line.by !== selfId) {
    if (mutedHere(line.by) || !useChatStore.getState().prefs.text) return;
  }
  useChatStore
    .getState()
    .hear(
      { key: `t${String(line.id)}`, by: line.by, kind: 'text', text: line.text, durationMs: 0 },
      selfId,
    );
}

/**
 * A voice note from the server. Your own comes back too, so you can see it
 * went; it is not played back at you.
 */
export function hearVoice(note: VoiceNote, selfId: string): void {
  const mine = note.by === selfId;
  if (!mine && (mutedHere(note.by) || !useChatStore.getState().prefs.voice)) return;
  const key = `v${String(note.id)}`;
  useChatStore
    .getState()
    .hear({ key, by: note.by, kind: 'voice', text: '', durationMs: note.durationMs }, selfId);
  if (mine) {
    // The sender sees their own raccoon talking for as long as the others hear him.
    useChatStore.getState().setPlaying(key, true);
    scheduleDrop(key, note.durationMs);
    return;
  }
  playVoice(key, note.mime, note.data);
}

const LINES = new Map<string, PhraseDef>(PHRASES.map((phrase) => [phrase.id, phrase]));

/** Quick lines carry no server id, so they are numbered here. */
let sayCount = 0;

/** A quick line: an id from the server, the words from this build's phrasebook. */
export function hearSay(by: string, phraseId: PhraseId, selfId: string): void {
  if (by !== selfId && mutedHere(by)) return;
  const phrase = LINES.get(phraseId);
  if (phrase === undefined) return;
  useChatStore
    .getState()
    .hear(
      { key: `s${String((sayCount += 1))}`, by, kind: 'say', text: phrase.line, durationMs: 0 },
      selfId,
    );
}

/** The flat was left: nothing said there is kept, and nothing keeps playing. */
export function forgetChat(): void {
  stopAllVoice();
  useChatStore.getState().reset();
}
