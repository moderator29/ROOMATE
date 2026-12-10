/**
 * Whether live voice is on for this player, right here.
 *
 * Two answers in one: what the player chose, and — until they have chosen —
 * what the place they are standing in says. Their own flat starts on; a
 * street, a shop or a venue starts off, because taking part means answering
 * calls from whoever is in the place, and answering one hands that caller
 * this device's network addresses. `liveVoiceDefaultsOn` holds that rule, in
 * content, with the reason.
 *
 * Everything that acts on live voice reads it from here — the manager, the
 * microphone key, the rings over heads, and the settings pushed to the
 * server — so there is one answer rather than five.
 */

import { liveVoiceDefaultsOn } from '@roomate/content';
import { usePlace } from '../../world/place/placeStore.ts';
import { useChatStore, type ChatPrefs } from './chatStore.ts';

/** Pure, so the rule is tested without a browser. */
export function liveVoiceOn(prefs: ChatPrefs, place: string): boolean {
  return prefs.liveChosen ? prefs.live : liveVoiceDefaultsOn(place);
}

/** The same answer, following the player from room to room. */
export function useLiveVoiceOn(): boolean {
  const prefs = useChatStore((state) => state.prefs);
  const place = usePlace((state) => state.place);
  return liveVoiceOn(prefs, place);
}
