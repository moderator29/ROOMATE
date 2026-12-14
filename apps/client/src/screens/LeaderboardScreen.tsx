import type { ReactNode } from 'react';
import { Brush, CalendarCheck, Coins, Crown, Medal, SprayCan, Trophy } from './lifekit/icons.ts';
import {
  RANK_TIERS,
  STANDING_CRITERIA,
  criterionShare,
  criterionValue,
  formatCoinsFull,
  formatNumber,
  formatPercent,
  nextTier,
  pointsToNext,
  tierProgress,
  t,
  type StandingCriterionDef,
  type StandingCriterionId,
  type StandingInput,
} from '@roomate/content';
import {
  Avatar,
  Badge,
  Button,
  Chip,
  EmptyState,
  Meter,
  Screen,
  TabBar,
  cx,
  useCountUp,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { useDayRecap } from '../state/dayRecap.ts';
import { useHouseholdTable } from '../state/standing.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import styles from './LeaderboardScreen.module.css';

const CRITERION_ICON: Record<StandingCriterionId, ReactNode> = {
  chores: <Brush size={18} strokeWidth={2.4} />,
  coins: <Coins size={18} strokeWidth={2.4} />,
  days: <CalendarCheck size={18} strokeWidth={2.4} />,
  tidiness: <SprayCan size={18} strokeWidth={2.4} />,
};

/** How a criterion's count reads: coins as coins, tidiness as a share. */
function countText(criterion: StandingCriterionDef, input: StandingInput): string {
  const value = criterionValue(criterion.id, input);
  if (criterion.id === 'coins') {
    return t('ranks.of.n', {
      value: formatCoinsFull(value),
      target: formatCoinsFull(criterion.target),
    });
  }
  if (criterion.id === 'tidiness') {
    return t('ranks.of.n', {
      value: formatPercent(value),
      target: formatPercent(criterion.target),
    });
  }
  return t('ranks.of.n', {
    value: formatNumber(value),
    target: formatNumber(criterion.target),
  });
}

/**
 * Ranks: the tier you have earned, what earned it, and the three raccoons
 * you are measured against.
 *
 * Every number on this screen comes out of the day recaps the simulation
 * wrote — chores finished, the wage they paid, days survived and how clean
 * the flat was left. The tiers and the weights live in `packages/content`,
 * so nothing here is tuned inside a component and nothing is invented: with
 * no days played the screen says so and shows the ladder instead.
 */
export function LeaderboardScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const history = useDayRecap((s) => s.history);
  const name = useProfile((s) => s.name);
  const shownName = name === '' ? t('home.player.unnamed') : name;
  const table = useHouseholdTable(shownName);
  const you = table.you;
  const rolling = useCountUp(you.score);
  const above = nextTier(you.score);
  const played = history.length > 0;

  return (
    <Screen
      wide={played}
      testId="leaderboard-screen"
      header={
        <SubHeader
          title={t('leaderboard.title')}
          onBack={() => {
            back();
          }}
          right={
            <Chip icon={<Trophy size={16} strokeWidth={2.6} aria-hidden />}>{you.tier.name}</Chip>
          }
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="leaderboard"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      {played ? (
        <>
          <LifeLayout
            summary={
              <LifeSection title={t('ranks.you.heading')}>
                <div className={styles.you} data-testid="leaderboard-you">
                  <Avatar characterId={you.id} size={64} />
                  <div className={styles.youText}>
                    <span className={styles.name}>{you.name}</span>
                    <span className={styles.tierName}>{you.tier.name}</span>
                    <span className={styles.note}>{you.tier.line}</span>
                  </div>
                  <div className={styles.score}>
                    <span className={styles.scoreValue}>{rolling}</span>
                    <span className={styles.note}>{t('ranks.score')}</span>
                  </div>
                </div>
                <div className={styles.meter}>
                  <Meter
                    label={above === null ? you.tier.name : above.name}
                    value={tierProgress(you.score)}
                    tone="gold"
                    testId="rank-progress"
                  />
                </div>
                <div className={styles.rank}>
                  <Badge tone="gold" label={t('ranks.tier')}>
                    {t('ranks.place.n', { place: you.place, total: table.rows.length })}
                  </Badge>
                  <span className={styles.note}>
                    {above === null
                      ? t('ranks.next.top')
                      : t('ranks.next.n', {
                          points: formatNumber(pointsToNext(you.score)),
                          tier: above.name,
                        })}
                  </span>
                </div>
              </LifeSection>
            }
          >
            <LifeSection title={t('ranks.criteria.heading')}>
              <p className={styles.note}>{t('ranks.criteria.note')}</p>
              <ul className={styles.criteria}>
                {STANDING_CRITERIA.map((criterion, index) => (
                  <li
                    key={criterion.id}
                    className={styles.criterion}
                    style={vars({ '--i': String(index) })}
                    data-testid={`rank-criterion-${criterion.id}`}
                  >
                    <span className={styles.criterionIcon} aria-hidden="true">
                      {CRITERION_ICON[criterion.id]}
                    </span>
                    <span className={styles.criterionLabel}>{criterion.label}</span>
                    <span className={styles.criterionCount}>{countText(criterion, you.input)}</span>
                    <span className={styles.criterionBar}>
                      <Meter
                        label={criterion.label}
                        value={criterionShare(criterion, you.input)}
                        tone={criterion.id === 'coins' ? 'gold' : 'jade'}
                        slim
                      />
                    </span>
                    <span className={styles.note}>{criterion.line}</span>
                  </li>
                ))}
              </ul>
            </LifeSection>

            <LifeSection title={t('ranks.flat.heading')}>
              <p className={styles.note}>{t('ranks.flat.note')}</p>
              <ol className={styles.table}>
                {table.rows.map((row) => (
                  <li
                    key={row.id}
                    className={cx(styles.row, row.you && styles.rowYou)}
                    data-testid={`rank-row-${row.id}`}
                  >
                    <span className={styles.place}>
                      {row.place === 1 ? (
                        <Crown size={18} strokeWidth={2.6} aria-hidden />
                      ) : (
                        formatNumber(row.place)
                      )}
                    </span>
                    <Avatar characterId={row.id} size={40} />
                    <span className={styles.rowText}>
                      <span className={styles.rowName}>{row.name}</span>
                      <span className={styles.note}>{row.tier.name}</span>
                    </span>
                    {row.you ? (
                      <Badge tone="jade" label={t('ranks.you')}>
                        {t('ranks.you')}
                      </Badge>
                    ) : null}
                    <span className={styles.rowScore}>{formatNumber(row.score)}</span>
                  </li>
                ))}
              </ol>
            </LifeSection>

            <LifeSection title={t('ranks.ladder.heading')}>
              <p className={styles.note}>{t('ranks.ladder.note')}</p>
              <ol className={styles.ladder}>
                {[...RANK_TIERS].reverse().map((tier) => (
                  <li
                    key={tier.id}
                    className={cx(styles.tier, tier.id === you.tier.id && styles.tierHere)}
                    data-testid={`rank-tier-${tier.id}`}
                  >
                    <span className={styles.tierAt}>{formatNumber(tier.atLeast)}</span>
                    <span className={styles.tierText}>
                      <span className={styles.tierTitle}>{tier.name}</span>
                      <span className={styles.note}>{tier.earns}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </LifeSection>

            <LifeSection title={t('ranks.week.heading')}>
              <ul className={styles.days}>
                {[...history].reverse().map((day) => (
                  <li
                    key={day.day}
                    className={styles.day}
                    data-testid={`leaderboard-day-${String(day.day)}`}
                  >
                    <span className={styles.dayIcon} aria-hidden="true">
                      <Medal size={18} strokeWidth={2.4} />
                    </span>
                    <span className={styles.dayLabel}>{t('events.day.n', { day: day.day })}</span>
                    <span className={styles.dayGrade}>{day.grade}</span>
                    <span className={styles.dayScore}>{day.score}</span>
                  </li>
                ))}
              </ul>
            </LifeSection>
          </LifeLayout>
        </>
      ) : (
        <>
          <LifeLayout
            summary={
              <LifeSection title={t('leaderboard.season')}>
                <EmptyState
                  icon={<Trophy size={40} strokeWidth={2} />}
                  title={t('leaderboard.empty.title')}
                  line={t('leaderboard.empty.line')}
                  action={
                    <Button
                      onClick={() => {
                        go('play');
                      }}
                      testId="leaderboard-play"
                    >
                      {t('leaderboard.empty.action')}
                    </Button>
                  }
                  testId="leaderboard-empty"
                />
              </LifeSection>
            }
          >
            <LifeSection title={t('ranks.ladder.heading')}>
              <p className={styles.note}>{t('ranks.ladder.note')}</p>
              <ol className={styles.ladder}>
                {[...RANK_TIERS].reverse().map((tier) => (
                  <li key={tier.id} className={styles.tier} data-testid={`rank-tier-${tier.id}`}>
                    <span className={styles.tierAt}>{formatNumber(tier.atLeast)}</span>
                    <span className={styles.tierText}>
                      <span className={styles.tierTitle}>{tier.name}</span>
                      <span className={styles.note}>{tier.earns}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </LifeSection>
          </LifeLayout>
        </>
      )}
    </Screen>
  );
}
