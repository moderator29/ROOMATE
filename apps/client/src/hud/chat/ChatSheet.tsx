/**
 * The chat: a side sheet, never a bottom one.
 *
 * `CLAUDE.md` §3 — a phone on its side is 390 pixels tall and a sheet that
 * rose from the bottom would eat the whole game. The kit's `Sheet` is a side
 * panel on every screen the game is played on. Two views inside it, talking
 * and safety, and a third that stands in for talking while one person's
 * options are open.
 */

import { MessageCircle, ShieldCheck } from '../../ui/icons/index.ts';
import { tc } from '@roomate/content';
import { SegmentedControl, Sheet } from '../../ui/index.ts';
import { ChatSafety } from './ChatSafety.tsx';
import { ChatTalk } from './ChatTalk.tsx';
import { PersonPanel } from './PersonPanel.tsx';
import { useChatStore, type ChatView } from './chatStore.ts';
import styles from './chat.module.css';

const VIEWS = [
  { id: 'talk', label: tc('chat.tab.talk'), icon: <MessageCircle size={16} aria-hidden /> },
  { id: 'safety', label: tc('chat.tab.safety'), icon: <ShieldCheck size={16} aria-hidden /> },
] as const satisfies readonly { id: ChatView; label: string; icon: React.ReactNode }[];

export function ChatSheet(): React.JSX.Element {
  const open = useChatStore((s) => s.open);
  const view = useChatStore((s) => s.view);
  const person = useChatStore((s) => s.person);
  const closeSheet = useChatStore((s) => s.closeSheet);
  const setView = useChatStore((s) => s.setView);

  return (
    <Sheet open={open} title={tc('chat.title')} onClose={closeSheet} testId="chat-sheet">
      <div className={styles.sheet}>
        <SegmentedControl
          label={tc('chat.title')}
          options={VIEWS}
          value={view}
          onChange={setView}
          block
          testId="chat-tabs"
        />
        {person !== null ? (
          <PersonPanel sessionId={person} />
        ) : view === 'talk' ? (
          <ChatTalk />
        ) : (
          <ChatSafety />
        )}
      </div>
    </Sheet>
  );
}
