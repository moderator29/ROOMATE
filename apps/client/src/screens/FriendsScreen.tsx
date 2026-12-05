import { UserPlus } from 'lucide-react';
import { Button, EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';

export function FriendsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const pushToast = useToasts((s) => s.push);

  return (
    <Screen
      testId="friends-screen"
      header={
        <SubHeader
          title="Friends"
          onBack={() => {
            back('home');
          }}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="friends"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title="Your flat">
        <EmptyState
          icon={<UserPlus size={40} strokeWidth={2} />}
          title="Nobody here yet"
          line="Friends you meet in the flat show up here, with whatever they owe you."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                pushToast('Invites open when the flat does.', 'info');
              }}
            >
              Invite a roommate
            </Button>
          }
          testId="friends-empty"
        />
      </Panel>
    </Screen>
  );
}
