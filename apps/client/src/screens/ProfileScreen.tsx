import { Lock } from 'lucide-react';
import { getCharacter, getPersonality } from '@roomate/content';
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
  { id: 'first-night', name: 'First night', how: 'Survive one full day in Flat 3B.' },
  { id: 'rent-day', name: 'Rent day', how: 'Pay the rent before the landlord knocks.' },
  { id: 'clean-sweep', name: 'Clean sweep', how: 'Finish every chore in one day.' },
  { id: 'snack-thief', name: 'Snack thief', how: 'Take ten snacks that were not yours.' },
];

export function ProfileScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const profile = useProfile();
  const character = getCharacter(profile.characterId);
  const personality = getPersonality(profile.personality);
  const name = profile.name === '' ? 'New roommate' : profile.name;

  return (
    <Screen
      testId="profile-screen"
      header={
        <SubHeader
          title="Profile"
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
        <Panel title="Achievements">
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

        <Panel title="Change your raccoon">
          <p className={styles.achievementHow}>
            Swap your look, your personality or your name. Your coins and levels stay.
          </p>
          <div className={styles.xp}>
            <Button
              variant="secondary"
              block
              onClick={() => {
                go('create');
              }}
            >
              Open character creation
            </Button>
          </div>
        </Panel>
      </div>
    </Screen>
  );
}
