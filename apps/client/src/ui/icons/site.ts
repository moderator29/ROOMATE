/**
 * The icons the public site draws, in the same family as the game's.
 *
 * The site cannot import `index.ts`: every icon there is wrapped at module
 * level, so importing one brings all of them, and the landing's first
 * download has to stay small (docs/LANDING-BRIEF.md §7). Each glyph here is
 * wrapped by the same `familyIcon`, so the grid, the sizes and the strokes
 * are the family's.
 */

import {
  ArrowRight as LucideArrowRight,
  ArrowUp as LucideArrowUp,
  ArrowUpRight as LucideArrowUpRight,
  BookOpen as LucideBookOpen,
  ChevronDown as LucideChevronDown,
  Coins as LucideCoins,
  Gamepad2 as LucideGamepad2,
  Hand as LucideHand,
  Keyboard as LucideKeyboard,
  LogIn as LucideLogIn,
  MapPin as LucideMapPin,
  Menu as LucideMenu,
  MessageCircle as LucideMessageCircle,
  Plane as LucidePlane,
  Play as LucidePlay,
  ScrollText as LucideScrollText,
  ShieldCheck as LucideShieldCheck,
  Smartphone as LucideSmartphone,
  Sofa as LucideSofa,
  Sparkles as LucideSparkles,
  UserPlus as LucideUserPlus,
  Users as LucideUsers,
  Volume2 as LucideVolume2,
  VolumeX as LucideVolumeX,
  X as LucideX,
} from 'lucide-react';
import { familyIcon } from './family.tsx';

export const ArrowRight = familyIcon(LucideArrowRight);
export const ArrowUp = familyIcon(LucideArrowUp);
export const ArrowUpRight = familyIcon(LucideArrowUpRight);
export const BookOpen = familyIcon(LucideBookOpen);
export const ChevronDown = familyIcon(LucideChevronDown);
export const Coins = familyIcon(LucideCoins);
export const Gamepad2 = familyIcon(LucideGamepad2);
export const Hand = familyIcon(LucideHand);
export const Keyboard = familyIcon(LucideKeyboard);
export const LogIn = familyIcon(LucideLogIn);
export const MapPin = familyIcon(LucideMapPin);
export const Menu = familyIcon(LucideMenu);
export const MessageCircle = familyIcon(LucideMessageCircle);
export const Plane = familyIcon(LucidePlane);
export const Play = familyIcon(LucidePlay);
export const ScrollText = familyIcon(LucideScrollText);
export const ShieldCheck = familyIcon(LucideShieldCheck);
export const Smartphone = familyIcon(LucideSmartphone);
export const Sofa = familyIcon(LucideSofa);
export const Sparkles = familyIcon(LucideSparkles);
export const UserPlus = familyIcon(LucideUserPlus);
export const Users = familyIcon(LucideUsers);
export const Volume2 = familyIcon(LucideVolume2);
export const VolumeX = familyIcon(LucideVolumeX);
export const X = familyIcon(LucideX);
