/**
 * Send Coin to the raccoon in front of you.
 *
 * A side sheet with four one-tap amounts. What leaves this device is who,
 * how much and the player's own token — never a balance and never a price.
 * The server checks the two of them are standing together, then asks
 * Supabase's `send_coin` to move it as this player; the balance that comes
 * back is Supabase's, and the jar on screen is re-read from it.
 */

import { useEffect, useState } from 'react';
import { COIN_SEND, formatCoins, mp } from '@roomate/content';
import { Button, Sheet, feedback } from '../../ui/index.ts';
import { useNet } from '../NetProvider.tsx';
import { useNetStore } from '../store.ts';
import { supabase } from '../../lib/supabase.ts';
import { useWallet } from '../../lib/wallet.ts';
import styles from './play.module.css';

export interface SendCoinSheetProps {
  /** The session id of the raccoon in front of the player, or null when the sheet is shut. */
  readonly to: string | null;
  readonly name: string;
  readonly onClose: () => void;
}

async function freshToken(): Promise<string | null> {
  const client = supabase();
  if (client === null) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

export function SendCoinSheet({ to, name, onClose }: SendCoinSheetProps): React.JSX.Element {
  const net = useNet();
  const result = useNetStore((s) => s.coinResult);
  const [waiting, setWaiting] = useState<string | null>(null);
  const [line, setLine] = useState<string | null>(null);

  useEffect(() => {
    if (to === null) {
      setLine(null);
      setWaiting(null);
    }
  }, [to]);

  useEffect(() => {
    if (result === null || result.requestId !== waiting) return;
    useNetStore.getState().setCoinResult(null);
    setWaiting(null);
    if (result.ok) {
      // The money landing, not the button: the coin plays once the server
      // says it moved.
      feedback('coin');
      useNetStore
        .getState()
        .pushToast(mp('coin.sent', { amount: formatCoins(result.amountMinor), name }), 'good');
      void useWallet.getState().load();
      onClose();
      return;
    }
    setLine(mp(`coin.refused.${result.code}`));
  }, [result, waiting, name, onClose]);

  const send = (amountMinor: number): void => {
    if (to === null) return;
    setLine(null);
    void freshToken().then((accessToken) => {
      if (accessToken === null) {
        setLine(mp('coin.guest'));
        return;
      }
      const requestId = crypto.randomUUID();
      setWaiting(requestId);
      net.connection.sendCoin({ requestId, to, amountMinor, accessToken });
    });
  };

  return (
    <Sheet open={to !== null} title={mp('coin.title')} onClose={onClose} testId="coin-sheet">
      <div className={styles.coinSheet}>
        <p className={styles.coinTo}>{mp('coin.to', { name })}</p>
        <div className={styles.coinAmounts}>
          {COIN_SEND.quickMinor.map((amount) => (
            <Button
              key={amount}
              variant="primary"
              onClick={() => send(amount)}
              disabled={waiting !== null}
              loading={waiting !== null}
              loadingLabel={mp('coin.sending')}
              /*
               * A button answers the thumb and nothing else (the founder's
               * ruling of 9 December). The coin is the money landing, so it
               * is played once the server says the send went through, below,
               * rather than on the press that might still be refused.
               */
              feedback="tap"
              testId={`coin-send-${String(amount)}`}
            >
              {formatCoins(amount)}
            </Button>
          ))}
        </div>
        {line === null ? null : (
          <p className={styles.coinLine} role="status" data-testid="coin-line">
            {line}
          </p>
        )}
      </div>
    </Sheet>
  );
}
