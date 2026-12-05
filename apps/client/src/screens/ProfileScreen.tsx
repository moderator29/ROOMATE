import { Lock } from 'lucide-react';
import { getCharacter, getPersonality, t } from '@roomate/content';
import { Avatar, Button, Meter, Panel, Screen, vars } from '../ui/index.ts';
import { useProfile, XP_PER_LEVEL } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './ProfileScreen.module.css';

interface Achievement {
  readonly id: string;
  readonly name: string;
  readonly how: string;
}

/** The first run of achievements. Locked until the flat can report them. */
const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 'first-night',
    name: t('profile.achievement.firstNight.name'),
    how: t('profile.achievement.firstNight.how'),
  },
  {
    id: 'rent-day',
    name: t('profile.achievement.rentDay.name'),
    how: t('profile.achievement.rentDay.how'),
  },
  {
    id: 'clean-sweep',
    name: t('profile.achievement.cleanSweep.name'),
    how: t('profile.achievement.cleanSweep.how'),
  },
  {
    id: 'snack-thief',
    name: t('profile.achievement.snackThief.name'),
    how: t('profile.achievement.snackThief.how'),
  },
];

export function ProfileScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const profile = useProfile();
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
        <Panel title={t('profile.achievements.heading')}>
          <ul className={styles.list}>
            {ACHIEVEMENTS.map((achievement, index) => (
              <li
                key={achievement.id}
                className={styles.achievement}
                style={vars({ '--i': String(index) })}
              >
                <span className={styles.badge} aria-label="Locked">
                  <Lock size={18} strokeWidth={2.6} />
                </span>
                <span className={styles.achievementName}>{achievement.name}</span>
                <span className={styles.achievementHow}>{achievement.how}</span>
              </li>
            ))}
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
