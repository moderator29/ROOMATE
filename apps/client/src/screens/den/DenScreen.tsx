/**
 * The Den: who this raccoon is, and everything they can change.
 *
 * The top half is the player — the raccoon as they actually look, their
 * handle, the level ring, the nights they have strung together, their one
 * line, and the Milepost they are closest to. The bottom half is the
 * settings tree, and it is rendered from `DEN` in `packages/content`: this
 * file does not contain a list of settings, only the five components that
 * can draw a row and the wiring in `denBindings.ts` that says what each one
 * holds.
 *
 * Reference: the third phone of `docs/refs/brand/10-roomate-app-board.png`.
 * Avatar and level across the top on night chrome, gold for the one thing
 * worth looking at, chunky ink-outlined rows under it, red kept for the end.
 */

import { useState } from 'react';
import { ScreenSheet } from '../../shell/ScreenSheet.tsx';
import { Flame, ShieldCheck } from '../../ui/icons/index.ts';
import { MILEPOSTS, PURSE, formatCoins, formatNumber, t, type DenRow } from '@roomate/content';
import { levelBar, nextStop, road, streakAlive } from '@roomate/sim';
import { Button, Meter, Panel, Sheet, cx } from '../../ui/index.ts';
import { ProgressRing } from '../../hud/ProgressRing.tsx';
import { useGameStore } from '../../game/store.ts';
import { useJar } from '../../state/jar.ts';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { playsOnServer } from '../../state/onePurse.ts';
import { startOver } from '../../state/startOver.ts';
import { useSession } from '../../auth/session.ts';
import { useHudSlot } from '../../hud/hudSlots.ts';
import { useToasts } from '../../state/toasts.ts';
import { RaccoonPreview } from '../RaccoonPreview.tsx';
import { ChoiceRow, DoRow, OpenRow, ReadRow, SwitchRow } from './DenRows.tsx';
import { BlurbSheet } from './BlurbSheet.tsx';
import { HandleSheet } from './HandleSheet.tsx';
import { counted, milepostCounters } from './counters.ts';
import {
  CHOICE_BINDINGS,
  optionIdFor,
  switchKeyFor,
  targetFor,
  wiredDen,
  type DenSheet,
} from './denBindings.ts';
import rows from './rows.module.css';
import styles from './DenScreen.module.css';

/** How large the ring round the level is drawn, in pixels. */
const RING = 72;

export function DenScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const profile = useProfile();
  const setSetting = useProfile((s) => s.setSetting);
  const setCoached = useProfile((s) => s.setCoached);
  const day = useGameStore((s) => s.clock.day);
  const pushToast = useToasts((s) => s.push);
  const [sheet, setSheet] = useState<DenSheet | null>(null);
  const nosy = useHudSlot('nosy') !== null;
  /* Starting over keeps the server's purse, so the two builds say different things. */
  const kept = playsOnServer();
  const signedIn = useSession((s) => s.status) === 'signedIn';

  const bar = levelBar(profile.xp);
  const jar = useJar();
  const counters = milepostCounters(profile, jar);
  const stops = road(counted(MILEPOSTS), counters);
  const next = nextStop(stops);
  const alive = streakAlive(profile.streak, day);
  const handle = profile.handle === '' ? null : profile.handle;
  const blurb = profile.blurb === '' ? null : profile.blurb;

  /** What a `read` row states, by the fact it asked for. */
  const reads = (row: DenRow): string => {
    switch (row.reads) {
      case 'version':
        return t('settings.about.build');
      case 'handle':
        return handle === null ? t('den.read.unset') : t('den.read.handle', { handle });
      case 'daysPlayed':
        return t('den.read.daysPlayed', { days: formatNumber(profile.stats.daysSurvived) });
      case 'level':
        return t('den.read.level', { level: formatNumber(bar.level) });
      default:
        return t('den.read.unset');
    }
  };

  const draw = (row: DenRow): React.JSX.Element | null => {
    switch (row.kind) {
      case 'switch': {
        const key = switchKeyFor(row.id);
        if (key === undefined) return null;
        const held = profile.settings[key];
        if (typeof held !== 'boolean') return null;
        return (
          <SwitchRow
            key={row.id}
            row={row}
            checked={held}
            onChange={(value) => {
              setSetting(key, value);
            }}
          />
        );
      }
      case 'choice': {
        const binding = CHOICE_BINDINGS[row.id];
        if (binding === undefined) return null;
        const stored = profile.settings[binding.key];
        const current = optionIdFor(binding, String(stored)) ?? row.options?.[0]?.id ?? '';
        return (
          <ChoiceRow
            key={row.id}
            row={row}
            value={current}
            onChange={(optionId) => {
              binding.apply(setSetting, optionId);
            }}
          />
        );
      }
      case 'open': {
        const target = targetFor(row.goes);
        if (target === undefined) return null;
        return (
          <OpenRow
            key={row.id}
            row={row}
            {...(row.id === 'username' && handle !== null ? { value: handle } : {})}
            onOpen={() => {
              if (target.kind === 'route') go(target.route);
              else setSheet(target.sheet);
            }}
          />
        );
      }
      case 'do': {
        if (row.id === 'hints') {
          return (
            <DoRow
              key={row.id}
              row={row}
              onDo={() => {
                setCoached(false);
                pushToast(t('den.hints.done'));
              }}
            />
          );
        }
        if (row.id === 'wipe') {
          return (
            <DoRow
              key={row.id}
              row={row}
              ask={{
                title: t('den.wipe.title'),
                body: t(kept ? 'den.wipe.body.kept' : 'den.wipe.body'),
              }}
              askAgain={{
                title: t(signedIn ? 'den.wipe.again.title.account' : 'den.wipe.again.title'),
                body: [
                  kept
                    ? t('den.wipe.again.body.kept')
                    : t('den.wipe.again.body', { coins: formatCoins(PURSE.start) }),
                  ...(signedIn ? [t('den.wipe.again.account')] : []),
                ].join(' '),
                go: t(kept ? 'den.wipe.again.go.kept' : 'den.wipe.again.go'),
              }}
              onDo={() => {
                void startOver().then((how) => {
                  if (how === 'offline') {
                    pushToast(t('den.wipe.offline'), 'warning');
                    return;
                  }
                  pushToast(t('den.wipe.done'), 'warning');
                  go('create');
                });
              }}
            />
          );
        }
        return null;
      }
      case 'read':
        return <ReadRow key={row.id} row={row} value={reads(row)} />;
    }
  };

  return (
    <ScreenSheet
      title={t('den.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="den-screen"
    >
      <div className={styles.columns}>
        <div className={styles.side}>
          <Panel tone="gold" testId="den-identity">
            <div className={styles.hero}>
              <div className={styles.stage}>
                <RaccoonPreview
                  characterId={profile.characterId}
                  height={150}
                  build={profile.build}
                  testId="den-raccoon"
                />
              </div>
              <div className={styles.who}>
                <span
                  className={cx(styles.handle, handle === null && styles.unnamed)}
                  data-testid="den-handle"
                >
                  {handle ?? t('den.unnamed')}
                </span>
                <span
                  className={cx(styles.nights, !alive && styles.lapsed)}
                  data-testid="den-nights"
                >
                  <Flame size={14} strokeWidth={2.8} aria-hidden="true" />
                  {profile.streak.days === 0
                    ? t('den.nights.none')
                    : profile.streak.days === 1
                      ? t('den.nights.one')
                      : t('den.nights.n', { days: formatNumber(profile.streak.days) })}
                </span>
                <span className={styles.blurb}>{blurb ?? t('den.blurb.none')}</span>
              </div>
            </div>
            <div className={styles.heroFoot}>
              <div className={styles.ring}>
                <ProgressRing
                  value={bar.fraction}
                  size={RING}
                  showValue={false}
                  label={t('den.level.ring', {
                    level: formatNumber(bar.level),
                    into: formatNumber(bar.into),
                    span: formatNumber(bar.span),
                  })}
                />
                {/*
                 * The number alone. The word under it was 11px — below the
                 * 14px floor CLAUDE.md sets — and a 72px ring has no room
                 * for both at a legible size. Nothing is lost: the ring
                 * carries "Level N" as its own label for a screen reader,
                 * and the bar beneath it is labelled in full.
                 */}
                <span className={styles.ringNumber} aria-hidden="true">
                  {formatNumber(bar.level)}
                </span>
              </div>
              <div className={styles.xp}>
                <Meter
                  label={t('den.level.toNext', {
                    into: formatNumber(bar.into),
                    span: formatNumber(bar.span),
                  })}
                  value={bar.fraction}
                  tone="gold"
                  testId="den-xp"
                />
                {alive || profile.streak.days === 0 ? null : (
                  <span className={styles.note}>{t('den.nights.lapsed')}</span>
                )}
              </div>
            </div>
          </Panel>

          <Panel title={t('den.next.heading')} testId="den-next">
            {next === undefined ? (
              <p className={styles.note}>{t('den.next.none')}</p>
            ) : (
              <div className={styles.next}>
                <span className={styles.nextLabel}>{next.milestone.label}</span>
                <Meter
                  label={next.milestone.label}
                  value={next.fraction}
                  tone="jade"
                  slim
                  testId="den-next-bar"
                />
                <span className={styles.nextCount}>
                  {t('den.next.at', {
                    have: formatNumber(Math.min(next.have, next.milestone.at)),
                    at: formatNumber(next.milestone.at),
                  })}
                </span>
              </div>
            )}
            <div className={styles.heroFoot}>
              <Button
                variant="secondary"
                block
                onClick={() => {
                  go('mileposts');
                }}
                testId="den-open-mileposts"
              >
                {t('den.mileposts.open')}
              </Button>
            </div>
          </Panel>
        </div>

        <div className={styles.sections}>
          {wiredDen({ nosy }).map((section) => (
            <section key={section.id} className={styles.section} data-testid={`den-${section.id}`}>
              <h2 className={styles.sectionTitle}>{section.title}</h2>
              {section.note === undefined ? null : (
                <p className={styles.sectionNote}>{section.note}</p>
              )}
              <ul className={rows.list}>{section.rows.map(draw)}</ul>
            </section>
          ))}
        </div>
      </div>

      <HandleSheet
        open={sheet === 'handle'}
        onClose={() => {
          setSheet(null);
        }}
      />
      <BlurbSheet
        open={sheet === 'blurb'}
        onClose={() => {
          setSheet(null);
        }}
      />

      <Sheet
        open={sheet === 'safety'}
        title={t('den.safety.title')}
        onClose={() => {
          setSheet(null);
        }}
        testId="den-safety-sheet"
      >
        <div className={styles.sheet}>
          <ul className={styles.lines}>
            {[
              t('den.safety.one'),
              t('den.safety.two'),
              t('den.safety.three'),
              t('den.safety.four'),
            ].map((line) => (
              <li key={line} className={styles.line}>
                <ShieldCheck
                  className={styles.lineMark}
                  size={18}
                  strokeWidth={2.6}
                  aria-hidden="true"
                />
                {line}
              </li>
            ))}
          </ul>
          <p className={styles.note}>{t('den.safety.note')}</p>
        </div>
      </Sheet>

      <Sheet
        open={sheet === 'credits'}
        title={t('den.credits.title')}
        onClose={() => {
          setSheet(null);
        }}
        testId="den-credits-sheet"
      >
        <div className={styles.sheet}>
          <p className={styles.note}>{t('settings.about.body')}</p>
          <ul className={styles.lines}>
            {[
              t('settings.about.credits.art'),
              t('settings.about.credits.sound'),
              t('settings.about.credits.fonts'),
            ].map((line) => (
              <li key={line} className={styles.line}>
                {line}
              </li>
            ))}
          </ul>
          <p className={styles.note}>{t('settings.about.assets')}</p>
        </div>
      </Sheet>
    </ScreenSheet>
  );
}
