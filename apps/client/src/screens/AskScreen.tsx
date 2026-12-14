/**
 * Ask: a request for coins, and the two lists it lands in.
 *
 * A request is not a transfer. Nothing moves when one is made, and when one
 * is paid it is `payRequest` in the simulation that moves it — which is also
 * what makes a second tap on the same row do nothing at all, rather than pay
 * twice. This screen never touches a balance.
 */

import { useMemo, useState } from 'react';
import { HandCoins, Inbox, Send } from '../ui/icons/index.ts';
import { formatCoins, t } from '@roomate/content';
import { isUsername, requestsAwaiting, requestsToPay } from '@roomate/sim';
import { Badge, Button, EmptyState, Field, Panel, Screen } from '../ui/index.ts';
import { useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import { RequestRow } from './parts/RequestRow.tsx';
import { amountFromText } from './SendScreen.tsx';
import styles from './AskScreen.module.css';

export function AskScreen(): React.JSX.Element {
  useJarInStep();
  const back = useRouter((s) => s.back);
  const toast = useToasts((s) => s.push);
  const at = useJarClock();
  const wallet = useJar((s) => s.wallet);
  const requests = useJar((s) => s.requests);
  const ask = useJar((s) => s.ask);
  const pay = useJar((s) => s.pay);
  const decline = useJar((s) => s.decline);
  const cancel = useJar((s) => s.cancel);

  const [who, setWho] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rowRefusals, setRowRefusals] = useState<Readonly<Record<number, string>>>({});

  const amountMinor = amountFromText(amountText);
  const owed = useMemo(() => requestsToPay(requests, wallet.username), [requests, wallet.username]);
  const waiting = useMemo(
    () => requestsAwaiting(requests, wallet.username),
    [requests, wallet.username],
  );
  const ready = isUsername(who) && amountMinor > 0 && who.trim().toLowerCase() !== wallet.username;

  const submit = (): void => {
    setAsking(true);
    const made = ask(who, amountMinor, note.trim(), at);
    setAsking(false);
    if (!made.ok) {
      setRefusal(made.reason);
      return;
    }
    setRefusal(null);
    setWho('');
    setAmountText('');
    setNote('');
    toast(
      t('ask.sent', {
        name: made.request.to,
        amount: formatCoins(made.request.amountMinor),
      }),
      'success',
    );
  };

  const settle = (id: number): void => {
    setBusyId(id);
    const done = pay(id, at);
    setBusyId(null);
    if (done.ok) {
      setRowRefusals((was) => drop(was, id));
      toast(t('ask.paid', { name: owed.find((row) => row.id === id)?.from ?? '' }), 'success');
      return;
    }
    setRowRefusals((was) => ({ ...was, [id]: done.reason }));
  };

  return (
    <Screen
      wide
      split
      testId="ask-screen"
      header={
        <SubHeader
          title={t('ask.title')}
          onBack={() => {
            back();
          }}
        />
      }
    >
      <Panel title={t('ask.form.heading')} testId="ask-form">
        <div className={styles.form}>
          <Field
            label={t('ask.who.label')}
            value={who}
            onChange={setWho}
            placeholder={t('send.who.placeholder')}
            hint={t('send.who.hint')}
            maxLength={20}
            testId="ask-to"
          />
          <Field
            label={t('ask.amount.label')}
            value={amountText}
            onChange={(value) => {
              setAmountText(value.replace(/[^0-9]/g, ''));
            }}
            placeholder={t('send.amount.placeholder')}
            mode="numeric"
            maxLength={9}
            testId="ask-amount"
          />
          <Field
            label={t('ask.note.label')}
            value={note}
            onChange={setNote}
            placeholder={t('send.note.placeholder')}
            maxLength={40}
            showCount
            testId="ask-note"
          />
        </div>

        {refusal === null ? null : (
          <p className={styles.refusal} role="alert" data-testid="ask-refusal">
            {refusal}
          </p>
        )}
        <div className={styles.submit}>
          <Button
            block
            size="l"
            icon={<Send size={20} strokeWidth={2.6} />}
            disabled={!ready}
            loading={asking}
            loadingLabel={t('ask.working')}
            onClick={submit}
            feedback="confirm"
            testId="ask-submit"
          >
            {t('ask.action')}
          </Button>
        </div>
      </Panel>

      <Panel
        title={t('ask.owe.heading')}
        action={owed.length === 0 ? undefined : <Badge tone="coral">{owed.length}</Badge>}
        testId="ask-owed"
      >
        {owed.length === 0 ? (
          <EmptyState
            icon={<Inbox size={40} strokeWidth={2} />}
            title={t('ask.owe.none.title')}
            line={t('ask.owe.none.line')}
          />
        ) : (
          <ul className={styles.rows}>
            {owed.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                side="owed"
                busy={busyId === request.id}
                refusal={rowRefusals[request.id] ?? null}
                onPay={() => {
                  settle(request.id);
                }}
                onDecline={() => {
                  decline(request.id);
                  toast(t('ask.declined'));
                }}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t('ask.waiting.heading')} testId="ask-waiting">
        {waiting.length === 0 ? (
          <EmptyState
            icon={<HandCoins size={40} strokeWidth={2} />}
            title={t('ask.waiting.none.title')}
            line={t('ask.waiting.none.line')}
          />
        ) : (
          <ul className={styles.rows}>
            {waiting.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                side="waiting"
                onCancel={() => {
                  cancel(request.id);
                  toast(t('ask.cancelled'));
                }}
              />
            ))}
          </ul>
        )}
      </Panel>
    </Screen>
  );
}

/** Drop one row's refusal once it has gone through. */
function drop(was: Readonly<Record<number, string>>, id: number): Readonly<Record<number, string>> {
  const next = { ...was };
  delete next[id];
  return next;
}
