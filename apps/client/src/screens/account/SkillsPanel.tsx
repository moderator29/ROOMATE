/**
 * The skills line in the profile: what the player has practised at the gym,
 * the courts, the lanes, the arcade and the drop zone, and how far into the
 * next level each one is. Read straight off `state/activity.ts`, which only
 * adds practice once a session was really collected.
 */

import { ACTIVITY_COPY, SKILL_IDS } from '@roomate/content';
import { levelProgress, skillLevel } from '@roomate/sim';
import { Meter, Panel } from '../../ui/index.ts';
import { useActivity } from '../../state/activity.ts';
import styles from './SkillsPanel.module.css';

export function SkillsPanel(): React.JSX.Element {
  const skills = useActivity((s) => s.skills);
  const practised = SKILL_IDS.filter((id) => (skills[id] ?? 0) > 0);
  return (
    <Panel title={ACTIVITY_COPY.skills.title}>
      {practised.length === 0 ? (
        <p data-testid="skills-none">{ACTIVITY_COPY.skills.none}</p>
      ) : (
        <div className={styles.list} data-testid="skills">
          {practised.map((id) => {
            const practice = skills[id] ?? 0;
            return (
              <Meter
                key={id}
                label={`${ACTIVITY_COPY.skill[id]}, ${ACTIVITY_COPY.skills.level} ${String(skillLevel(practice))}`}
                value={levelProgress(practice)}
                tone="gold"
                testId={`skill-${id}`}
              />
            );
          })}
        </div>
      )}
    </Panel>
  );
}
