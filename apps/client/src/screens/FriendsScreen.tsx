import { t } from '@roomate/content';
import { UserPlus } from 'lucide-react';
import { Button, EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './emptyScreen.module.css';

export function FriendsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const pushToast = useToasts((s) => s.push);

  return (
    <Screen
      fill
      testId="friends-screen"
      header={
        <SubHeader
          title={t('friends.title')}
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
      <Panel title={t('friends.heading')} fill>
        <div className={styles.centre}>
          <EmptyState
            icon={<UserPlus size={40} strokeWidth={2} />}
            title={t('friends.empty.title')}
            line={t('friends.empty.line')}
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  pushToast(t('friends.invite.toast'), 'info');
                }}
              >
                {t('friends.empty.action')}
              </Button>
            }
            testId="friends-empty"
          />
        </div>
      </Panel>
    </Screen>
  );
}
