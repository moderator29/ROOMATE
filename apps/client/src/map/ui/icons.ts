/**
 * The map's icons, through one door.
 *
 * Cloud C's identity system (Lane 25) puts every icon the client draws in
 * `ui/icons`, built on one grid and stroke, and its guard fails a screen that
 * imports `lucide-react` itself. That module is not on this branch yet, so
 * the map imports its glyphs here and nowhere else: when `ui/icons` lands,
 * the line below becomes `from '../../ui/icons/index.ts'` and no screen
 * changes. Every name here is already on Cloud C's list.
 */

export {
  ArrowLeft,
  Bike,
  Bookmark,
  BookmarkCheck,
  Building2,
  Bus,
  CarTaxiFront,
  Carrot,
  Check,
  ChevronLeft,
  Clock,
  Footprints,
  Hammer,
  HeartPulse,
  House,
  LocateFixed,
  Map,
  MapPin,
  Martini,
  Minus,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  Plane,
  Plus,
  Search,
  Ship,
  Shirt,
  ShoppingBasket,
  Sofa,
  Store,
  TrainFront,
  TramFront,
  Trees,
  X,
} from 'lucide-react';
