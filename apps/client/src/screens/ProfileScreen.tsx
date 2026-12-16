import { useEffect, useState } from 'react';
import { CloudSavePanel } from './parts/CloudSavePanel.tsx';
import { Check, Lock } from '../ui/icons/index.ts';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { DAY_CHORE_TARGET, formatNumber, getCharacter, getPersonality, t } from '@roomate/content';
import { Avatar, Badge, Button, Meter, Panel, cx, vars } from '../ui/index.ts';
import { useDayRecap, type DaySummary } from '../state/dayRecap.ts';
import { levelBar } from '@roomate/sim';
import { useProfile, type Owned, type PlayerStats } from '../state/profile.ts';
import { useBadges } from '../state/badges.ts';
import { useRouter } from '../state/router.ts';
import { useDailyStreak } from '../state/dailyStreak.ts';
import { AccountPanel, useSession } from '../auth/index.ts';
import { useWalletInStep } from '../lib/wallet.ts';
import { BalancePanel, HoldingsPanel, LedgerPanel, PostPanel } from './account/WalletPanels.tsx';
import { SkillsPanel } from './account/SkillsPanel.tsx';
import { NicknamesPanel } from '../comedy/NicknamesPanel.tsx';
import styles from './ProfileScreen.module.css';

interface Achievement {
  readonly id: string;
  readonly name: string;
  readonly how: string;
  /** Read off the counters the flat reports. Never a guess. */
  readonly won: (stats: PlayerStats, history: readonly DaySummary[], owned: Owned) => boolean;
}

/** The first run of achievements, each tied to a number the sim produces. */
const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 'first-night',
    name: t('profile.achievement.firstNight.name'),
    how: t('profile.achievement.firstNight.how'),
    won: (stats) => stats.daysSurvived >= 1,
  },
  {
    id: 'rent-day',
    name: t('profile.achievement.rentDay.name'),
    how: t('profile.achievement.rentDay.how'),
    won: (stats) => stats.rentPaid >= 1,
  },
  {
    id: 'clean-sweep',
    name: t('profile.achievement.cleanSweep.name'),
    how: t('profile.achievement.cleanSweep.how'),
    won: (_stats, history) => history.some((day) => day.choresDone >= DAY_CHORE_TARGET),
  },
  {
    id: 'home-maker',
    name: t('profile.achievement.homeMaker.name'),
    how: t('profile.achievement.homeMaker.how'),
    won: (_stats, _history, owned) =>
      Object.values(owned).reduce((sum, held) => sum + held, 0) >= 5,
  },
  {
    /*
     * This slot used to be "Snack thief: take ten snacks that were not
     * yours", which nothing in the game counts, so it could never be won.
     * A grade is something the recap hands out every single day.
     */
    id: 'top-grade',
    name: t('profile.achievement.topGrade.name'),
    how: t('profile.achievement.topGrade.how'),
    won: (_stats, history) => history.some((day) => day.grade === 'A' || day.grade === 'S'),
  },
];

export function ProfileScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  /*
   * The server's money, read while this screen is open and forgotten the
   * moment a player signs out. The local purse below is a different number
   * and says so: it belongs to the flat this browser has been playing.
   */
  useWalletInStep();
  const signedIn = useSession((s) => s.status) === 'signedIn';
  const streak = useDailyStreak((s) => s.streak);
  const profile = useProfile();
  const history = useDayRecap((s) => s.history);
  const kept = useBadges((s) => s.won);
  /* What qualifies today; a badge already kept stays won whatever the last week says. */
  const qualifying = ACHIEVEMENTS.filter((achievement) =>
    achievement.won(profile.stats, history, profile.owned),
  ).map((achievement) => achievement.id);
  const isWon = (id: string): boolean => kept.includes(id) || qualifying.includes(id);
  const won = ACHIEVEMENTS.filter((achievement) => isWon(achievement.id)).length;
  /* The badges won since the last look get their gold moment once. Silent. */
  const [fresh, setFresh] = useState<readonly string[]>([]);
  const qualifyingKey = qualifying.join(',');
  useEffect(() => {
    const ids = qualifyingKey === '' ? [] : qualifyingKey.split(',');
    const added = useBadges.getState().earn(ids);
    if (added.length > 0) setFresh(added);
  }, [qualifyingKey]);
  const bar = levelBar(profile.xp);
  const character = getCharacter(profile.characterId);
  const personality = getPersonality(profile.personality);
  const name = profile.name === '' ? t('home.player.unnamed') : profile.name;

  return (
    <ScreenSheet
      title={t('profile.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="profile-screen"
    >
      <Panel>
        <div className={styles.hero}>
          <Avatar characterId={profile.characterId} size={88} />
          <div className={styles.heroText}>
            <span className={styles.name}>{name}</span>
            <span className={styles.sub}>
              {character.name} · {personality.name}
            </span>
            <span className={styles.sub}>{t('den.level', { level: bar.level })}</span>
            {streak.lastDay < 0 ? null : (
              <span className={styles.sub} data-testid="profile-streak">
                {t('streak.label', { count: streak.current })} ·{' '}
                {t('streak.best', { count: streak.best })}
              </span>
            )}
            <span className={styles.blurb}>{personality.blurb}</span>
          </div>
        </div>
        <div className={styles.xp}>
          <Meter label="Experience" value={bar.fraction} showValue tone="gold" />
        </div>
      </Panel>

      <div className={styles.columns}>
        <AccountPanel />
        {signedIn ? <CloudSavePanel /> : null}
        {signedIn ? <BalancePanel /> : null}
        {signedIn ? <LedgerPanel /> : null}
        {signedIn ? <PostPanel /> : null}
        {signedIn ? <HoldingsPanel /> : null}
        <SkillsPanel />
        <NicknamesPanel />

        <Panel
          title={t('profile.achievements.heading')}
          action={
            <Badge tone={won === 0 ? 'quiet' : 'jade'} label={t('profile.achievements.heading')}>
              {t('profile.achievements.count', {
                won: formatNumber(won),
                total: formatNumber(ACHIEVEMENTS.length),
              })}
            </Badge>
          }
        >
          <ul className={styles.list}>
            {ACHIEVEMENTS.map((achievement, index) => {
              const unlocked = isWon(achievement.id);
              const justWon = fresh.includes(achievement.id);
              return (
                <li
                  key={achievement.id}
                  className={cx(
                    styles.achievement,
                    unlocked && styles.unlocked,
                    justWon && styles.justWon,
                  )}
                  style={vars({ '--i': String(index) })}
                  data-testid={`achievement-${achievement.id}`}
                  data-won={unlocked ? 'yes' : 'no'}
                >
                  <span
                    className={cx(
                      styles.badge,
                      unlocked && styles.badgeWon,
                      justWon && styles.badgeNew,
                    )}
                    aria-label={
                      unlocked ? t('profile.achievement.won') : t('profile.achievement.locked')
                    }
                  >
                    {unlocked ? (
                      <Check size={18} strokeWidth={3} />
                    ) : (
                      <Lock size={18} strokeWidth={2.6} />
                    )}
                  </span>
                  <span className={styles.achievementName}>{achievement.name}</span>
                  <span className={styles.achievementHow}>{achievement.how}</span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title={t('profile.change.heading')}>
          <p className={styles.achievementHow}>{t('profile.change.note')}</p>
          <div className={styles.xp}>
            <Button
              variant="secondary"
              block
              onClick={() => {
                go('create');
              }}
            >
              {t('profile.change.action')}
            </Button>
            {/* A development tool. It never ships to a player's screen. */}
            {import.meta.env.DEV ? (
              <Button
                variant="secondary"
                block
                onClick={() => {
                  go('raccoon');
                }}
                testId="open-character-test"
              >
                {t('test.open')}
              </Button>
            ) : null}
          </div>
        </Panel>
      </div>
    </ScreenSheet>
  );
}
