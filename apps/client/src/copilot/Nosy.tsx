import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Ear, SendHorizontal, SlidersHorizontal, Square, X } from '../ui/icons/index.ts';
import {
  COPILOT_ENGINE_TUNING,
  COPILOT_ENGINE_VOICE,
  COPILOT_NAME,
  COPILOT_SUGGESTIONS,
  COPILOT_TUNING,
  COPILOT_UI,
} from '@roomate/content';
import {
  hintNow,
  pressingSuggestions,
  registryPlaceSource,
  seedPlaceSource,
  suggestFor,
  type CopilotAnswer,
  type CopilotProposal,
  type CopilotSuggestion,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useTravel } from '../map/travelStore.ts';
import { useDriving } from '../state/driving.ts';
import { useHudHidden } from '../hud/hudHidden.ts';
import { useRouter } from '../state/router.ts';
import { cx } from '../ui/cx.ts';
import { dismissHeld } from '../ui/dismissStack.ts';
import { feedback } from '../ui/feedback.ts';
import { usePresence } from '../ui/usePresence.ts';
import { SheetHandle } from '../ui/SheetHandle.tsx';
import { useDismissable } from '../ui/useDismissable.ts';
import {
  askNosy,
  localTransport,
  setNosyTransport,
  type NosyFailure,
  type NosyHistoryTurn,
} from './api.ts';
import { engineTransport, nosyPlayerId } from './engineClient.ts';
import { nosyContextNow } from './contextNow.ts';
import { dispatchProposal, type NosyEffects } from './dispatch.ts';
import { ActionRow, NosyCard } from './NosyCards.tsx';
import { NosyConfirm } from './NosyConfirm.tsx';
import { NosyPrivacy } from './NosyPrivacy.tsx';
import { useNosy, type NosyTurn } from './nosyStore.ts';
import { useNosySettings } from './settings.ts';
import styles from './nosy.module.css';
import { isTyping } from '../input/typing.ts';
import { useLeaving } from '../ui/leaving.ts';

/** Must match the exit animation in nosy.module.css. */
const EXIT_MS = 220;
/** How often the quiet-hint rule is asked, in real milliseconds. */
const HINT_POLL_MS = 2000;

const EFFECTS: NosyEffects = {
  openMap: () => {
    useRouter.getState().go('map');
  },
  openWallet: () => {
    useRouter.getState().go('jar');
  },
  openJobBoard: () => {
    useRouter.getState().go('work');
  },
  planTrip: (placeId) => {
    useTravel.getState().choose(placeId);
    useRouter.getState().go('map');
  },
};

/** The nearest place the registry knows, walking up the address. */
function whereLabel(placeId: string | undefined): string {
  let id = placeId;
  while (id !== undefined && id !== '') {
    const place = seedPlaceSource.byId(id);
    if (place !== undefined) return place.name;
    const cut = id.lastIndexOf('/');
    id = cut > 0 ? id.slice(0, cut) : undefined;
  }
  return COPILOT_UI.whereUnknown;
}

/** Proposals no card carries, drawn under the answer. */
function looseProposals(answer: CopilotAnswer): readonly CopilotProposal[] {
  return answer.proposals.filter(
    (p) => p.target.source !== 'place' && p.target.source !== 'wallet',
  );
}

/**
 * Nosy: the key on the right edge, the quiet hint beside it, and the side
 * sheet (`docs/design/COPILOT.md`). Mounted inside the play screen; it never
 * pauses the game and never covers the middle of it.
 */
export function Nosy(): React.JSX.Element | null {
  const open = useNosy((s) => s.open);
  const setOpen = useNosy((s) => s.setOpen);
  const hint = useNosy((s) => s.hint);
  const keepHistory = useNosySettings((s) => s.keepHistory);
  const hintsOn = useNosySettings((s) => s.hints);
  /* At the wheel or in a confrontation, a tap in that corner costs the player. */
  const driving = useDriving((s) => s.riding !== null);
  const confronted = useGameStore((s) => s.confrontation !== null);
  const away = driving || confronted;

  const toggle = useCallback(
    (next: boolean) => {
      feedback(next ? 'open' : 'close');
      setOpen(next, keepHistory);
    },
    [keepHistory, setOpen],
  );

  /*
   * Stable, because the sheet's dismiss hook re-runs on a new close
   * function, and re-running it pulls focus back to the panel: every
   * keystroke in the field was being taken out of the field.
   */
  const close = useCallback(() => {
    toggle(false);
  }, [toggle]);

  /* The slash key opens Nosy on a keyboard, when nothing is being typed. */
  const leaving = useLeaving();
  useEffect(() => {
    if (leaving) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== '/' || useNosy.getState().open || dismissHeld()) return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      toggle(true);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [toggle, leaving]);

  /* "Smarter answers" decides the transport: off, nothing leaves the device. */
  const smarter = useNosySettings((s) => s.smarter);
  useEffect(() => {
    setNosyTransport(smarter ? engineTransport() : localTransport);
    return () => {
      setNosyTransport(localTransport);
    };
  }, [smarter]);

  /* The room's comfort chip stands where the hint would: the hint waits. */
  const atDevice = useGameStore((s) => s.deviceNear);
  useQuietHint(hintsOn && !open && !away && !atDevice);
  useHudStepsBack(open);

  useEffect(() => {
    if (away && useNosy.getState().open) setOpen(false, keepHistory);
  }, [away, keepHistory, setOpen]);

  if (away) return null;

  return (
    <>
      <button
        type="button"
        className={cx(styles.key, open && styles.keyOpen)}
        aria-label={COPILOT_UI.keyLabel}
        aria-expanded={open}
        onClick={() => {
          toggle(!open);
        }}
        data-testid="nosy-key"
      >
        <Ear size={18} strokeWidth={2.4} aria-hidden />
      </button>
      {hint !== null && !open ? (
        <button
          type="button"
          className={styles.hint}
          onClick={() => {
            useNosy.getState().dropHint();
            toggle(true);
            void ask(COPILOT_SUGGESTIONS[hint]);
          }}
          data-testid="nosy-hint"
        >
          {COPILOT_SUGGESTIONS[hint]}
        </button>
      ) : null}
      <NosySheet open={open} onClose={close} />
    </>
  );
}

/**
 * While the sheet is open the HUD steps back, the way the hide key puts it
 * away, so no control is ever half under the sheet (the action rail sat
 * half under it on a phone). The key's own state is restored on close.
 * `data-nosy` on the document lets other surfaces step aside too.
 */
function useHudStepsBack(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    const before = useHudHidden.getState().hidden;
    useHudHidden.setState({ hidden: true });
    const root = document.documentElement;
    root.dataset['nosy'] = 'open';
    return () => {
      delete root.dataset['nosy'];
      if (!before) useHudHidden.getState().show();
    };
  }, [open]);
}

/** The question in flight, so a new one or Stop can cancel it. */
let inFlight: { readonly controller: AbortController; stopped: boolean } | null = null;

/** The conversation so far, as text, for the engine (it keeps the last few). */
function historyOf(turns: readonly NosyTurn[]): readonly NosyHistoryTurn[] {
  return turns.map((turn) =>
    turn.from === 'player'
      ? { from: 'player', text: turn.text }
      : { from: 'nosy', text: turn.answer.lines.join(' ') },
  );
}

/** The line above an answer the engine could not finish, or null for silence. */
function noteFor(reason: NosyFailure, stopped: boolean): string | null {
  if (stopped) return null;
  if (reason === 'timeout') return COPILOT_ENGINE_VOICE.slow;
  if (reason === 'rate-limited') return COPILOT_ENGINE_VOICE.rateLimited;
  /* No key, offline, or an answer that did not check out: the local answer, said plainly. */
  return null;
}

/**
 * Asks through the one seam (`api.ts`) and records the turn. With "Smarter
 * answers" off the knowledge layer answers on this device; on, the engine
 * streams its steps and checked lines, then its answer. Every stream ends
 * with an answer, the local one whenever anything went wrong.
 */
async function ask(question: string): Promise<void> {
  const text = question.trim().slice(0, COPILOT_TUNING.maxQuestionChars);
  if (text === '') return;
  inFlight?.controller.abort();
  const mine = { controller: new AbortController(), stopped: false };
  inFlight = mine;
  /* The engine gives up at its own timeout; a little more here covers the trip. */
  const timer = window.setTimeout(
    () => {
      mine.controller.abort();
    },
    (COPILOT_ENGINE_TUNING.timeoutSeconds + 2) * 1000,
  );
  const store = useNosy.getState();
  store.setPending({ question: text, phase: 'asking', lines: [] });
  try {
    const parts = askNosy(
      {
        question: text,
        context: nosyContextNow(),
        history: historyOf(store.turns),
        playerId: nosyPlayerId(),
      },
      mine.controller.signal,
    );
    for await (const part of parts) {
      if (inFlight !== mine) return;
      const pending = useNosy.getState().pending;
      if (part.kind === 'working' && pending !== null) {
        useNosy.getState().setPending({ ...pending, phase: part.phase });
      } else if (part.kind === 'line' && pending !== null) {
        useNosy.getState().setPending({ ...pending, lines: [...pending.lines, part.text] });
      } else if (part.kind === 'answer') {
        useNosy.getState().add(text, part.answer, mine.stopped ? null : (part.notice ?? null));
      } else if (part.kind === 'failed') {
        useNosy.getState().add(text, part.answer, noteFor(part.reason, mine.stopped));
      }
    }
  } finally {
    window.clearTimeout(timer);
    if (inFlight === mine) inFlight = null;
  }
}

/** The Stop key: the engine is cut off and the local answer stands in. */
function stopAsking(): void {
  if (inFlight === null) return;
  inFlight.stopped = true;
  inFlight.controller.abort();
}

/** Checks the hint rule now and then, while the sheet is shut. */
function useQuietHint(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    let lastInput = performance.now();
    const touched = (): void => {
      lastInput = performance.now();
      if (useNosy.getState().hint !== null) useNosy.getState().dropHint();
    };
    let shownAt = 0;
    const timer = window.setInterval(() => {
      const state = useNosy.getState();
      if (state.hint !== null) {
        if (performance.now() - shownAt > COPILOT_TUNING.hintShowSeconds * 1000) state.dropHint();
        return;
      }
      const context = nosyContextNow();
      const id = hintNow(
        {
          clock: context.clock,
          hintsOn: true,
          stillSeconds: (performance.now() - lastInput) / 1000,
          busy: dismissHeld() || state.open,
          pressing: pressingSuggestions(context, registryPlaceSource),
        },
        state.ledger,
      );
      if (id !== null) {
        shownAt = performance.now();
        state.showHint(id, useGameStore.getState().clock);
      }
    }, HINT_POLL_MS);
    window.addEventListener('pointerdown', touched);
    window.addEventListener('keydown', touched);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', touched);
      window.removeEventListener('keydown', touched);
    };
  }, [enabled]);
}

function NosySheet({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}): React.JSX.Element | null {
  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);
  const view = useNosy((s) => s.panel);
  const setPanel = useNosy((s) => s.setPanel);
  const turns = useNosy((s) => s.turns);
  const confirming = useNosy((s) => s.confirming);
  const pending = useNosy((s) => s.pending);
  const where = useNosySettings((s) => s.where);
  const [draft, setDraft] = useState('');
  const log = useRef<HTMLDivElement | null>(null);
  const chipRow = useRef<HTMLDivElement | null>(null);
  const [chipsMore, setChipsMore] = useState(false);
  /* The row fades at its right edge while there are more chips to scroll to. */
  const measureChips = useCallback((): void => {
    const row = chipRow.current;
    if (row === null) return;
    setChipsMore(row.scrollLeft + row.clientWidth < row.scrollWidth - 2);
  }, []);

  /* Chips and the place line are read when the sheet opens or a turn lands. */
  const { chips, placeLabel } = useMemo((): {
    readonly chips: readonly CopilotSuggestion[];
    readonly placeLabel: string;
  } => {
    if (!open) return { chips: [], placeLabel: '' };
    const context = nosyContextNow();
    return {
      chips: suggestFor(context, registryPlaceSource),
      placeLabel: whereLabel(context.placeId),
    };
  }, [open, turns.length, where]);
  useEffect(() => {
    const row = chipRow.current;
    if (row === null) return;
    const watch = new ResizeObserver(measureChips);
    watch.observe(row);
    return () => {
      watch.disconnect();
    };
  }, [measureChips, mounted, view, chips]);

  useEffect(() => {
    const box = log.current;
    if (box === null) return;
    /*
     * The newest thing is read from its top: an answer longer than the
     * sheet starts at its first line, not at its last card. A confirm card
     * or a question still in flight sits at the bottom, so those go there.
     */
    const newest = box.querySelector<HTMLElement>('[data-testid="nosy-answer"]:last-of-type');
    const atEnd = confirming !== null || pending !== null || newest === null;
    box.scrollTo({
      top: atEnd ? box.scrollHeight : Math.max(0, newest.offsetTop - 8),
      behavior: 'smooth',
    });
  }, [turns.length, confirming, pending]);

  if (!mounted) return null;
  const leaving = state === 'leaving';

  const onAction = (proposal: CopilotProposal): void => {
    feedback('tap');
    if (dispatchProposal(proposal, false, EFFECTS) === 'needs-confirm') {
      useNosy.getState().askConfirm(proposal);
      return;
    }
    onClose();
  };

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    void ask(draft);
    setDraft('');
  };

  return (
    <aside
      className={cx(styles.sheet, leaving && styles.sheetOut)}
      role="dialog"
      aria-label={COPILOT_NAME}
      inert={leaving}
      tabIndex={-1}
      ref={panel}
      data-testid="nosy-sheet"
    >
      <SheetHandle onClose={onClose} />
      <header className={styles.head}>
        {view === 'privacy' ? (
          <button
            type="button"
            className={styles.headKey}
            aria-label={COPILOT_UI.privacyBack}
            onClick={() => {
              setPanel('chat');
            }}
            data-testid="nosy-privacy-back"
          >
            <ArrowLeft size={18} strokeWidth={2.4} aria-hidden />
          </button>
        ) : (
          <span className={styles.mark} aria-hidden="true">
            <Ear size={18} strokeWidth={2.4} />
          </span>
        )}
        <div className={styles.headText}>
          <h2 className={styles.title}>
            {view === 'privacy' ? COPILOT_UI.privacyTitle : COPILOT_UI.sheetTitle}
          </h2>
          {view === 'chat' ? (
            <p className={styles.where} data-testid="nosy-where">
              {placeLabel}
            </p>
          ) : null}
        </div>
        {view === 'chat' ? (
          <button
            type="button"
            className={styles.headKey}
            aria-label={COPILOT_UI.privacyOpen}
            onClick={() => {
              setPanel('privacy');
            }}
            data-testid="nosy-privacy-open"
          >
            <SlidersHorizontal size={18} strokeWidth={2.4} aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          className={styles.headKey}
          aria-label={COPILOT_UI.close}
          onClick={onClose}
          data-testid="nosy-close"
        >
          <X size={18} strokeWidth={2.4} aria-hidden />
        </button>
      </header>

      {view === 'privacy' ? (
        <div className={styles.scroll}>
          <NosyPrivacy />
        </div>
      ) : (
        <>
          <div
            className={cx(styles.chips, chipsMore && styles.chipsMore)}
            ref={chipRow}
            onScroll={measureChips}
            data-testid="nosy-chips"
          >
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={styles.chip}
                onClick={() => {
                  feedback('select');
                  void ask(chip.question);
                }}
                data-testid={`nosy-chip-${chip.id}`}
              >
                {chip.question}
              </button>
            ))}
          </div>

          <div className={styles.scroll} ref={log} aria-live="polite" data-testid="nosy-log">
            {turns.length === 0 ? <p className={styles.greeting}>{COPILOT_UI.greeting}</p> : null}
            {turns.map((turn) =>
              turn.from === 'player' ? (
                <p key={turn.id} className={styles.asked}>
                  <span className={styles.srOnly}>{COPILOT_UI.you}: </span>
                  {turn.text}
                </p>
              ) : (
                <div
                  key={turn.id}
                  className={styles.answer}
                  data-testid="nosy-answer"
                  data-kind={turn.answer.kind}
                >
                  {turn.note === null ? null : <p className={styles.note}>{turn.note}</p>}
                  {turn.answer.lines.map((line, index) => (
                    <p key={index} className={styles.line}>
                      {line}
                    </p>
                  ))}
                  {turn.answer.cards.map((card, index) => (
                    <NosyCard
                      key={index}
                      card={card}
                      proposals={turn.answer.proposals}
                      onAction={onAction}
                    />
                  ))}
                  <ActionRow proposals={looseProposals(turn.answer)} onAction={onAction} />
                </div>
              ),
            )}
            {pending === null ? null : (
              <>
                <p className={styles.asked}>
                  <span className={styles.srOnly}>{COPILOT_UI.you}: </span>
                  {pending.question}
                </p>
                <div className={styles.answer} data-testid="nosy-pending">
                  {pending.lines.length === 0 ? (
                    <p className={styles.working} role="status">
                      <span className={styles.strokes} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className={styles.workingText}>
                        {pending.phase === 'looking' ? COPILOT_UI.looking : COPILOT_UI.thinking}
                      </span>
                    </p>
                  ) : (
                    pending.lines.map((line, index) => (
                      <p key={index} className={styles.line}>
                        {line}
                      </p>
                    ))
                  )}
                </div>
              </>
            )}
            {confirming === null ? null : (
              <NosyConfirm
                proposal={confirming}
                onNo={() => {
                  feedback('cancel');
                  useNosy.getState().dismissConfirm();
                }}
                onYes={() => {
                  feedback('confirm');
                  dispatchProposal(confirming, true, EFFECTS);
                  useNosy.getState().dismissConfirm();
                  onClose();
                }}
              />
            )}
          </div>

          <form className={styles.ask} onSubmit={submit}>
            <input
              className={styles.input}
              value={draft}
              maxLength={COPILOT_TUNING.maxQuestionChars}
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              /* Typing W, A, S or D must not walk the raccoon. */
              onKeyDown={(event) => {
                if (event.key === 'Escape') return;
                event.stopPropagation();
                /* Asked here rather than left to the form: a game key
                   handler elsewhere may claim Enter before the form sees it. */
                if (event.key === 'Enter') {
                  event.preventDefault();
                  /* The field's own value: a state update from the last
                     keystroke may not have landed yet. */
                  void ask(event.currentTarget.value);
                  setDraft('');
                }
              }}
              onKeyUp={(event) => {
                event.stopPropagation();
              }}
              aria-label={COPILOT_UI.inputLabel}
              placeholder={COPILOT_UI.inputPlaceholder}
              enterKeyHint="send"
              autoComplete="off"
              data-testid="nosy-input"
            />
            {pending === null ? (
              <button
                type="submit"
                className={styles.send}
                aria-label={COPILOT_UI.send}
                disabled={draft.trim() === ''}
                data-testid="nosy-send"
              >
                <SendHorizontal size={18} strokeWidth={2.4} aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                className={styles.send}
                aria-label={COPILOT_UI.stop}
                onClick={stopAsking}
                data-testid="nosy-stop"
              >
                <Square size={16} strokeWidth={2.4} aria-hidden />
              </button>
            )}
          </form>
        </>
      )}
    </aside>
  );
}
