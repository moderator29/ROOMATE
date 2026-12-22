/**
 * The device's own back gesture, for the phone.
 *
 * Opening the phone leaves one entry in the history, marked, on the same
 * address. Back from the phone's home screen lands before it and closes the
 * phone; back from a place opened off the phone lands on it, and the phone
 * is out again.
 */

import { useEffect, useRef } from 'react';
import { useLeaving } from '../../ui/leaving.ts';
import { usePhone } from '../../state/phone.ts';
import { useRouter } from '../../state/router.ts';

/** The entry the phone left, with the router's own mark kept on it. */
const ENTRY = { roomate: true, phone: true } as const;

/** True once this page has left the entry itself: a reload on it is not a way back. */
let left = false;

function onEntry(): boolean {
  const state: unknown = window.history.state;
  return typeof state === 'object' && state !== null && 'phone' in state;
}

export function usePhoneBack(open: boolean): void {
  const was = useRef(false);
  const from = useRef(useRouter.getState().route);

  /* Back to the game off a place the phone opened. The entry is the memory:
     the phone goes with the screen, so nothing here sees it leave. */
  const leaving = useLeaving();
  useEffect(() => {
    if (!leaving && left && onEntry()) usePhone.getState().show();
  }, [leaving]);

  useEffect(() => {
    if (open && !onEntry()) {
      window.history.pushState(ENTRY, '');
      left = true;
    }
    /* Put away by its own key: the entry goes with it. Sent to a place
       instead, the route has moved on and the entry stays to come back to. */
    if (!open && was.current && onEntry() && useRouter.getState().route === from.current) {
      window.history.back();
    }
    was.current = open;
  }, [open]);

  useEffect(() => {
    const onPop = (): void => {
      if (!onEntry() && usePhone.getState().open) usePhone.getState().hide();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
    };
  }, []);
}
