/**
 * Send: coins to another player, with the guard in front of them.
 *
 * The rule this screen exists to keep: nothing moves until `reviewSend` has
 * been asked. A `stop` finding disables the button and prints its own reason;
 * a `care` finding opens a sheet with the reasons on it and needs a second,
 * deliberate press. The lookalike finding carries the trusted handle it
 * thinks is being imitated, so the sheet offers to swap to it rather than
 * only warning.
 *
 * None of those words are written here. Every one is the finding's own
 * `reason`, in the voice `packages/sim/src/economy/safety.ts` wrote it in.
 */

import { useMemo, useRef, useState } from 'react';
import { CHARACTERS, coins, t } from '@roomate/content';
import { canSend, reviewSend, type SafetyFinding, type Txn } from '@roomate/sim';
import { Button, Chip, Field, Panel, Sheet } from '../ui/index.ts';
import { Figure } from './lifekit/Figure.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeQuiet, LifeSection } from './lifekit/LifeSection.tsx';
import { Send as SendIcon, ShieldAlert, UserRound } from './lifekit/icons.ts';
import { housemateHandles, useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { Coins } from './parts/Coins.tsx';
import styles from './SendScreen.module.css';
import { useBalance } from '../state/onePurse.ts';

/** A roommate's name for a chip, from their handle (their character id). */
function nameOf(handle: string): string {
  return CHARACTERS.find((character) => character.id === handle)?.name ?? handle;
}

/** Each Send form gets its own key, so one press can leave only once. */
let forms = 0;
function nextFormKey(day: number, minuteOfDay: number): string {
  forms += 1;
  return `send:${String(day)}:${String(Math.floor(minuteOfDay))}:${String(forms)}`;
}

/**
 * Whole Coins typed into a box, as minor units.
 *
 * Digits only: a player who types a decimal point is trying to describe a
 * fraction of a Coin, and there is no such thing. Returns nought for an
 * empty box so the guard can object to it in its own words.
 */
export function amountFromText(text: string): number {
  const digits = text.replace(/[^0-9]/g, '');
  if (digits === '') return 0;
  const whole = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(whole)) return 0;
  return coins(whole);
}

/** The most a player can type into the box, in whole Coins. */
const AMOUNT_MAX_DIGITS = 9;

export function SendScreen(): React.JSX.Element {
  useJarInStep();
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const at = useJarClock();
  const wallet = useJar((s) => s.wallet);
  const balance = useBalance();
  const send = useJar((s) => s.send);

  const [to, setTo] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<Txn | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const characterId = useProfile((s) => s.characterId);
  const formKey = useRef<string | null>(null);
  formKey.current ??= nextFormKey(at.day, at.minuteOfDay);

  const amountMinor = amountFromText(amountText);
  const known = useMemo(() => housemateHandles(characterId), [characterId]);
  const review = useMemo(
    () => reviewSend(wallet, to, amountMinor, note, at.day, [], known),
    [wallet, to, amountMinor, note, at.day, known],
  );

  const stops = review.findings.filter((finding) => finding.level === 'stop');
  const cares = review.findings.filter((finding) => finding.level === 'care');
  const lookalike = cares.find((finding) => finding.code === 'lookalike');
  /*
   * `reviewSend` objects to an empty form, which is true and unkind to read
   * before anything has been typed. The reasons appear once the player has
   * started; the button stays off until the guard is happy either way.
   */
  const started = to.trim() !== '' || amountText !== '';
  const ready = canSend(review);

  const commit = (): void => {
    setSending(true);
    /*
     * The guard runs again here, against the wallet as it is now. The one in
     * the render decides what the screen says; this one decides whether the
     * coins move, and it is the only thing that applies the daily send cap —
     * nothing downstream of here knows about it.
     */
    const final = reviewSend(wallet, to, amountMinor, note, at.day, [], known);
    if (!canSend(final)) {
      setSending(false);
      setAsking(false);
      setFailure(final.findings.find((f) => f.level === 'stop')?.reason ?? t('send.failed'));
      return;
    }
    const done = send(to, amountMinor, note.trim(), at, formKey.current ?? '');
    setSending(false);
    setAsking(false);
    if (!done.ok) {
      setFailure(done.reason);
      return;
    }
    setFailure(null);
    setReceipt(done.txn);
  };

  const attempt = (): void => {
    if (!ready) return;
    if (cares.length > 0) {
      setAsking(true);
      return;
    }
    commit();
  };

  const clear = (): void => {
    formKey.current = nextFormKey(at.day, at.minuteOfDay);
    setReceipt(null);
    setFailure(null);
    setTo('');
    setAmountText('');
    setNote('');
  };

  if (receipt !== null) {
    return (
      <ScreenSheet
        title={t('send.title')}
        onBack={() => {
          back();
        }}
        size="wide"
        testId="send-screen"
      >
        <Panel tone="gold" testId="send-receipt">
          <div className={styles.receipt}>
            <span className={styles.receiptMark} aria-hidden="true">
              <SendIcon size={28} strokeWidth={2.6} />
            </span>
            <h2 className={styles.receiptTitle}>{t('send.receipt.title')}</h2>
            <Coins exact amountMinor={receipt.amountMinor} size="hero" sign="out" />
            <p className={styles.receiptLine}>
              {t('send.receipt.line', { name: receipt.counterparty })}
            </p>
            <p className={styles.receiptLine}>
              {t('send.receipt.left')}{' '}
              <Coins exact amountMinor={receipt.balanceAfter} size="small" />
            </p>
          </div>
          <div className={styles.receiptActions}>
            <Button
              block
              onClick={() => {
                go('jar');
              }}
              feedback="confirm"
              testId="receipt-done"
            >
              {t('send.receipt.done')}
            </Button>
            <Button block variant="secondary" onClick={clear} testId="receipt-again">
              {t('send.receipt.again')}
            </Button>
          </div>
        </Panel>
      </ScreenSheet>
    );
  }

  const named = to.trim().toLowerCase();
  const afterMinor = balance - amountMinor;

  return (
    <ScreenSheet
      title={t('send.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="send-screen"
    >
      <LifeLayout
        side="end"
        summary={
          <>
            <Figure
              label={t('send.preview.label')}
              value={<Coins exact amountMinor={amountMinor} size="hero" testId="send-preview" />}
              notes={[
                named === '' ? t('send.preview.nobody') : t('send.preview.to', { name: named }),
                <>
                  {t('send.preview.after')}
                  <Coins exact amountMinor={Math.max(0, afterMinor)} size="small" />
                </>,
              ]}
            />
            <Button
              block
              disabled={!ready || !started}
              loading={sending}
              loadingLabel={t('send.working')}
              onClick={attempt}
              feedback="confirm"
              testId="send-submit"
            >
              {t('send.action')}
            </Button>
          </>
        }
      >
        <LifeSection title={t('send.recent.heading')} testId="send-recent">
          {known.length === 0 ? (
            <LifeQuiet>{t('send.recent.none')}</LifeQuiet>
          ) : (
            <div className={styles.people}>
              {known.map((handle) => (
                <Chip
                  key={handle}
                  icon={<UserRound size={18} aria-hidden />}
                  selected={handle === named}
                  onClick={() => {
                    setTo(handle);
                  }}
                  testId={`contact-${handle}`}
                >
                  {nameOf(handle)}
                </Chip>
              ))}
            </div>
          )}
        </LifeSection>

        <div className={styles.form}>
          <Field
            label={t('send.who.label')}
            value={to}
            onChange={setTo}
            placeholder={t('send.who.placeholder')}
            hint={t('send.who.hint')}
            maxLength={20}
            testId="send-to"
          />
          <Field
            label={t('send.amount.label')}
            value={amountText}
            onChange={(value) => {
              setAmountText(value.replace(/[^0-9]/g, ''));
            }}
            placeholder={t('send.amount.placeholder')}
            mode="numeric"
            maxLength={AMOUNT_MAX_DIGITS}
            testId="send-amount"
          />
          <Field
            label={t('send.note.label')}
            value={note}
            onChange={setNote}
            placeholder={t('send.note.placeholder')}
            maxLength={40}
            showCount
            testId="send-note"
          />

          {stops.length === 0 || !started ? null : (
            <ul className={styles.stops} data-testid="send-stops">
              {stops.map((finding) => (
                <li key={finding.code} className={styles.stop}>
                  <ShieldAlert size={18} aria-hidden="true" />
                  {finding.reason}
                </li>
              ))}
            </ul>
          )}

          {lookalike?.about === undefined ? null : (
            <button
              type="button"
              className={styles.didYouMean}
              onClick={() => {
                setTo(lookalike.about ?? '');
              }}
              data-testid="send-didyoumean"
            >
              <span className={styles.didYouMeanLine}>
                {t('send.didyoumean', { name: lookalike.about })}
              </span>
              <span className={styles.didYouMeanAction}>
                {t('send.didyoumean.use', { name: lookalike.about })}
              </span>
            </button>
          )}

          {failure === null ? null : (
            <div className={styles.failure} role="alert" data-testid="send-failure">
              <p className={styles.failureLine}>{t('send.failed')}</p>
              <p className={styles.failureReason}>{failure}</p>
              <Button
                size="s"
                variant="secondary"
                onClick={() => {
                  setFailure(null);
                }}
                testId="send-retry"
              >
                {t('send.retry')}
              </Button>
            </div>
          )}
        </div>
      </LifeLayout>

      <Sheet
        open={asking}
        title={t('send.guard.title')}
        onClose={() => {
          setAsking(false);
        }}
        testId="send-guard"
      >
        <ul className={styles.cares}>
          {cares.map((finding) => (
            <li key={finding.code} className={styles.care} data-testid={`care-${finding.code}`}>
              <ShieldAlert size={18} aria-hidden="true" />
              <span>
                {finding.reason}
                {about(finding)}
              </span>
            </li>
          ))}
        </ul>
        <div className={styles.guardSum}>
          <Coins exact amountMinor={amountMinor} size="row" sign="out" />
          <span className={styles.guardTo}>{to.trim().toLowerCase()}</span>
        </div>
        <div className={styles.guardActions}>
          <Button block variant="danger" onClick={commit} feedback="confirm" testId="send-confirm">
            {t('send.guard.confirm')}
          </Button>
          <Button
            block
            variant="ghost"
            onClick={() => {
              setAsking(false);
            }}
            feedback="cancel"
            testId="send-back"
          >
            {t('send.guard.back')}
          </Button>
        </div>
      </Sheet>
    </ScreenSheet>
  );
}

/** The handle a finding is about, when it names one. */
function about(finding: SafetyFinding): React.JSX.Element | null {
  if (finding.about === undefined) return null;
  return <strong className={styles.about}>{finding.about}</strong>;
}
