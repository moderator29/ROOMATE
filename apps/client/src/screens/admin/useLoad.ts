/**
 * One read, with every state a staff screen has to draw: loading, ready,
 * failed. `reload` runs it again and keeps the old value on screen while
 * it does, so a refresh never flashes an empty list.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Refusal } from '../../lib/messages.ts';
import type { Result } from '../../lib/economy.ts';

export type Load<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly value: T; readonly refreshing: boolean }
  | { readonly status: 'failed'; readonly refusal: Refusal };

export function useLoad<T>(
  read: () => Promise<Result<T>>,
  key: string,
): { readonly load: Load<T>; readonly reload: () => void } {
  const [load, setLoad] = useState<Load<T>>({ status: 'loading' });
  const latest = useRef(0);
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });

  const run = useCallback((): void => {
    const ticket = ++latest.current;
    setLoad((was) =>
      was.status === 'ready' ? { ...was, refreshing: true } : { status: 'loading' },
    );
    void readRef.current().then((result) => {
      if (ticket !== latest.current) return;
      setLoad(
        result.ok
          ? { status: 'ready', value: result.value, refreshing: false }
          : { status: 'failed', refusal: result.refusal },
      );
    });
  }, []);

  useEffect(() => {
    setLoad({ status: 'loading' });
    run();
  }, [key, run]);

  return { load, reload: run };
}
