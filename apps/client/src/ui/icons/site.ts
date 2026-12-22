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
  ArrowUp as LucideArrowUp,
  BookOpen as LucideBookOpen,
  ChevronDown as LucideChevronDown,
  Coins as LucideCoins,
  Gamepad2 as LucideGamepad2,
  Hand as LucideHand,
  Keyboard as LucideKeyboard,
  Link as LucideLink,
  LogIn as LucideLogIn,
  Check as LucideCheck,
  Mail as LucideMail,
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
  Briefcase as LucideBriefcase,
  Bus as LucideBus,
  CameraOff as LucideCameraOff,
  Car as LucideCar,
  ChevronLeft as LucideChevronLeft,
  ChevronRight as LucideChevronRight,
  CircleHelp as LucideCircleHelp,
  Compass as LucideCompass,
  Film as LucideFilm,
  House as LucideHouse,
  Images as LucideImages,
  Laugh as LucideLaugh,
  Map as LucideMap,
  Maximize2 as LucideMaximize2,
  Newspaper as LucideNewspaper,
  Pause as LucidePause,
  Plus as LucidePlus,
  Shirt as LucideShirt,
  Snowflake as LucideSnowflake,
  Wallet as LucideWallet,
} from 'lucide-react';
import { familyIcon } from './family.tsx';

export const ArrowUp = familyIcon(LucideArrowUp);
export const Link = familyIcon(LucideLink);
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
export const Check = familyIcon(LucideCheck);
export const Mail = familyIcon(LucideMail);
export const Smartphone = familyIcon(LucideSmartphone);
export const Sofa = familyIcon(LucideSofa);
export const Sparkles = familyIcon(LucideSparkles);
export const UserPlus = familyIcon(LucideUserPlus);
export const Users = familyIcon(LucideUsers);
export const Volume2 = familyIcon(LucideVolume2);
export const VolumeX = familyIcon(LucideVolumeX);
export const X = familyIcon(LucideX);
export const Briefcase = familyIcon(LucideBriefcase);
export const Bus = familyIcon(LucideBus);
export const CameraOff = familyIcon(LucideCameraOff);
export const Car = familyIcon(LucideCar);
export const ChevronLeft = familyIcon(LucideChevronLeft);
export const ChevronRight = familyIcon(LucideChevronRight);
export const CircleHelp = familyIcon(LucideCircleHelp);
export const Compass = familyIcon(LucideCompass);
export const Film = familyIcon(LucideFilm);
export const House = familyIcon(LucideHouse);
export const Images = familyIcon(LucideImages);
export const Laugh = familyIcon(LucideLaugh);
export const Map = familyIcon(LucideMap);
export const Maximize2 = familyIcon(LucideMaximize2);
export const Newspaper = familyIcon(LucideNewspaper);
export const Pause = familyIcon(LucidePause);
export const Shirt = familyIcon(LucideShirt);
export const Snowflake = familyIcon(LucideSnowflake);
export const Wallet = familyIcon(LucideWallet);
export const Plus = familyIcon(LucidePlus);
