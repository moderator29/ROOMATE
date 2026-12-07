import { useCallback, useState } from 'react';
import {
  CHARACTERS,
  formatList,
  formatNumber,
  t,
  type CharacterDef,
  type CharacterId,
} from '@roomate/content';
import { Chip, Panel, RaccoonMark, Screen, cx, tap } from '../ui/index.ts';
import { debugEnabled } from '../perf/stats.ts';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import type { StageClip, StageStats } from '../scene/studio/RaccoonStage.tsx';
import { SubHeader } from './SubHeader.tsx';
import { useRouter } from '../state/router.ts';
import styles from './CharacterTestScreen.module.css';

/**
 * Every raccoon with a model file, in the order the cast is written.
 * Characters still waiting on a model are not drawn at all rather than drawn
 * greyed out: FEEL.md §10, a door onto nothing is worse than no door.
 */
const CAST: readonly CharacterDef[] = CHARACTERS.filter((c) => c.model !== null);

const FIRST_CHARACTER: CharacterId = CAST[0]?.id ?? 'boss';

const CLIP_LABEL: Record<StageClip, string> = {
  idle: t('test.clip.idle'),
  walk: t('test.clip.walk'),
  run: t('test.clip.run'),
  lean: t('test.clip.lean'),
  'stand-use': t('test.clip.stand-use'),
};

/**
 * The moves this raccoon was actually generated with. A raccoon a player can
 * be carries all ten clips and the three gaits are what is worth watching; a
 * raccoon you only meet carries four and never learned to run, so offering
 * Run would be a button that does nothing.
 */
function clipsFor(character: CharacterDef): readonly StageClip[] {
  return character.playable ? ['idle', 'walk', 'run'] : ['idle', 'walk', 'lean', 'stand-use'];
}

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
 * idle, walk or run, turnable by drag or by the four named angles.
 *
 * The screen has one hero and two helpers. Choosing the raccoon is the hero,
 * so it is a row of card pedestals; move and angle are secondary, so they are
 * labelled rails of small pills. The triangle and clip read-out is a
 * developer instrument, not a feature, so it only appears behind `?debug=1`.
 */
export function CharacterTestScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const [characterId, setCharacterId] = useState<CharacterId>(FIRST_CHARACTER);
  const [clip, setClip] = useState<StageClip>('idle');
  const character = CAST.find((c) => c.id === characterId) ?? CAST[0];
  const clips = character === undefined ? (['idle'] as const) : clipsFor(character);
  const [angleId, setAngleId] = useState('quarter');
  const [stats, setStats] = useState<StageStats | null>(null);
  const showStats = debugEnabled();

  const yaw = ANGLES.find((a) => a.id === angleId)?.yaw ?? 0;
  const onStats = useCallback((next: StageStats) => {
    setStats(next);
  }, []);

  return (
    <Screen
      testId="character-test-screen"
      fill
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
          grow
          height={300}
          clip={clip}
          turnTo={yaw}
          onStats={onStats}
          testId="test-raccoon"
        />
        <p className={styles.hint}>{t('test.hint')}</p>
      </div>

      <div className={styles.cast}>
        {CAST.map((entry) => {
          const selected = entry.id === characterId;
          return (
            <button
              key={entry.id}
              type="button"
              className={cx(styles.castCard, selected && styles.castOn)}
              onClick={() => {
                tap();
                setStats(null);
                setCharacterId(entry.id);
                // The new raccoon may not carry the clip that was playing.
                if (!clipsFor(entry).includes(clip)) setClip('idle');
              }}
              aria-pressed={selected}
              data-testid={`test-character-${entry.id}`}
            >
              <RaccoonMark characterId={entry.id} size={40} />
              <span className={styles.castName}>{entry.name}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.controls}>
        <div className={styles.rail}>
          <span className={styles.railLabel}>{t('test.group.move')}</span>
          <div className={styles.group}>
            {clips.map((option) => (
              <Chip
                key={option}
                selected={option === clip}
                onClick={() => {
                  tap();
                  setClip(option);
                }}
                testId={`test-clip-${option}`}
              >
                {CLIP_LABEL[option]}
              </Chip>
            ))}
          </div>
        </div>

        <div className={styles.rail}>
          <span className={styles.railLabel}>{t('test.group.angle')}</span>
          <div className={styles.group}>
            {ANGLES.map((option) => (
              <Chip
                key={option.id}
                selected={option.id === angleId}
                onClick={() => {
                  tap();
                  setAngleId(option.id);
                }}
                testId={`test-angle-${option.id}`}
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {showStats ? (
        <Panel title={t('test.stats.heading')}>
          <dl className={styles.stats}>
            <div className={styles.stat}>
              <dt>{t('test.stats.triangles')}</dt>
              <dd data-testid="test-triangles">
                {stats === null ? '—' : formatNumber(stats.triangles)}
              </dd>
            </div>
            <div className={styles.stat}>
              <dt>{t('test.stats.clips')}</dt>
              <dd>{stats === null ? '—' : formatList(stats.clips)}</dd>
            </div>
          </dl>
          <p className={styles.note}>{t('test.stats.budget')}</p>
        </Panel>
      ) : null}
    </Screen>
  );
}
