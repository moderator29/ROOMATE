/**
 * The ROOMATE component kit.
 *
 * Everything the shell and the in-flat HUD are built from. Import from here,
 * not from the individual files, so a component can move without a rename
 * across the app.
 */

export { ActionTag, type ActionTagProps } from './ActionTag.tsx';
export { AlertCard, type AlertCardProps } from './AlertCard.tsx';
export { Avatar, type AvatarProps } from './Avatar.tsx';
export { Badge, type BadgeProps, type BadgeTone } from './Badge.tsx';
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './Button.tsx';
export { ChipIcon, type ChipIconProps } from './ChipIcon.tsx';
export { CoinMark, type CoinMarkProps } from './CoinMark.tsx';
export { ChoiceButton, type ChoiceButtonProps } from './ChoiceButton.tsx';
export { Chip, type ChipProps } from './Chip.tsx';
export { CoachMark, type CoachAnchor, type CoachMarkProps } from './CoachMark.tsx';
export { CoinChip, type CoinChipProps } from './CoinChip.tsx';
export { EmptyState, type EmptyStateProps } from './EmptyState.tsx';
export { ErrorBoundary, type ErrorBoundaryProps } from './ErrorBoundary.tsx';
export { FailureState, type FailureStateProps } from './FailureState.tsx';
export { Field, type FieldProps } from './Field.tsx';
export { IconButton, type IconButtonProps, type IconButtonTone } from './IconButton.tsx';
export { HotKey, type HotKeyProps } from './HotKey.tsx';
export { MenuRow, type MenuRowProps, type MenuRowTone } from './MenuRow.tsx';
export { Meter, type MeterProps, type MeterTone } from './Meter.tsx';
export { Modal, type ModalProps } from './Modal.tsx';
export {
  NeedBar,
  needLevel,
  NEED_CRITICAL,
  NEED_LOW,
  type NeedBarProps,
  type NeedLevel,
  type NeedTone,
} from './NeedBar.tsx';
export { NightCity, type NightCityProps } from './NightCity.tsx';
export { OptionTile, type OptionTileProps } from './OptionTile.tsx';
export { Panel, type PanelProps, type PanelTone } from './Panel.tsx';
export {
  PlayerListPanel,
  type PlayerEntry,
  type PlayerListPanelProps,
} from './PlayerListPanel.tsx';
export { QuestCard, type QuestCardProps } from './QuestCard.tsx';
export { RaccoonMark, type RaccoonMarkProps } from './RaccoonMark.tsx';
export { RadialMenu, type RadialAction, type RadialMenuProps } from './RadialMenu.tsx';
export { ReactionMark, type ReactionMarkProps } from './ReactionMark.tsx';
export { Screen, type ScreenProps } from './Screen.tsx';
export {
  SegmentedControl,
  type SegmentOption,
  type SegmentedControlProps,
} from './SegmentedControl.tsx';
export { Sheet, type SheetProps } from './Sheet.tsx';
export { Skeleton, type SkeletonProps } from './Skeleton.tsx';
export { Slider, type SliderProps } from './Slider.tsx';
export { SpeechBubble, type SpeechBubbleProps } from './SpeechBubble.tsx';
export { Spinner, type SpinnerProps, type SpinnerTone } from './Spinner.tsx';
export { TabBar, type TabBarProps, type TabItem } from './TabBar.tsx';
export { Toast, ToastHost, type ToastProps } from './Toast.tsx';
export { Toggle, type ToggleProps } from './Toggle.tsx';
export { TopBar, type TopBarProps } from './TopBar.tsx';
export { Wordmark, type WordmarkProps } from './Wordmark.tsx';

export { cx } from './cx.ts';
export { feedback, useOpenCloseFeedback, type FeedbackKind } from './feedback.ts';
export {
  haptic,
  hapticsEnabled,
  hapticsSupported,
  setHapticsEnabled,
  tap,
  type HapticKind,
} from './haptics.ts';
export { useCountUp } from './useCountUp.ts';
export { useFlashOnChange, type FlashDirection } from './useFlashOnChange.ts';
export {
  ROOM_QUERY,
  SHORT_QUERY,
  UPRIGHT_QUERY,
  useIsRoomy,
  useIsShort,
  useIsUpright,
  useIsWide,
  useMediaQuery,
  WIDE_QUERY,
} from './useMediaQuery.ts';
export { prefersReducedMotion, useReducedMotion } from './useReducedMotion.ts';
export { usePresence, type Presence, type PresenceState } from './usePresence.ts';
export { vars } from './style.ts';
export { LoadingState } from './LoadingState.tsx';
export type { LoadingStateProps } from './LoadingState.tsx';
export { Nameplate } from './Nameplate.tsx';
export type { NameplateProps } from './Nameplate.tsx';
