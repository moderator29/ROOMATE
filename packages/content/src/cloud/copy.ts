/**
 * The cloud save's states, as the Profile panel says them. Twelve words or
 * fewer, no emoji. `apps/client/src/state/cloudSave.ts` is the flow.
 */
export const CLOUD_COPY = {
  'cloud.title': 'Cloud save',
  'cloud.saved': 'Saved to your account, {when}.',
  'cloud.saving': 'Saving to your account.',
  'cloud.idle': 'Keep this save on every device you sign in on.',
  'cloud.offline': 'No connection. Your save is safe on this device.',
  'cloud.failed': 'The save did not reach your account.',
  'cloud.signedout': 'Sign in to keep your save in the cloud.',
  'cloud.unconfigured': 'Cloud saves are not set up in this build.',
  'cloud.save': 'Save now',
  'cloud.retry': 'Try again',
  'cloud.conflict.title': 'Two saves. Which one is yours?',
  'cloud.conflict.line': 'Another device saved since this one. Pick one to keep.',
  'cloud.conflict.device': 'This device',
  'cloud.conflict.cloud': 'Your account',
  'cloud.conflict.summary': 'Level {level}, day {day}',
  'cloud.conflict.keepDevice': 'Keep this device',
  'cloud.conflict.useCloud': 'Load from account',
  'cloud.conflict.note': 'The save you do not pick is replaced.',
} as const;
