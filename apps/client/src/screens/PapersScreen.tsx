/**
 * Papers: the documents a life needs, what each one unlocks, and what is
 * about to lapse.
 *
 * Every office here is invented, because ROOMATE launches globally and the
 * engine may not carry one country's agencies (CLAUDE.md section 5). The
 * data is `DOCUMENTS` in content; which ones are in date, which are nearly
 * out and which have run out are `documentValid`, `expiringSoon` and
 * `lapsed` in the simulation. The screen decides nothing about paperwork.
 */

import { useMemo, useState } from 'react';
import {
  DOCUMENTS,
  PAPER_WARNING_DAYS,
  documentById,
  formatList,
  formatNumber,
  t,
  type CopyId,
} from '@roomate/content';
import { daysLeft, documentValid, expiringSoon, lapsed } from '@roomate/sim';
import type { DocumentDef, HeldDocument, Permission } from '@roomate/content';
import { Badge, Button, EmptyState, cx } from '../ui/index.ts';
import { useToasts } from '../state/toasts.ts';
import { Figure } from './lifekit/Figure.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import { FileText, FileWarning, Lock } from './lifekit/icons.ts';
import { useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter } from '../state/router.ts';
import { TicketsPanel } from '../world/nightlife/tickets/TicketsPanel.tsx';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { Coins } from './parts/Coins.tsx';
import { useSavedDay } from './lifekit/useSavedDay.ts';
import styles from './PapersScreen.module.css';

/** What each permission lets the player do, in the game's own words. */
const PERMISSION_COPY: Readonly<Record<Permission, CopyId>> = {
  'rent-a-flat': 'papers.permission.rent-a-flat',
  'take-a-job': 'papers.permission.take-a-job',
  'open-savings': 'papers.permission.open-savings',
  drive: 'papers.permission.drive',
  'board-a-flight': 'papers.permission.board-a-flight',
  'ride-transit': 'papers.permission.ride-transit',
  'see-a-doctor': 'papers.permission.see-a-doctor',
  study: 'papers.permission.study',
  trade: 'papers.permission.trade',
  'keep-a-pet': 'papers.permission.keep-a-pet',
};

function unlockLine(def: DocumentDef): string {
  return t('papers.unlocks', {
    what: formatList(def.unlocks.map((permission) => t(PERMISSION_COPY[permission]))),
  });
}

/**
 * Apply at the office: the fee leaves the purse and the paper is issued in
 * one step (`useJar.applyFor`, over `applyForPaper` in the sim). A refusal
 * is the office's own sentence, under the button.
 */
function ApplyButton({
  def,
  label,
}: {
  readonly def: DocumentDef;
  readonly label: string;
}): React.JSX.Element {
  const applyFor = useJar((s) => s.applyFor);
  const at = useJarClock();
  const push = useToasts((s) => s.push);
  const [refusal, setRefusal] = useState<string | null>(null);
  return (
    <span className={styles.apply}>
      <Button
        size="s"
        variant="secondary"
        onClick={() => {
          const done = applyFor(def.id, at);
          if (done.ok) {
            setRefusal(null);
            push(t('papers.issued', { name: def.name }), 'success');
          } else {
            setRefusal(done.reason);
          }
        }}
        testId={`paper-apply-${def.id}`}
      >
        {label}
      </Button>
      {refusal === null ? null : (
        <span className={styles.trouble} role="alert" data-testid={`paper-refusal-${def.id}`}>
          {refusal}
        </span>
      )}
    </span>
  );
}

/** One paper the player holds: its office, what it opens, and how long it has. */
function HeldRow({
  held,
  today,
}: {
  readonly held: HeldDocument;
  readonly today: number;
}): React.JSX.Element | null {
  const def = documentById(held.id);
  if (def === undefined) return null;
  const valid = documentValid(held, today);
  const left = daysLeft(held, today);
  const forever = !Number.isFinite(left);
  const soon = valid && !forever && left <= PAPER_WARNING_DAYS;

  return (
    <li
      className={cx(styles.row, !valid && styles.gone, soon && styles.soon)}
      data-testid={`paper-${def.id}`}
    >
      <span className={styles.mark} aria-hidden="true">
        {valid ? <FileText size={18} /> : <FileWarning size={18} />}
      </span>
      <span className={styles.name}>{def.name}</span>
      <span className={styles.state}>
        {!valid ? (
          <Badge tone="coral" label={t('papers.lapsed')}>
            {t('papers.lapsed')}
          </Badge>
        ) : forever ? (
          <span className={styles.quiet}>{t('papers.forever')}</span>
        ) : (
          <Badge
            tone={soon ? 'gold' : 'jade'}
            label={t('papers.days', { days: formatNumber(left) })}
          >
            {t('papers.days', { days: formatNumber(left) })}
          </Badge>
        )}
      </span>
      <span className={styles.body}>
        <span className={styles.line}>{def.line}</span>
        <span className={styles.quiet}>{t('papers.office', { office: def.office })}</span>
        <span className={styles.quiet}>{unlockLine(def)}</span>
        {!valid || soon ? <ApplyButton def={def} label={t('papers.renew')} /> : null}
      </span>
    </li>
  );
}

/** One the player does not hold: what it costs and what it would open. */
function MissingRow({ def }: { readonly def: DocumentDef }): React.JSX.Element {
  const needs = def.needs === undefined ? undefined : documentById(def.needs);
  return (
    <li className={cx(styles.row, styles.missing)} data-testid={`paper-missing-${def.id}`}>
      <span className={styles.mark} aria-hidden="true">
        <Lock size={18} />
      </span>
      <span className={styles.name}>{def.name}</span>
      <span className={styles.state}>
        {def.feeMinor === 0 ? (
          <span className={styles.quiet}>{t('papers.free')}</span>
        ) : (
          <span className={styles.fee}>
            <Coins amountMinor={def.feeMinor} size="small" />
          </span>
        )}
      </span>
      <span className={styles.body}>
        <span className={styles.line}>{def.line}</span>
        <span className={styles.quiet}>{t('papers.office', { office: def.office })}</span>
        <span className={styles.quiet}>{unlockLine(def)}</span>
        {needs === undefined ? null : (
          <span className={styles.quiet}>{t('papers.needs', { name: needs.name })}</span>
        )}
        <ApplyButton def={def} label={t('papers.apply')} />
      </span>
    </li>
  );
}

export function PapersScreen(): React.JSX.Element {
  useSavedDay();
  useJarInStep();
  const back = useRouter((s) => s.back);
  const at = useJarClock();
  const papers = useJar((s) => s.papers);

  const today = at.day;
  const gone = useMemo(() => lapsed(papers, today), [papers, today]);
  const soon = useMemo(() => expiringSoon(papers, today), [papers, today]);
  const held = useMemo(
    () => papers.filter((paper) => documentById(paper.id) !== undefined),
    [papers],
  );
  const missing = useMemo(
    () => DOCUMENTS.filter((def) => !papers.some((paper) => paper.id === def.id)),
    [papers],
  );

  return (
    <ScreenSheet
      title={t('papers.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="papers-screen"
    >
      <LifeLayout
        summary={
          <Figure
            label={t('papers.summary.label')}
            value={<span className={styles.count}>{formatNumber(held.length)}</span>}
            notes={[
              gone.length > 0 ? (
                <span className={styles.trouble}>
                  {t('papers.summary.lapsed', { count: formatNumber(gone.length) })}
                </span>
              ) : soon.length > 0 ? (
                t('papers.summary.soon', { count: formatNumber(soon.length) })
              ) : (
                t('papers.summary.ok')
              ),
              ...(missing.length > 0
                ? [t('papers.summary.missing', { count: formatNumber(missing.length) })]
                : []),
            ]}
            testId="papers-summary"
          />
        }
      >
        <LifeSection
          title={t('papers.held.heading')}
          count={gone.length > 0 ? gone.length : soon.length}
          urgent={gone.length > 0}
          testId="papers-held"
        >
          {held.length === 0 ? (
            <EmptyState
              icon={<FileText size={40} strokeWidth={2} />}
              title={t('papers.none.title')}
              line={t('papers.none.line')}
            />
          ) : (
            <ul className={styles.rows}>
              {held.map((paper) => (
                <HeldRow key={paper.id} held={paper} today={today} />
              ))}
            </ul>
          )}
        </LifeSection>

        <TicketsPanel />

        {missing.length === 0 ? null : (
          <LifeSection title={t('papers.missing.heading')} testId="papers-missing">
            <ul className={styles.rows}>
              {missing.map((def) => (
                <MissingRow key={def.id} def={def} />
              ))}
            </ul>
          </LifeSection>
        )}
      </LifeLayout>
    </ScreenSheet>
  );
}
