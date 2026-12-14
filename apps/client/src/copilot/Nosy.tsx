import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Ear, SendHorizontal, SlidersHorizontal, X } from 'lucide-react';
import { COPILOT_NAME, COPILOT_SUGGESTIONS, COPILOT_TUNING, COPILOT_UI } from '@roomate/content';
import {
  answerQuestion,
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
import { useRouter } from '../state/router.ts';
import { cx } from '../ui/cx.ts';
import { dismissHeld } from '../ui/dismissStack.ts';
import { feedback } from '../ui/feedback.ts';
import { usePresence } from '../ui/usePresence.ts';
import { useDismissable } from '../ui/useDismissable.ts';
import { nosyContextNow } from './contextNow.ts';
import { dispatchProposal, type NosyEffects } from './dispatch.ts';
import { ActionRow, NosyCard } from './NosyCards.tsx';
import { NosyConfirm } from './NosyConfirm.tsx';
import { NosyPrivacy } from './NosyPrivacy.tsx';
import { useNosy } from './nosyStore.ts';
import { useNosySettings } from './settings.ts';
import styles from './nosy.module.css';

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

  /* The slash key opens Nosy on a keyboard, when nothing is being typed. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== '/' || useNosy.getState().open || dismissHeld()) return;
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      event.preventDefault();
      toggle(true);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [toggle]);

  useQuietHint(hintsOn && !open && !away);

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
            ask(COPILOT_SUGGESTIONS[hint]);
          }}
          data-testid="nosy-hint"
        >
          {COPILOT_SUGGESTIONS[hint]}
        </button>
      ) : null}
      <NosySheet
        open={open}
        onClose={() => {
          toggle(false);
        }}
      />
    </>
  );
}

/** Asks the knowledge layer and records the turn. Local, so it is instant. */
function ask(question: string): void {
  const text = question.trim().slice(0, COPILOT_TUNING.maxQuestionChars);
  if (text === '') return;
  const answer = answerQuestion(text, nosyContextNow(), registryPlaceSource);
  useNosy.getState().add(text, answer);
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
  const where = useNosySettings((s) => s.where);
  const [draft, setDraft] = useState('');
  const log = useRef<HTMLDivElement | null>(null);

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
    const box = log.current;
    if (box !== null) box.scrollTop = box.scrollHeight;
  }, [turns.length, confirming]);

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
    ask(draft);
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
          <div className={styles.chips} data-testid="nosy-chips">
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={styles.chip}
                onClick={() => {
                  feedback('select');
                  ask(chip.question);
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
                  ask(event.currentTarget.value);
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
            <button
              type="submit"
              className={styles.send}
              aria-label={COPILOT_UI.send}
              disabled={draft.trim() === ''}
              data-testid="nosy-send"
            >
              <SendHorizontal size={18} strokeWidth={2.4} aria-hidden />
            </button>
          </form>
        </>
      )}
    </aside>
  );
}
