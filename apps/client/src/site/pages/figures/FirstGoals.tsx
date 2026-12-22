/** The first week's goals, read from the game's own list. */

import { formatCoinsFull, QUESTS } from '@roomate/content';
import { HELP } from '../../copy/help.ts';
import styles from './figures.module.css';

export function FirstGoals(): React.JSX.Element {
  return (
    <table className={styles.goals}>
      <thead>
        <tr>
          <th scope="col">{HELP.goals.goal}</th>
          <th scope="col">{HELP.goals.done}</th>
          <th scope="col">{HELP.goals.pays}</th>
        </tr>
      </thead>
      <tbody>
        {QUESTS.map((quest) => (
          <tr key={quest.id}>
            <th scope="row">{quest.title}</th>
            <td>{quest.condition}</td>
            <td>{formatCoinsFull(quest.reward)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
