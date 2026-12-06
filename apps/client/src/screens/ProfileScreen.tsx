import { Check, Lock } from 'lucide-react';
import { DAY_CHORE_TARGET, getCharacter, getPersonality, t } from '@roomate/content';
import { Avatar, Badge, Button, Meter, Panel, Screen, cx, vars } from '../ui/index.ts';
import { useDayRecap, type DaySummary } from '../state/dayRecap.ts';
import { useProfile, XP_PER_LEVEL, type PlayerStats } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './ProfileScreen.module.css';

interface Achievement {
  readonly id: string;
  readonly name: string;
  readonly how: string;
  /** Read off the counters the flat reports. Never a guess. */
  readonly won: (stats: PlayerStats, history: readonly DaySummary[]) => boolean;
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
    id: 'snack-thief',
    name: t('profile.achievement.snackThief.name'),
    how: t('profile.achievement.snackThief.how'),
    won: (stats) => stats.snacksStolen >= 10,
  },
];

export function ProfileScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const profile = useProfile();
  const history = useDayRecap((s) => s.history);
  const won = ACHIEVEMENTS.filter((achievement) => achievement.won(profile.stats, history)).length;
  const character = getCharacter(profile.characterId);
  const personality = getPersonality(profile.personality);
  const name = profile.name === '' ? t('home.player.unnamed') : profile.name;

  return (
    <Screen
      testId="profile-screen"
      header={
        <SubHeader
          title={t('profile.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
    >
      <Panel>
        <div className={styles.hero}>
          <Avatar characterId={profile.characterId} size={88} />
          <div className={styles.heroText}>
            <span className={styles.name}>{name}</span>
            <span className={styles.sub}>
              {character.name} · {personality.name}
            </span>
            <span className={styles.sub}>Level {profile.level}</span>
          </div>
        </div>
        <div className={styles.xp}>
          <Meter
            label="Experience"
            value={(profile.xp % XP_PER_LEVEL) / XP_PER_LEVEL}
            showValue
            tone="gold"
          />
        </div>
      </Panel>

      <div className={styles.columns}>
        <Panel
          title={t('profile.achievements.heading')}
          action={
            <Badge tone={won === 0 ? 'quiet' : 'jade'} label={t('profile.achievements.heading')}>
              {`${String(won)} / ${String(ACHIEVEMENTS.length)}`}
            </Badge>
          }
        >
          <ul className={styles.list}>
            {ACHIEVEMENTS.map((achievement, index) => {
              const unlocked = achievement.won(profile.stats, history);
              return (
              <li
                key={achievement.id}
                className={cx(styles.achievement, unlocked && styles.unlocked)}
                style={vars({ '--i': String(index) })}
                data-testid={`achievement-${achievement.id}`}
              >
                <span
                  className={cx(styles.badge, unlocked && styles.badgeWon)}
                  aria-label={unlocked ? t('profile.achievement.won') : t('profile.achievement.locked')}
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
          </div>
        </Panel>
      </div>
    </Screen>
  );
}
