/**
 * Says to the server, once a minute, that somebody is playing: how a real
 * day gets counted for a player who settles nothing in it.
 *
 * It says so only while the flat or the city is on screen and the page is in
 * front, and stops for the day as soon as the server has counted it. How
 * many minutes make a day, and how fast they may come, are the server's
 * business and its clock's: this sends no figure of any kind.
 */

import { useEffect } from 'react';
import { PLAYED } from '@roomate/content';
import { utcDay } from '@roomate/sim';
import { playsOnServer, purseLink } from './onePurse.ts';
import { usePurseMirror } from './serverPurse.ts';

/** The day the server last said it had counted, so nothing more is sent in it. */
let counted = -1;

export async function sayPlaying(): Promise<void> {
  if (!playsOnServer() || document.visibilityState !== 'visible') return;
  const today = utcDay(Date.now());
  if (counted === today) return;
  const { transport, identity, purse } = purseLink();
  const who = await identity();
  if (who === null) return;
  const said = await transport.minute(who);
  if (!said.sent) return;
  const { pays, days } = said.body;
  if (days?.today === true) {
    counted = today;
    // The day may have brought a prize with it.
    void purse.refresh();
    return;
  }
  const { view } = usePurseMirror.getState();
  if (view === null) void purse.refresh();
  else usePurseMirror.setState({ view: { ...view, pays, days } });
}

/** Runs while a place is on screen. */
export function useDayMinutes(): void {
  useEffect(() => {
    if (!playsOnServer()) return undefined;
    void sayPlaying();
    const timer = setInterval(() => void sayPlaying(), PLAYED.sayEverySeconds * 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
}
