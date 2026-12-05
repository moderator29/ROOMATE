/**
 * The two pieces of interface the network owns: how many raccoons are in the
 * flat, and the invite.
 *
 * Both sit top left, clear of the joystick and the action button, and both
 * respect the safe area. The count is live; the invite copies the share link
 * and confirms with a tick, optimistically, because the clipboard has already
 * answered by the time the toast appears.
 */

import { useCallback, useEffect } from 'react';
import { Check, Link2, Users } from 'lucide-react';
import { useNetStore } from './store.ts';
import { shareLink } from './config.ts';
import { playSound } from '../audio/bus.ts';
import './net.css';

/** How long a toast stays up. */
const TOAST_MS = 2400;

/** Above this round trip the dot goes amber, and above the second, coral. */
const PING_FAIR = 120;
const PING_POOR = 260;

function dotColour(ping: number): string {
  if (ping === 0) return 'var(--c-cream-soft, #cfc3e8)';
  if (ping > PING_POOR) return 'var(--c-coral, #e0533f)';
  if (ping > PING_FAIR) return 'var(--c-gold, #f5b427)';
  return 'var(--c-jade, #2f9e6a)';
}

export function NetHud(): React.JSX.Element {
  const roommates = useNetStore((s) => s.roommates);
  const code = useNetStore((s) => s.code);
  const status = useNetStore((s) => s.status);
  const ping = useNetStore((s) => s.ping);
  const toasts = useNetStore((s) => s.toasts);
  const pushToast = useNetStore((s) => s.pushToast);
  const dropToast = useNetStore((s) => s.dropToast);

  // A player who dropped keeps their row in the flat for a minute so they can
  // come back to the same raccoon, but the chip counts who is actually here:
  // after a reload the old session must not read as a second roommate.
  const inFlat = roommates.filter((mate) => mate.connected).length;

  const copyInvite = useCallback(() => {
    const link = shareLink(code);
    playSound('tap');
    // Optimistic: the tick shows at once and only turns into an apology if
    // the clipboard refuses.
    pushToast('Invite link copied', 'good');
    navigator.clipboard?.writeText(link).catch(() => {
      pushToast('Could not copy. Share the code instead.', 'bad');
    });
    navigator.vibrate?.(8);
  }, [code, pushToast]);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) => setTimeout(() => dropToast(toast.id), TOAST_MS));
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [toasts, dropToast]);

  return (
    <>
      <div className="net-strip">
        <span className="net-chip" data-testid="flat-count">
          <Users size={18} aria-hidden />
          {inFlat} in the flat
          <span
            className="net-chip__dot"
            style={{ background: dotColour(ping) }}
            aria-hidden
            data-testid="net-quality"
          />
        </span>
        <button
          type="button"
          className="net-button"
          onClick={copyInvite}
          disabled={status !== 'connected' || code === ''}
          data-testid="copy-invite"
        >
          <Link2 size={18} aria-hidden />
          Invite
        </button>
      </div>

      <div className="net-toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`net-toast net-toast--${toast.tone}`}>
            {toast.tone === 'good' ? <Check size={16} aria-hidden /> : null}
            {toast.text}
          </div>
        ))}
      </div>
    </>
  );
}
