import { getCharacter, type CharacterId, type ObjectiveDef } from '@roomate/content';
import { talkTarget } from '@roomate/sim';

/** What the story asks for next, with the name of whoever it is to be asked of. */
export function objectiveWords(objective: ObjectiveDef, player: CharacterId): string {
  if (objective.kind !== 'talk') return objective.label;
  const who = talkTarget(objective, player);
  return objective.label.replace('{name}', who === null ? '' : getCharacter(who).name);
}
