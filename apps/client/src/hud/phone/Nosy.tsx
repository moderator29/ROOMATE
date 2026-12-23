/**
 * Nosy, as an app on the phone (`docs/design/COPILOT.md` §2: "It is also an
 * app on the in-game phone").
 *
 * Every answer comes from the knowledge layer in `packages/sim/src/copilot`,
 * worked out on this device from the game's own records, and every card is
 * drawn from a record that answer cites: a card has no free text of its own.
 * Nosy never acts. A looking action opens a screen; the one consequential
 * action ("Go here") asks first, then hands over to the map, where the
 * trip is planned and confirmed by the map's own flow.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Ear, MapPin, SendHorizontal, Trash2 } from '../../ui/icons/index.ts';
import {
  COPILOT_CONTROLS,
  COPILOT_TUNING,
  ODD_JOBS,
  SHIFTS,
  copilotActionById,
  formatCoins,
  t,
} from '@roomate/content';
import {
  answerQuestion,
  seedPlaceSource,
  suggestFor,
  type CopilotAnswer,
  type CopilotCard,
  type CopilotContext,
  type CopilotProposal,
} from '@roomate/sim';
import { tap } from '../../ui/index.ts';
import { useGameStore } from '../../game/store.ts';
import { useMinute } from '../../game/steady.ts';
import { useNosy, type NosyTurn } from '../../state/nosy.ts';
import styles from './nosy.module.css';
import msg from './messages.module.css';

const ICON = { size: 18, strokeWidth: 2 } as const;

export interface NosyProps {
  /** Hand over to a game screen: the map or the job board. */
  readonly onRoute: (route: 'map' | 'work') => void;
  /** Open one of the phone's own apps. */
  readonly onWallet: () => void;
}

/** Touch players are told the gesture; keyboard players the key. */
function usesTouch(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
}

/** What Nosy may read: the clock and the household's money. Nothing else is sent anywhere. */
function useContext(): CopilotContext {
  const clock = useMinute();
  const balance = useGameStore((s) => s.household.balance);
  const paidThrough = useGameStore((s) => s.household.rentPaidThroughDay);
  return useMemo(
    () => ({ clock, money: { balanceMinor: balance, rentPaidThroughDay: paidThrough } }),
    [clock, balance, paidThrough],
  );
}

function PlaceCard({ id, here }: { id: string; here: boolean }): React.JSX.Element | null {
  const place = seedPlaceSource.byId(id);
  if (place === undefined) return null;
  return (
    <div className={styles.card} data-testid="nosy-card" data-kind="place">
      <span className={styles.cardIcon}>
        <MapPin {...ICON} aria-hidden />
      </span>
      <span className={styles.cardText}>
        <span className={styles.cardTitle}>{place.name}</span>
        <span className={styles.cardLine}>{place.line}</span>
      </span>
      <span className={styles.cardTag} data-status={place.status}>
        {here ? t('phone.nosy.place.here') : t(`phone.nosy.place.${place.status}`)}
      </span>
    </div>
  );
}

function JobCard({
  card,
}: {
  card: Extract<CopilotCard, { kind: 'job' }>;
}): React.JSX.Element | null {
  const shift = card.job === 'shift' ? SHIFTS.find((item) => item.id === card.jobId) : undefined;
  const odd = card.job === 'odd-job' ? ODD_JOBS.find((item) => item.id === card.jobId) : undefined;
  const name = shift?.name ?? odd?.name;
  if (name === undefined) return null;
  const where = shift?.placeName ?? seedPlaceSource.byId(card.placeId)?.name ?? '';
  return (
    <div className={styles.card} data-testid="nosy-card" data-kind="job">
      <span className={styles.cardText}>
        <span className={styles.cardTitle}>{name}</span>
        <span className={styles.cardLine}>{where}</span>
      </span>
      <span className={styles.cardTag} data-status={card.availability}>
        {card.eligible === false
          ? t('phone.nosy.job.no')
          : t(`phone.nosy.job.${card.availability}`)}
      </span>
    </div>
  );
}

function MoneyCard({ card }: { card: Extract<CopilotCard, { kind: 'money' }> }): React.JSX.Element {
  return (
    <div className={styles.money} data-testid="nosy-card" data-kind="money">
      {card.balanceMinor === undefined ? null : (
        <span className={styles.figure}>
          <span className={styles.cardLine}>{t('phone.nosy.money.balance')}</span>
          <span className={styles.amount}>{formatCoins(card.balanceMinor)}</span>
        </span>
      )}
      <span className={styles.figure}>
        <span className={styles.cardLine}>
          {card.rentDay === undefined
            ? t('phone.nosy.money.rent')
            : t('phone.nosy.money.due', { day: card.rentDay })}
        </span>
        <span className={styles.amount}>{formatCoins(card.rentMinor)}</span>
      </span>
      {card.shortMinor === undefined || card.shortMinor <= 0 ? null : (
        <span className={styles.figure}>
          <span className={styles.cardLine}>{t('phone.nosy.money.short')}</span>
          <span className={styles.amount} data-short="true">
            {formatCoins(card.shortMinor)}
          </span>
        </span>
      )}
    </div>
  );
}

function ControlCard({ id }: { id: string }): React.JSX.Element | null {
  const control = COPILOT_CONTROLS.find((item) => item.id === id);
  if (control === undefined) return null;
  return (
    <div className={styles.card} data-testid="nosy-card" data-kind="control">
      <span className={styles.cardText}>
        <span className={styles.cardTitle}>{control.name}</span>
        <span className={styles.cardLine}>{usesTouch() ? control.touch : control.keys}</span>
      </span>
    </div>
  );
}

function Card({ card }: { card: CopilotCard }): React.JSX.Element | null {
  switch (card.kind) {
    case 'place':
      return <PlaceCard id={card.placeId} here={card.here} />;
    case 'job':
      return <JobCard card={card} />;
    case 'money':
      return <MoneyCard card={card} />;
    case 'control':
      return <ControlCard id={card.controlId} />;
  }
}

/** One proposal per action: an answer listing four places offers the map once. */
function uniqueActions(proposals: readonly CopilotProposal[]): readonly CopilotProposal[] {
  const seen = new Set<string>();
  return proposals.filter((proposal) => {
    if (seen.has(proposal.action)) return false;
    seen.add(proposal.action);
    return true;
  });
}

interface AnswerProps {
  readonly answer: CopilotAnswer;
  readonly onAction: (proposal: CopilotProposal) => void;
}

function Answer({ answer, onAction }: AnswerProps): React.JSX.Element {
  return (
    <div className={styles.answer} data-testid="nosy-answer" data-kind={answer.kind}>
      {answer.lines.map((line) => (
        <p key={line} className={styles.line}>
          {line}
        </p>
      ))}
      {answer.cards.length === 0 ? null : (
        <div className={styles.cards}>
          {answer.cards.map((card, index) => (
            <Card key={`${card.kind}-${String(index)}`} card={card} />
          ))}
        </div>
      )}
      {answer.proposals.length === 0 ? null : (
        <div className={styles.actions}>
          {uniqueActions(answer.proposals).map((proposal) => (
            <button
              key={proposal.action}
              type="button"
              className={msg.action}
              data-testid={`nosy-action-${proposal.action}`}
              onClick={() => {
                onAction(proposal);
              }}
            >
              {copilotActionById(proposal.action).label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Nosy({ onRoute, onWallet }: NosyProps): React.JSX.Element {
  const context = useContext();
  const turns = useNosy((s) => s.turns);
  const add = useNosy((s) => s.add);
  const clear = useNosy((s) => s.clear);
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const chips = useMemo(() => suggestFor(context, seedPlaceSource), [context]);

  useEffect(() => {
    const box = scroller.current;
    if (box !== null) box.scrollTop = box.scrollHeight;
  }, [turns.length, confirming]);

  const ask = (question: string): void => {
    const text = question.trim().slice(0, COPILOT_TUNING.maxQuestionChars);
    if (text.length === 0) return;
    tap();
    setConfirming(false);
    add(text, answerQuestion(text, context, seedPlaceSource));
    setDraft('');
  };

  const act = (proposal: CopilotProposal): void => {
    tap();
    if (proposal.consequential) {
      setConfirming(true);
      return;
    }
    if (proposal.action === 'open-wallet') onWallet();
    else if (proposal.action === 'open-job-board') onRoute('work');
    else onRoute('map');
  };

  const turn = (item: NosyTurn): React.JSX.Element =>
    item.from === 'you' ? (
      <p key={item.id} className={styles.asked} data-testid="nosy-asked">
        {item.text}
      </p>
    ) : (
      <Answer key={item.id} answer={item.answer} onAction={act} />
    );

  return (
    <div className={msg.fill} data-testid="nosy">
      <div className={styles.chips}>
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            className={styles.chip}
            data-testid="nosy-chip"
            onClick={() => {
              ask(chip.question);
            }}
          >
            {chip.question}
          </button>
        ))}
      </div>

      <div ref={scroller} className={msg.scroll}>
        {turns.length === 0 ? (
          <div className={styles.hello}>
            <span className={styles.mark}>
              <Ear {...ICON} aria-hidden />
            </span>
            <p className={styles.line}>{t('phone.nosy.hello')}</p>
            <p className={styles.small}>{t('phone.nosy.private')}</p>
          </div>
        ) : (
          <div className={styles.turns}>{turns.map(turn)}</div>
        )}
        {confirming ? (
          <div className={styles.confirm} data-testid="nosy-confirm" role="group">
            <p className={styles.line}>{t('phone.nosy.go.title')}</p>
            <p className={styles.small}>{t('phone.nosy.go.line')}</p>
            <div className={styles.actions}>
              <button
                type="button"
                className={msg.action}
                autoFocus
                onClick={() => {
                  tap();
                  setConfirming(false);
                }}
              >
                {t('phone.nosy.go.not')}
              </button>
              <button
                type="button"
                className={`${msg.action} ${msg.actionPrimary}`}
                data-testid="nosy-confirm-map"
                onClick={() => {
                  onRoute('map');
                }}
              >
                {t('phone.nosy.go.open')}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <form
        className={msg.compose}
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
        }}
      >
        {turns.length === 0 ? null : (
          <button
            type="button"
            className={msg.iconKey}
            aria-label={t('phone.nosy.clear')}
            onClick={() => {
              tap();
              setConfirming(false);
              clear();
            }}
          >
            <Trash2 {...ICON} aria-hidden />
          </button>
        )}
        <input
          className={msg.field}
          value={draft}
          maxLength={COPILOT_TUNING.maxQuestionChars}
          placeholder={t('phone.nosy.field')}
          aria-label={t('phone.nosy.field')}
          data-testid="nosy-field"
          enterKeyHint="send"
          onChange={(event) => {
            setDraft(event.target.value);
          }}
        />
        <button
          type="submit"
          className={msg.send}
          disabled={draft.trim().length === 0}
          aria-label={t('phone.nosy.send')}
          data-testid="nosy-send"
        >
          <SendHorizontal {...ICON} aria-hidden />
        </button>
      </form>
    </div>
  );
}
