/**
 * The story's scenes, staged over the world.
 *
 * Letterbox bars come in, the world keeps running behind them, and the
 * scene plays in the bands the bars make: a title card in chunky outlined
 * caps, then the lines, each with the speaker's face, in the lower band so
 * the room stays visible above them. One tap moves on; Skip takes the whole
 * scene. A decision is the one stage that waits for an answer, and even it
 * can be put off.
 *
 * It holds no state of its own beyond what the runner queues. Every coin it
 * mentions has already moved: the mission-done card reads what the Jar
 * really took in, and says "waiting" when it has not.
 */

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, ChevronsRight } from '../../ui/icons/index.ts';
import {
  CHAPTERS,
  formatCoinsFull,
  speakerName,
  storyLine,
  type DecisionDef,
} from '@roomate/content';
import { missionById } from '@roomate/sim';
import { cx, feedback } from '../../ui/index.ts';
import { useProfile } from '../../state/profile.ts';
import { priceLabel, useStoryRunner, type Stage } from './runner.ts';
import { StoryFace } from './StoryFace.tsx';
import styles from './missions.module.css';
import { CoinMark } from '../../ui/CoinMark.tsx';

function decisionOf(id: string): DecisionDef | null {
  for (const chapter of CHAPTERS) {
    for (const mission of chapter.missions) {
      const found = mission.decisions?.find((one) => one.id === id);
      if (found !== undefined) return found;
    }
  }
  return null;
}

function Card({ stage }: { readonly stage: Extract<Stage, { kind: 'card' }> }): React.JSX.Element {
  const mission = missionById(CHAPTERS, stage.missionId);
  return (
    <div className={styles.titleCard} data-testid="story-title">
      <p className={styles.titleKicker}>
        {storyLine('chapter', { number: mission?.chapter ?? 1 })}
      </p>
      <h2 className={styles.titleName}>{mission?.title}</h2>
      <p className={styles.titleLine}>{mission?.context}</p>
    </div>
  );
}

function Line({ stage }: { readonly stage: Extract<Stage, { kind: 'line' }> }): React.JSX.Element {
  const player = useProfile((s) => s.characterId);
  const name = speakerName(stage.line.speaker) ?? storyLine('you');
  return (
    <div className={styles.lineBox} data-testid="story-line" data-speaker={stage.line.speaker}>
      <span className={styles.face}>
        <StoryFace speaker={stage.line.speaker} player={player} size={42} />
      </span>
      <span className={styles.lineWords}>
        <span className={styles.speaker}>{name}</span>
        <span className={styles.said}>{stage.line.line}</span>
      </span>
      <ChevronRight className={styles.onward} size={22} aria-hidden="true" />
    </div>
  );
}

function Decision({
  stage,
}: {
  readonly stage: Extract<Stage, { kind: 'decision' }>;
}): React.JSX.Element | null {
  const player = useProfile((s) => s.characterId);
  const balance = useProfile((s) => s.coinsMinor);
  const choose = useStoryRunner((s) => s.choose);
  const skip = useStoryRunner((s) => s.skip);
  const refusal = useStoryRunner((s) => s.refusal);
  const decision = decisionOf(stage.decisionId);
  if (decision === null) return null;
  const name = speakerName(decision.prompt.speaker) ?? storyLine('you');
  return (
    <>
      <div className={styles.lineBox} data-testid="story-decision" data-decision={decision.id}>
        <span className={styles.face}>
          <StoryFace speaker={decision.prompt.speaker} player={player} size={42} />
        </span>
        <span className={styles.lineWords}>
          <span className={styles.speaker}>{name}</span>
          <span className={styles.said}>{decision.prompt.line}</span>
          {refusal === null ? null : (
            <span className={styles.refusal} role="alert">
              {refusal}
            </span>
          )}
        </span>
      </div>
      <div className={styles.options} role="group" aria-label={decision.prompt.line}>
        {decision.options.map((option) => {
          const price = priceLabel(decision.id, option.id);
          const short = (option.costMinor ?? 0) > balance;
          return (
            <button
              key={option.id}
              type="button"
              className={cx(styles.option, price !== '' && styles.optionPriced)}
              disabled={short}
              onClick={(event) => {
                event.stopPropagation();
                feedback('confirm');
                choose(decision.id, option.id);
              }}
              data-testid={`story-option-${option.id}`}
            >
              <span>{option.label}</span>
              {price === '' ? null : (
                <span className={styles.price}>
                  <CoinMark size={14} />
                  {price}
                </span>
              )}
              {short ? <span className={styles.optionWhy}>{storyLine('cannotAfford')}</span> : null}
            </button>
          );
        })}
        <button
          type="button"
          className={cx(styles.option, styles.optionLater)}
          onClick={(event) => {
            event.stopPropagation();
            feedback('cancel');
            skip();
          }}
          data-testid="story-later"
        >
          {storyLine('close')}
        </button>
      </div>
    </>
  );
}

function Done({ stage }: { readonly stage: Extract<Stage, { kind: 'done' }> }): React.JSX.Element {
  const mission = missionById(CHAPTERS, stage.missionId);
  const chapter = CHAPTERS.find((one) => one.number === stage.chapter);
  return (
    <div className={styles.titleCard} data-testid="story-done">
      <p className={styles.titleKicker}>
        {stage.chapter === null
          ? storyLine('missionDone')
          : storyLine('chapterDone', { number: stage.chapter })}
      </p>
      <h2 className={styles.titleName}>{chapter?.title ?? mission?.title}</h2>
      {stage.paidMinor === null ? (
        <p className={styles.titleLine}>{storyLine('rewardWaiting')}</p>
      ) : (
        <p className={styles.reward} data-testid="story-reward">
          <CoinMark size={18} />
          {storyLine('rewardPaid', { coins: formatCoinsFull(stage.paidMinor) })}
        </p>
      )}
    </div>
  );
}

export function StoryStage(): React.JSX.Element | null {
  const stage = useStoryRunner((s) => s.queue[0] ?? null);
  const advance = useStoryRunner((s) => s.advance);
  const skip = useStoryRunner((s) => s.skip);
  const payOwed = useStoryRunner((s) => s.payOwed);

  /* A reward a closed tab left owed is paid the next time the game is up. */
  useEffect(() => {
    payOwed();
  }, [payOwed]);

  /* While a beat plays, the HUD and the stick stand down under the letterbox. */
  const playing = stage !== null;
  useEffect(() => {
    if (!playing) return;
    document.documentElement.dataset.story = 'on';
    return () => {
      delete document.documentElement.dataset.story;
    };
  }, [playing]);

  if (stage === null) return null;
  const deciding = stage.kind === 'decision';

  /*
   * On the body, like the sheets: a scene that starts while a counter or a
   * phone sheet is open has to play over it, not underneath it.
   */
  return createPortal(
    <div
      className={cx(styles.stage, deciding && styles.stageDeciding)}
      data-testid="story-stage"
      data-stage={stage.kind}
      role="dialog"
      aria-modal="true"
      aria-label={storyLine('kicker')}
      onClick={
        deciding
          ? undefined
          : () => {
              advance();
            }
      }
    >
      <div className={cx(styles.bar, styles.barTop)} aria-hidden="true" />
      <div className={cx(styles.bar, styles.barBottom)} aria-hidden="true" />

      {/* Keyed by the stage, so each one arrives with its own entrance. */}
      <div
        key={`${stage.kind}-${String(stage.scene)}-${stage.kind === 'line' ? stage.line.line : ''}`}
        className={styles.scene}
      >
        {stage.kind === 'card' ? <Card stage={stage} /> : null}
        {stage.kind === 'line' ? <Line stage={stage} /> : null}
        {stage.kind === 'decision' ? <Decision stage={stage} /> : null}
        {stage.kind === 'done' ? <Done stage={stage} /> : null}
      </div>

      {deciding || stage.kind === 'done' ? null : (
        <button
          type="button"
          className={styles.skip}
          onClick={(event) => {
            event.stopPropagation();
            skip();
          }}
          data-testid="story-skip-scene"
        >
          <ChevronsRight size={14} aria-hidden="true" />
          {storyLine('skip')}
        </button>
      )}
      {deciding ? null : <span className={styles.tapHint}>{storyLine('tapOn')}</span>}
    </div>,
    document.body,
  );
}
