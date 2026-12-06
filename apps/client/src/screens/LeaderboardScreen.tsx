import { Medal, Trophy } from 'lucide-react';
import { formatNumber, t } from '@roomate/content';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Meter,
  Panel,
  Screen,
  TabBar,
  useCountUp,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { useDayRecap } from '../state/dayRecap.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './LeaderboardScreen.module.css';

/**
 * Season 1's table, with one honest entry in it: yours.
 *
 * There is no server scoreboard yet, so this shows the player's own season
 * score — the mean of every day they have finished, as the recap scored it —
 * and says plainly that other flats join later. It never invents a rival.
 */
export function LeaderboardScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const history = useDayRecap((s) => s.history);
  const name = useProfile((s) => s.name);
  const characterId = useProfile((s) => s.characterId);
  const stats = useProfile((s) => s.stats);

  const score =
    history.length === 0
      ? 0
      : Math.round(history.reduce((sum, day) => sum + day.score, 0) / history.length);
  const rolling = useCountUp(score);
  const shownName = name === '' ? t('home.player.unnamed') : name;

  return (
    /*
     * With a season behind you this is two panels — where you stand, and the
     * days — which belong beside each other once there is room. Empty it is
     * one card, and a card alone in a half-width column reads as a mistake.
     */
    <Screen
      fill
      split={history.length > 0}
      testId="leaderboard-screen"
      header={
        <SubHeader
          title={t('leaderboard.title')}
          onBack={() => {
            back('home');
          }}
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
      {history.length === 0 ? (
        /*
         * A short card, not a filled panel. Empty, this screen used to be a
         * trophy adrift in a violet rectangle two thirds of a phone tall,
         * which reads as a page that failed to load rather than a season
         * nobody has played yet. It also now offers the way out of being
         * empty.
         */
        <Panel title={t('leaderboard.season')}>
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
        </Panel>
      ) : (
        <>
          <Panel title={t('leaderboard.you.heading')}>
            <div className={styles.you} data-testid="leaderboard-you">
              <Avatar characterId={characterId} size={64} />
              <div className={styles.youText}>
                <span className={styles.name}>{shownName}</span>
                <span className={styles.note}>
                  {t('stats.daysSurvived.n', { days: formatNumber(stats.daysSurvived) })}
                </span>
              </div>
              <div className={styles.score}>
                <span className={styles.scoreValue}>{rolling}</span>
                <span className={styles.note}>{t('leaderboard.score')}</span>
              </div>
            </div>
            <div className={styles.meter}>
              <Meter label={t('leaderboard.average')} value={score / 100} tone="gold" showValue />
            </div>
            <div className={styles.rank}>
              <Badge tone="quiet" label={t('leaderboard.rank')}>
                {t('leaderboard.unranked')}
              </Badge>
              <span className={styles.note}>{t('leaderboard.you.note')}</span>
            </div>
          </Panel>

          <Panel title={t('leaderboard.season')} fill>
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
          </Panel>
        </>
      )}
    </Screen>
  );
}
