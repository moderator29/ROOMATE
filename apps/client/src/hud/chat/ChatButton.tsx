/**
 * The round speech button in the action cluster, bottom right, beside the
 * hand — where the founder's board puts it. A gold dot says something was
 * said while the sheet was shut.
 */

import { tc } from '@roomate/content';
import { IconButton } from '../../ui/index.ts';
import { useChatStore } from './chatStore.ts';
import { ChatIcon } from './ChatIcon.tsx';
import styles from './chat.module.css';

export function ChatButton(): React.JSX.Element {
  const unread = useChatStore((s) => s.unread);
  const openSheet = useChatStore((s) => s.openSheet);

  return (
    <span className={styles.button}>
      <IconButton
        icon={<ChatIcon />}
        label={tc('chat.open')}
        onClick={() => openSheet('talk')}
        feedback="open"
        testId="chat-open"
      />
      {unread > 0 ? (
        <span className={styles.unread} aria-hidden="true" data-testid="chat-unread" />
      ) : null}
    </span>
  );
}
