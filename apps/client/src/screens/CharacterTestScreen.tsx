import { useCallback, useState } from 'react';
import { DEMO_CHARACTERS, t, type CharacterId } from '@roomate/content';
import { Chip, Panel, Screen } from '../ui/index.ts';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import type { StageClip, StageStats } from './RaccoonStage.tsx';
import { SubHeader } from './SubHeader.tsx';
import { useRouter } from '../state/router.ts';
import styles from './CharacterTestScreen.module.css';

const CLIPS: readonly { readonly id: StageClip; readonly label: string }[] = [
  { id: 'idle', label: t('test.clip.idle') },
  { id: 'walk', label: t('test.clip.walk') },
  { id: 'run', label: t('test.clip.run') },
];

/** Radians, measured from the raccoon facing the camera. */
const ANGLES: readonly { readonly id: string; readonly label: string; readonly yaw: number }[] = [
  { id: 'front', label: t('test.angle.front'), yaw: 0 },
  { id: 'quarter', label: t('test.angle.quarter'), yaw: Math.PI / 4 },
  { id: 'side', label: t('test.angle.side'), yaw: Math.PI / 2 },
  { id: 'back', label: t('test.angle.back'), yaw: Math.PI },
];

/**
 * The raccoon character test the founder asked to see before full build.
 *
 * One raccoon, large and alive: the real GLB with its own skeleton, playing
 * idle, walk or run, turnable by drag or by the four named angles, with the
 * triangle count under it so the budget is visible rather than claimed.
 */
export function CharacterTestScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const [characterId, setCharacterId] = useState<CharacterId>(DEMO_CHARACTERS[0].id);
  const [clip, setClip] = useState<StageClip>('idle');
  const [angleId, setAngleId] = useState('quarter');
  const [stats, setStats] = useState<StageStats | null>(null);

  const yaw = ANGLES.find((a) => a.id === angleId)?.yaw ?? 0;
  const onStats = useCallback((next: StageStats) => {
    setStats(next);
  }, []);

  return (
    <Screen
      testId="character-test-screen"
      header={
        <SubHeader
          title={t('test.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
    >
      <div className={styles.stage}>
        <RaccoonPreview
          characterId={characterId}
          animated
          interactive
          height={320}
          clip={clip}
          turnTo={yaw}
          onStats={onStats}
          testId="test-raccoon"
        />
        <p className={styles.hint}>{t('test.hint')}</p>
      </div>

      <div className={styles.controls}>
        <div className={styles.group}>
          {DEMO_CHARACTERS.map((character) => (
            <Chip
              key={character.id}
              selected={character.id === characterId}
              onClick={() => {
                setStats(null);
                setCharacterId(character.id);
              }}
              testId={`test-character-${character.id}`}
            >
              {character.name}
            </Chip>
          ))}
        </div>

        <div className={styles.group}>
          {CLIPS.map((option) => (
            <Chip
              key={option.id}
              selected={option.id === clip}
              onClick={() => {
                setClip(option.id);
              }}
              testId={`test-clip-${option.id}`}
            >
              {option.label}
            </Chip>
          ))}
        </div>

        <div className={styles.group}>
          {ANGLES.map((option) => (
            <Chip
              key={option.id}
              selected={option.id === angleId}
              onClick={() => {
                setAngleId(option.id);
              }}
              testId={`test-angle-${option.id}`}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </div>

      <Panel title={t('test.stats.heading')}>
        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>{t('test.stats.triangles')}</dt>
            <dd data-testid="test-triangles">
              {stats === null ? '—' : stats.triangles.toLocaleString()}
            </dd>
          </div>
          <div className={styles.stat}>
            <dt>{t('test.stats.clips')}</dt>
            <dd>{stats === null ? '—' : stats.clips.join(', ')}</dd>
          </div>
        </dl>
        <p className={styles.note}>{t('test.stats.budget')}</p>
      </Panel>
    </Screen>
  );
}
