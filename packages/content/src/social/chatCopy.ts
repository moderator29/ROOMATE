/**
 * Every word the chat sheet and the bubbles say.
 *
 * Its own table, beside the social one, because the chat lane owns it.
 * House style: twelve words or fewer, no emoji, no country, no currency
 * symbol. Every refusal says what to do next.
 */

export const CHAT_COPY = {
  /* ------------------------------------------------------- the sheet */
  'chat.open': 'Chat',
  'chat.title': 'Chat',
  'chat.tab.talk': 'Talk',
  'chat.tab.safety': 'Safety',
  'chat.empty': 'Nothing said yet. Say hello.',
  'chat.quick': 'Quick lines',
  'chat.field': 'Type a message',
  'chat.field.hint': 'Only people in this flat see it.',
  'chat.send': 'Send',
  'chat.you': 'You',
  'chat.voice.line': 'Voice note, {seconds}s',
  'chat.voice.play': 'Play voice note from {name}',
  'chat.who': 'Options for {name}',

  /* ------------------------------------------------------ recording */
  'voice.hold': 'Hold to record a voice note',
  'voice.recording': 'Recording. Slide away to cancel.',
  'voice.cancel.armed': 'Let go to cancel',
  'voice.cancelled': 'Voice note cancelled.',
  'voice.short': 'Hold a little longer to record.',
  'voice.sent': 'Voice note sent.',
  'voice.denied': 'No microphone. Allow it in your browser to send voice.',
  'voice.none': 'This browser cannot record voice. Typing still works.',

  /* --------------------------------------------------- when it will not go */
  'chat.too.soon': 'Easy. Give the room a second.',
  'chat.too.long': 'Too long for a bubble. Trim it down.',
  'chat.empty.line': 'Nothing to send yet.',
  'chat.link': 'No links, emails or numbers. Keep details private.',
  'chat.unkind': 'Keep it kind. That did not send.',
  'chat.failed': 'That did not go through. Try again.',
  'voice.too.soon': 'One voice note at a time. Try again shortly.',
  'voice.too.long': 'Ten seconds at most. Try a shorter one.',
  'voice.too.big': 'That clip is too big to send. Try a shorter one.',
  'voice.failed': 'The voice note did not arrive. Try again.',

  /* ------------------------------------------------------ live voice */
  'live.on': 'Talk out loud to people near you',
  'live.off': 'Stop talking out loud',
  'live.started': 'Mic on. People near you can hear you.',
  'live.stopped': 'Mic off.',
  'live.denied': 'No microphone. Allow it in your browser to talk.',
  'live.disabled': 'Live voice is off in Chat settings.',

  /* ---------------------------------------------------- one person */
  'person.mute': 'Mute',
  'person.unmute': 'Unmute',
  'person.report': 'Report',
  'person.muted': 'Muted. Nothing of theirs reaches you.',
  'person.unmuted': 'Unmuted.',
  'person.report.lead': 'They are muted at once. Pick what happened.',
  'person.report.done': 'Reported and muted.',
  'person.back': 'Back',

  /* ---------------------------------------------------- the floor */
  'safety.hear.text': 'Hear typed messages',
  'safety.hear.text.hint': 'Quick lines always come through.',
  'safety.hear.voice': 'Hear voice notes',
  'safety.hear.voice.hint': 'Off means clips never reach this device.',
  'safety.hear.live': 'Live voice nearby',
  'safety.hear.live.hint': 'Off means no live voice, in or out.',
  'safety.muted': 'Muted',
  'safety.muted.none': 'Nobody muted.',
  'safety.floor.one': 'Only people in this flat see or hear you.',
  'safety.floor.two': 'Links, emails, numbers and slurs are stopped.',
  'safety.floor.three': 'Voice notes play once. Nothing is stored.',
  'safety.floor.live': 'Live voice is off until you tap the mic.',
  'safety.floor.four': 'Tap any bubble to mute or report.',
} as const;

export type ChatCopyId = keyof typeof CHAT_COPY;

/** One line, with its placeholders filled. */
export function tc(id: ChatCopyId, vars?: Readonly<Record<string, string | number>>): string {
  const line = CHAT_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
