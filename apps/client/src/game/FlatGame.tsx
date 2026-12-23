/**
 * The game screen: wherever the player is standing, playable.
 *
 * It was the flat and only the flat. It is now the composition root for the
 * whole journey — Flat 3B, the landings of Number 14, and Market Row outside
 * the street door — because the simulation has to keep running across all of
 * them. `useGame` is mounted here and stays mounted: the clock, the needs,
 * the rent and the roommates carry on while the player is out of the flat,
 * which is what `docs/world/WORLD-DIRECTIVE.md` §8 means by one simulation
 * with more rooms rather than a city bolted on beside it.
 *
 * What changes with the place:
 * - the scene: an interior through `HouseScene`, or the district through
 *   `StreetScene`, both keyed off the place id;
 * - the flat's own systems — roommates, prop animation, the focus ring, the
 *   world tags and the HUD — which are only mounted in the flat, because
 *   that is the only place that has chores to do in it;
 * - the ways out, which come from the portal data for the place.
 *
 * The HUD never reaches into the scene and the scene never reaches into the
 * HUD; that still holds.
 */

import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AIRPORT,
  DEEP_END_OFFSET,
  DEEP_END_PLACE,
  LARKHILL_CLOSE,
  AIRPORT_CROWD,
  AT_WORK,
  MEND_ROUNDS,
  MEND_WORKPLACE_ID,
  workplaceById,
  APPROACH,
  clearedForBreakfast,
  BREAKFAST_HOUR,
  BREAKFAST_LIGHT_UNTIL,
  BREAKFAST_MISSION,
  DEAD_OF_NIGHT_HOME,
  MORNING_HOME,
  KITCHEN_3AM,
  FLAT_3B,
  HOME_UNIT,
  HOSPITAL,
  PORTAL_TIMING,
  OVERNIGHT_COPY,
  OVERNIGHT_IDS,
  OVERNIGHT_KEYED_DOORS,
  OVERNIGHT_ROOM_904,
  MEND_CROWD,
  interiorAt,
  levelOf,
  neighbourAtDoor,
  type CharacterId,
  type PortalDef,
  type UnitSlot,
  type VenueDef,
  venueById,
  SUNBURN_TINT,
} from '@roomate/content';
import {
  buildObstacles,
  restFrameFor,
  knockLine,
  rotaMinute,
  simMinute,
  staffCrowd,
  stayStage,
  trainRideAt,
  type MoverState,
} from '@roomate/sim';
import { HouseScene } from '../scene/HouseScene.tsx';
import type { Motion } from '../scene/CharacterRig.tsx';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import { driveNow, resolveDrive } from '../input/drive.ts';
import { CharacterSunburn } from '../scene/lighting/characterEnv.ts';
import { cancelKnock, knockSpot, knockWalk, startKnock } from './playerKnock.ts';
import { useFootwearSwap } from './useFootwearSwap.ts';
import { Roommates } from '../scene/Roommates.tsx';
import { FlatCat } from '../scene/pets/FlatCat.tsx';
import { DressLate } from '../perf/arriveLate.ts';
import { usePlayerIn } from '../perf/playerFirst.ts';
import { PlaceComing } from '../perf/PlaceComing.tsx';
import { RestWhenCovered } from '../perf/RestWhenCovered.tsx';
import { WorldWarmUp } from '../perf/WorldWarmUp.tsx';
import { loadChunk } from '../platform/loadChunk.ts';
import { ShowcaseStage } from '../comedy/showcase/ShowcaseStage.tsx';
import { ShowcaseOverlay } from '../comedy/showcase/ShowcaseOverlay.tsx';
import { FridgeForms } from '../comedy/directed/FridgeForms.tsx';
import { useWaking } from '../comedy/showcase/useWaking.ts';
import { useShowcase } from '../comedy/showcase/useShowcase.ts';
import { useKitchen } from '../state/kitchen.ts';
import { ContainerContents } from '../scene/things/ContainerContents.tsx';
import { Joystick } from '../input/Joystick.tsx';
import { useInput, type InputSource } from '../input/useInput.ts';
import { Hud } from '../hud/Hud.tsx';
import { StickFlag } from '../hud/HudFlags.tsx';
import { WayOut } from '../hud/WayOut.tsx';
import { StreetHud } from '../hud/StreetHud.tsx';
import { Footsteps } from '../audio/Footsteps.tsx';
import { RoomTone } from '../audio/RoomTone.tsx';
import { SoundListener } from '../audio/SoundListener.tsx';
import { useAirportRadio } from '../audio/airportRadio.ts';
import { useVenueSound } from '../audio/useVenueSound.ts';
import { playSound } from '../audio/index.ts';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { perfStats } from '../perf/stats.ts';
import { PlaceTitle } from '../world/place/PlaceTitle.tsx';
import { PlaceTransition } from '../world/place/PlaceTransition.tsx';
import { fetched } from '../world/place/placeCode.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { sceneFor } from './sceneFor.ts';
import { useDriving } from '../state/driving.ts';
import { useRouter } from '../state/router.ts';
import { usePortals } from '../world/place/usePortals.ts';
import { LiftPanel } from '../world/building/LiftPanel.tsx';
import { CounterPanel } from '../world/venue/CounterPanel.tsx';
import { CounterPrompt } from '../world/venue/CounterPrompt.tsx';
import { useCounter } from '../world/venue/useCounter.ts';
import { COMMERCE_PLACES } from '../world/commerce/commercePlaces.ts';
import { OrderPanel, OrderPrompt } from '../world/commerce/OrderPanel.tsx';
import { commerceHour, useOrderCounter } from '../world/commerce/useOrderCounter.ts';
import { PlacePeople, type LeadRequest } from '../world/people/PlacePeople.tsx';
import { LandlordAtDoor } from '../world/landlord/LandlordAtDoor.tsx';
import { LandlordPeople } from '../world/landlord/LandlordPeople.tsx';
import { lampsOn } from '../world/visits/lampsOn.ts';
import { callOn } from '../world/visits/callOn.ts';
import { HostAtHome } from '../world/visits/HostAtHome.tsx';
import { ActivityDesk } from '../world/activity/ActivityDesk.tsx';
import { DeskKiosks } from '../world/activity/DeskKiosks.tsx';
import {
  AirportShell,
  AirportVisit,
  AirportWorld,
  FernClosePlace,
  CommercePlace,
  DeepEndHall,
  FlightBoards,
  KerbTravellers,
  MendVisit,
  OvernightPeople,
  OvernightPlanting,
  OvernightVisit,
  StreetScene,
  warmStreet,
} from './places.tsx';
import { useSecurityLine } from '../world/airport/useSecurityLine.ts';
import { MEND_BED_REST, mendLying } from '../world/hospital/bedRest.ts';
import { useMend } from '../state/mend.ts';
import { useToasts } from '../state/toasts.ts';
import { isOvernightPlace } from '../world/leisure/overnightPlaces.ts';
import { useStay } from '../state/stay.ts';
import { OvernightLiftRide } from '../world/leisure/OvernightLiftRide.tsx';
import { useStorySave } from '../state/storySave.ts';
import { useLiftRide } from '../world/leisure/useLiftRide.ts';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { openViewAt } from '../scene/cameraView.ts';
import { LatePlayer } from '../perf/LatePlayer.tsx';
import { landingFor } from '../world/place/arrive.ts';
import { useTrip } from '../state/trip.ts';
import { cabinSeatOf, useCabinRide } from '../state/cabinRide.ts';
import { CabinRideHud } from '../world/airport/cabin/play/CabinRideHud.tsx';
import { useTrainRide } from '../state/trainRide.ts';
import { TrainRideHud } from '../world/rail/ride/TrainRideHud.tsx';
import { useFlight } from '../state/flight.ts';
import { TripBeat } from '../world/coast/play/TripBeat.tsx';
import { CoastTripHud } from '../world/coast/play/CoastTripHud.tsx';
import { ActionFeedback } from './ActionFeedback.tsx';
import { DeviceAnimator } from './devices/DeviceAnimator.tsx';
import { FlatFloorCrumbs } from '../scene/FloorCrumbs.tsx';
import { FlatBreeze } from '../scene/Breeze.tsx';
import { seedFromString } from '@roomate/sim';

/** The flat's crumbs lie where this seed puts them, the same on every visit. */
const FLOOR_SEED = seedFromString(FLAT_3B.id);
import { DevicePanel } from './devices/DevicePanel.tsx';
import { VerbSounds } from '../audio/VerbSounds.tsx';
import { StandSpot } from './StandSpot.tsx';
import { FocusRing } from './FocusRing.tsx';
import { PropAnimator } from './PropAnimator.tsx';
import { TagProjector } from './TagProjector.tsx';
import { ChoiceFrame } from '../comedy/ChoiceFrame.tsx';
import { ReactionLayer } from '../hud/ReactionLayer.tsx';
import { FloorMarks } from '../scene/feel/FloorMarks.tsx';
import { DoorSpill } from '../scene/feel/DoorSpill.tsx';
import { WorldTagLayer } from './WorldTagLayer.tsx';
import { GameApiProvider } from './GameApiContext.tsx';
import { PlayNet } from '../net/play/PlayNet.tsx';
import { PlayPresence } from '../net/play/PlayPresence.tsx';
import { FilmSlot } from '../film/FilmSlot.tsx';
import { pitch2ShotAsked } from '../film/asked.ts';
import { PlayNetBar } from '../net/play/PlayNetBar.tsx';
import { ContextTheme } from '../theme/ContextTheme.tsx';
import { useGame } from './useGame.ts';
import { useGameStore } from './store.ts';
import { Live, useSceneHour } from './Live.tsx';
import { useMess } from './useMess.ts';
import { useProfile } from '../state/profile.ts';
import { carriedFrom, outfitFrom, placedInFlat, useThings } from '../state/things.ts';
import {
  StoryStage,
  tellStory,
  useStoryTrust,
  useStoryWhereabouts,
} from '../story/missions/index.ts';
import { saidOver } from '../story/missions/saidOver.ts';
import { StoryArc, storySteer, useStoryTravel } from '../story/cinema/index.ts';
import { worldShotAsked } from '../film4/asked.ts';

/**
 * Where the player lies in room 904: the bed as a rest object, through the
 * shared rest rules (`packages/sim/src/interact/rest.ts`), the same way a
 * bed at home or in the Mend gives its pillow.
 */
const HOTEL_BED = interiorAt(OVERNIGHT_ROOM_904)?.objects.find((o) => o.id === OVERNIGHT_IDS.bed);
const HOTEL_BED_REST = HOTEL_BED === undefined ? null : (restFrameFor(HOTEL_BED, 'lie', 0) ?? null);

/** How far up the raccoon the camera aims, in metres. */
const CAMERA_AIM_HEIGHT = 0.6;

/* The cabin in the air, fetched only when a flight is boarded (`state/cabinRide.ts`). */
const CabinRide = fetched(() =>
  loadChunk(() => import('../world/airport/cabin/play/CabinRide.tsx')).then((m) => m.CabinRide),
);

/* The walking guide: the corner's small map and the prints on the ground (`nav/`). */
const GuideCorner = lazy(() =>
  loadChunk(() => import('../nav/GuideCorner.tsx')).then((m) => ({ default: m.GuideCorner })),
);
const GuideTrail = lazy(() =>
  loadChunk(() => import('../nav/GuideTrail.tsx')).then((m) => ({ default: m.GuideTrail })),
);

/* The train ride, fetched only when a rail journey is paid for (`state/trainRide.ts`). */
const TrainRide = fetched(() =>
  loadChunk(() => import('../world/rail/ride/TrainRide.tsx')).then((m) => m.TrainRide),
);

/* The Green, the park and its lake (`world/theGreen`). */
const GreenPlay = fetched(() =>
  loadChunk(() => import('../world/theGreen/GreenPlay.tsx')).then((m) => m.GreenPlay),
);
/* Gull Point, fetched only when a flight lands there (`state/trip.ts`). */
const CoastPlay = fetched(() =>
  loadChunk(() => import('../world/coast/play/CoastPlay.tsx')).then((m) => m.CoastPlay),
);

/** How many door-and-stair pills the prompt shows at once. Matches `MOST`. */
const PILLS_SHOWN = 3;

export interface FlatGameProps {
  readonly characterId: CharacterId;
  /** Anything stable. The same seed lives the same week of events. */
  readonly seed?: string;
  readonly onSettings?: () => void;
  /**
   * The screen's own overlays: the pause button, the sheet, the recap. They
   * sit inside the game's box and inside its provider, so a menu can send an
   * intent without the game being drilled through every one of them.
   */
  readonly children?: React.ReactNode;
}

/** The fractional sim minute the airport's aircraft and boards are drawn at, read each frame. */
function airportMinute(): number {
  const { clock } = useGameStore.getState();
  return (clock.day - 1) * 1440 + clock.minuteOfDay;
}

export function FlatGame({
  characterId,
  seed,
  onSettings,
  children,
}: FlatGameProps): React.JSX.Element {
  const input = useInput();
  /* The street is the first door most players open: its code is here before they reach it. */
  const playerIn = usePlayerIn(true);
  useEffect(() => (playerIn ? warmStreet() : undefined), [playerIn]);
  // Which thumb steers, from the player's own settings.

  const place = usePlace((s) => s.place);
  const landing = usePlace((s) => s.landing);
  const arrivals = usePlace((s) => s.arrivals);
  /* A place that would not come is built again from nothing, canvas and all. */
  const tries = usePlace((s) => s.tries);
  const crossing = usePlace((s) => s.crossing);
  const take = usePlace((s) => s.take);
  const clearRefusal = usePlace((s) => s.clearRefusal);
  const refuse = usePlace((s) => s.refuse);

  /* True while the player is at the wheel of their own vehicle: lane W's
     street drive, read here only to stand the on-foot controls down. */
  const driving = useDriving((st) => st.riding !== null);
  const inFlat = place === HOME_UNIT;
  /* The night showcase (the 3am thief) owns the flat, the camera and the cast while it plays. */
  const showing = useShowcase((s) => s.run?.play.kind ?? null);
  /* Still to open on the breakfast: the cast is on its way, and nobody else is put in the room first. */
  const waking = useWaking() && inFlat;
  const showcaseOn = (showing !== null || waking) && inFlat;
  /* The light he woke up in stays while he is out for breakfast, and goes with the last word on it. */
  const errand = useStorySave((s) => s.story.active?.id === BREAKFAST_MISSION);
  const firstLight = useGameStore(
    (s) => errand && inFlat && s.clock.minuteOfDay < BREAKFAST_LIGHT_UNTIL * 60,
  );
  const outside = sceneFor(place) === 'street';
  const onGreen = sceneFor(place) === 'green';
  const inMend = place === HOSPITAL;
  const inOvernight = isOvernightPlace(place);
  const inAirport = place === AIRPORT;
  const inDeepEnd = place === DEEP_END_PLACE;
  const inClose = place === LARKHILL_CLOSE;
  /* Pitch film 2 directs the roommates itself: no player of our own in its shots (dev only). */
  const filmShot = useMemo(() => pitch2ShotAsked() ?? worldShotAsked(), []);
  /* On holiday: a boarded flight to the coast flies in the cabin, then lands him at Gull Point. */
  const away = useTrip((s) => s.away);
  const sunburnt = useTrip((s) => s.sunburnt);
  const riding = useCabinRide((s) => s.riding);
  const onTrain = useTrainRide((s) => s.riding);
  const trainPhase = useTrainRide((s) =>
    s.riding === null ? null : trainRideAt(s.seconds, s.riding.cruiseSeconds).phase,
  );
  /** On the train or in the air: the place he left still counts as his, but its controls are not drawn. */
  const carried = onTrain !== null || riding !== null;
  const seat = useMemo(() => (riding === null ? null : cabinSeatOf(riding)), [riding]);
  useEffect(() => {
    useCabinRide.getState().onTicket(useFlight.getState().ticket);
    return useFlight.subscribe((s) => {
      useCabinRide.getState().onTicket(s.ticket);
    });
  }, []);
  /* Glasswharf, its food court and the two showrooms: Lane 11's places. */
  const inCommerce = COMMERCE_PLACES.includes(place);
  const home = interiorAt(place) ?? FLAT_3B;
  /* The first morning is played on the table, so what lives on the table is put away for it. */
  const interior = useMemo(
    () =>
      waking || showing === 'breakfast' || showing === 'breakfast-home'
        ? { ...home, objects: clearedForBreakfast(home.objects) }
        : home,
    [home, showing, waking],
  );
  // A brand venue's own kitchen, espresso machine or freezers (Lane 29).
  useVenueSound(place);
  // Pads when he is barefoot, shoes when the wardrobe says so (Lane 6's `feetOf`).

  /*
   * What the player bought and put down, and what they have on.
   *
   * Both are derived from the one register of owned things, so a lamp that is
   * standing in the corner and a cap that is on the raccoon's head are the
   * same fact as the line in the bag — there is no second list for the scene
   * to fall out of step with. The placed things go through the flat's own
   * merged prop path, so a corner full of them costs no extra draw call.
   */
  const items = useThings((s) => s.items);
  const placements = useThings((s) => s.placements);
  const placed = useMemo(() => placedInFlat({ items, placements, nextId: 1 }), [items, placements]);
  /*
   * The dirty version of the flat.
   *
   * The household has had a cleanliness number since the first week and
   * every prop in the flat was drawn clean whatever it said, so neglect was
   * a bar on the HUD and nothing else. The washing up now piles in the
   * sink, the bins overflow, the bed stays unmade — and a chore clears them
   * again, because this is derived from the same number the chore moves.
   * It goes through the flat's own merged prop path, so a filthy flat and a
   * spotless one cost the same draw calls (`scene/props/mess.test.ts`).
   */
  const mess = useMess();
  const scenery = useMemo(() => [...placed, ...mess], [placed, mess]);
  const wardrobe = useMemo(() => outfitFrom({ items, placements, nextId: 1 }), [items, placements]);
  /* Mid-change into slippers, what is on his feet follows the bend (`footwearSwap.ts`). */
  const outfit = useFootwearSwap(wardrobe);
  /*
   * What he is holding. `FEEL.md` §3: a thing picked up is in the paw from
   * the moment it is taken until it is eaten, put down or stowed, and the
   * HUD counting it is not a substitute for seeing it.
   */
  const carrying = useMemo(
    () => carriedFrom({ items, placements, nextId: 1 }),
    [items, placements],
  );

  const obstacles = useMemo(() => buildObstacles(home), [home]);

  const spawn = useMemo(() => FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 }, []);
  /*
   * Where the raccoon stands in the place being drawn: the landing whoever
   * put them here worked out.
   *
   * Outside, that is still the generated building's own doorstep rather than
   * anything a place file declares — `landingFor` works it out from the
   * portal that leads back. It is not forced here, because travelling from
   * the map arrives at a different door on the same street, and forcing it
   * sent every street arrival to Number 14. (Lane J.)
   */
  const here = landing;
  /*
   * Handed back from the night showcase: the player is where the thief
   * ended, until the next crossing puts them somewhere else.
   */
  const resume = useShowcase((s) => s.resume);
  const [resumed, setResumed] = useState<{ count: number; arrivals: number } | null>(null);
  /* Only a new handback records where the arrivals stood; a crossing after it ends it. */
  const arrivalsNow = useRef(arrivals);
  arrivalsNow.current = arrivals;
  useEffect(() => {
    if (resume !== null) setResumed({ count: resume.count, arrivals: arrivalsNow.current });
  }, [resume]);
  const fromShowcase =
    resume !== null && resumed?.count === resume.count && resumed.arrivals === arrivals;
  const start: MoverState = fromShowcase
    ? { x: resume.at[0], z: resume.at[1], facing: Math.PI, speed: 0 }
    : { x: here.x, z: here.z, facing: here.facing, speed: 0 };

  const game = useGame({
    spawn,
    playerId: characterId,
    /* The home as it is lived in: a table cleared for a scene is not another flat. */
    interior: home,
    ...(seed === undefined ? {} : { seed }),
  });

  /** True for a frame the flat's own walk had his legs: the walk's give-up clock runs only then. */
  const walkedByFlat = useRef(false);
  /*
   * The stick, with the flat's own hand over it.
   *
   * An action is a whole beat now — approach, turn, do, finish — and the
   * first two of those are a walk the flat steers. It steers it by feeding
   * the same mover the joystick feeds, because that is the one thing on the
   * client that is allowed to predict movement: the flat decides where the
   * walk goes and when it has arrived, this only drives the legs.
   *
   * A real push on the stick always wins and drops the walk. Steering away
   * mid-approach is a player changing their mind, not a fight with the
   * controls. Outside the flat there is nothing steering, so the stick is the
   * stick, and a crossing freezes it: a raccoon cannot walk while it is in
   * a lift.
   */
  const driver = useMemo<InputSource>(
    () => ({
      read: () => {
        const own = input.read();
        const held =
          /* The night showcase is a scene: nobody walks out of it. */
          useShowcase.getState().run !== null ||
          /* In a bed at the Mend nobody walks anywhere until it is done. */
          (inMend && mendLying(useMend.getState().stay, useGameStore.getState().clock)) ||
          /* Asleep in room 904: the stick wakes nobody; the prompt gets him up. */
          (inOvernight && useStay.getState().asleep) ||
          /* In the Overnight's moving lift car: nobody walks out of a shaft. */
          useLiftRide.getState().ride !== null ||
          /* Between two places, behind the curtain, there is no floor to walk on. */
          usePlace.getState().crossing !== null;
        /* Who is driving is decided in one place (`input/drive.ts`). */
        const knock = knockWalk(motion.current);
        const drive = resolveDrive({
          own,
          held,
          /* A knock is a walk to something he chose to use, like any other. */
          approach: knock ?? (inFlat ? game.autoWalk() : null),
          /* A journey playing on this street walks the raccoon itself. */
          story: inFlat || held ? null : storySteer(motion.current),
          cancelTilt: APPROACH.cancelTilt,
        });
        if (held || drive.dropApproach) cancelKnock();
        if (drive.dropApproach) game.cancelApproach();
        walkedByFlat.current = drive.driver === 'approach' && knock === null;
        driveNow.driver = drive.driver;
        perfStats.driver = drive.driver;
        perfStats.inputDevice = driveNow.device;
        return drive.input;
      },
      setStick: input.setStick,
    }),
    [input, game, inFlat, inMend, inOvernight],
  );
  /*
   * A walk to something in the flat ends when he leaves the flat. It used to
   * be kept, unseen, and resumed by itself the moment he came home.
   */
  useEffect(() => {
    if (!inFlat) game.cancelApproach();
  }, [inFlat, game]);

  // The camera and the world tags read this every frame; it must not go
  // through React state.
  const focus = useRef<[number, number, number]>([start.x, CAMERA_AIM_HEIGHT, start.z]);
  /* A new place, or a new spot in this one: the camera knows both before it draws (`openViewAt`). */
  const opensAt = useRef(start);
  opensAt.current = start;
  useLayoutEffect(() => {
    openViewAt(opensAt.current, focus.current);
  }, [place, arrivals, fromShowcase]);
  /*
   * Where the raccoon is and how fast, for everything that listens rather
   * than draws: the footsteps, the room tone, and the reach test that offers
   * the ways out.
   */
  const motion = useRef<Motion>({ ...start, action: null });
  /* The tower, the pilots and the announcer, while he is in the terminal. */
  useAirportRadio(inAirport, motion);
  /*
   * The clip the player's own rig holds while a chore runs. Subscribing to
   * the hint alone keeps this to one re-render when an action starts and one
   * when it ends, rather than one per progress tick.
   */
  const flatAction = useGameStore((s) => s.action?.anim ?? null);
  /* The chore's real body (`BODY_WORK`), phase by phase: one render per phase. */
  const actionClip = useGameStore((s) => s.action?.clip ?? null);
  const actionHeld = useGameStore((s) => s.action?.held ?? null);
  const inHand = useGameStore((s) => s.inHand);
  /** The cushion the action in hand puts him on, when it is one you sit for. */
  const flatRest = useGameStore((s) => s.action?.rest ?? null);
  /* At the Mend the bed is the stay's, not the flat's: lying in bed one. */
  const mendStay = useMend((s) => s.stay);
  /* Yes or no, not the clock itself: this component draws the world, and must not
     render again each time the minute moves (`Live.tsx`). */
  const inBed = useGameStore(
    (s) => inMend && MEND_BED_REST !== null && mendLying(mendStay, s.clock),
  );
  /*
   * Once the desk calls him, the nurse on her rounds comes for him and walks
   * him to bed one. Before the flat's clock starts there is no stage to read.
   */
  const called = useGameStore(
    ({ clock }) =>
      inMend &&
      mendStay !== null &&
      (clock.day !== 1 || clock.minuteOfDay !== 0) &&
      stayStage(mendStay, simMinute(clock)) === 'called',
  );
  const mendLead = useMemo<LeadRequest | null>(
    () => (called ? { route: 'bed', player: motion } : null),
    [called],
  );
  const hotelAsleep = useStay((s) => s.asleep) && place === OVERNIGHT_ROOM_904;
  const lying = inBed || (hotelAsleep && HOTEL_BED_REST !== null);
  /* A pot on at the hob: his body cooks while the Larder's sheet counts it down. */
  const cooking = useKitchen((s) => s.cooking);
  const playerAction = lying ? 'lie' : flatAction;
  const playerRest = inBed ? MEND_BED_REST : hotelAsleep ? HOTEL_BED_REST : flatRest;
  const playerGesture = useGameStore((s) => s.gesture);
  const playerFace = useGameStore((s) => s.expression);
  const onMove = useCallback(
    (state: MoverState, steppedSeconds: number): void => {
      focus.current[0] = state.x;
      focus.current[2] = state.z;
      motion.current.x = state.x;
      motion.current.z = state.z;
      motion.current.facing = state.facing;
      motion.current.speed = state.speed;
      /*
       * Where the raccoon is, for the debug read-out and for the walk-through
       * tests that have to know when it has arrived. The multiplayer harness
       * already wrote these; the game itself did not, so the overlay read
       * 0.0, 0.0 wherever the player stood. Behind `?debug=1` like the rest
       * of that record: nothing is attached to a player's window.
       */
      perfStats.x = state.x;
      perfStats.z = state.z;
      game.onMove(state, walkedByFlat.current ? steppedSeconds : 0);
      walkedByFlat.current = false;
    },
    [game],
  );

  const liftRiding = useLiftRide((s) => s.ride !== null);
  const portals = usePortals({ place, at: motion, enabled: crossing === null && !liftRiding });

  /*
   * The lift is taken out of the row of pills and given its own panel.
   *
   * A stair is two directions and fits on two pills; a lift is a building.
   * Six floors in the thumb column would bury the way out under a list, and
   * three of those floors have to be shown and refused rather than hidden,
   * which a pill cannot do. So the lift gets one pill and a plate behind it,
   * and the pills keep the doors and the stairs.
   */
  const liftPortals = useMemo(
    () => portals.filter((item) => item.portal.kind === 'lift').map((item) => item.portal),
    [portals],
  );
  const walkThrough = useMemo(
    () => portals.filter((item) => item.portal.kind !== 'lift'),
    [portals],
  );

  /*
   * The counter the raccoon is standing at, and the panel it opens.
   *
   * The reach test runs wherever the player is: on the pavement it measures
   * to the counters in front of the shops, and inside a venue to that shop's
   * own counter. Walking away closes the panel, because a raccoon that has
   * left the stall is no longer being served.
   */
  const counter = useCounter({
    place,
    layout: MARKET_ROW_LAYOUT,
    at: motion,
    enabled: crossing === null,
  });
  const [atCounter, setAtCounter] = useState<VenueDef | null>(null);
  const go = useRouter((s) => s.go);

  /**
   * Opening a counter, which is not always a panel.
   *
   * The dealer sells nothing off a shelf — a vehicle has an ownership record
   * and a place at the kerb rather than a line in a bag — so its door opens
   * the forecourt screen instead of the counter sheet. `buyVehicle` is the
   * purchase path behind it; `docs/VEHICLE-CONTRACT.md` §8.
   */
  const openCounter = useCallback(
    (venue: VenueDef): void => {
      if (venue.kind === 'dealer') {
        go('forecourt');
        return;
      }
      setAtCounter(venue);
    },
    [go],
  );
  /* Security closes the way airside until the pass is scanned. */
  const walkable = useSecurityLine(inAirport, motion, obstacles);
  /*
   * The Mend's staff from the rota, re-read every five sim minutes: who is
   * on the desk, the pharmacy and the rounds is the hour's answer, so the
   * night shift is on at night (Lane 22, `CAST-AT-WORK.md` §6).
   */
  const rotaStep = useGameStore((s) => Math.floor(rotaMinute(s.clock) / AT_WORK.auditStepMinutes));
  const mendCrowd = useMemo(() => {
    const place = workplaceById(MEND_WORKPLACE_ID);
    if (place === undefined) return MEND_CROWD;
    return staffCrowd(MEND_CROWD, place, rotaStep * AT_WORK.auditStepMinutes, MEND_ROUNDS);
  }, [rotaStep]);
  const coinsMinor = useProfile((s) => s.coinsMinor);
  const pushToast = useToasts((s) => s.push);
  const buyAt = useThings((s) => s.buyAt);

  useEffect(() => {
    if (counter === null) setAtCounter(null);
  }, [counter]);

  /*
   * A food-court till, and its order screen. Same rule as the stalls:
   * walking away from the till closes the screen.
   */
  const orderCounter = useOrderCounter({ place, at: motion, enabled: crossing === null });
  const [ordering, setOrdering] = useState<UnitSlot | null>(null);
  useEffect(() => {
    if (orderCounter === null) setOrdering(null);
  }, [orderCounter]);
  const sceneHour = useSceneHour();
  const commerceLight = inCommerce ? commerceHour(sceneHour * 60) : undefined;

  /* The story hears where the raccoon gets to, and the flat hears the story. */
  useStoryWhereabouts({ place, at: motion, counter });
  useStoryTrust(game);
  useStoryTravel(place, outside, motion);

  /**
   * One purchase, sent as an intent.
   *
   * The venue and the item go into the call and a price never does: what a
   * thing costs here is worked out from the venue's own data inside
   * `buyAtVenue`, which then takes the coins and writes the line through the
   * one purchase path.
   */
  const onBuyHere = useCallback(
    (venueId: string, itemId: string, count: number) => {
      const { clock } = useGameStore.getState();
      const done = buyAt(
        venueId,
        itemId,
        { day: clock.day, minuteOfDay: clock.minuteOfDay },
        count,
      );
      // The till, not a button: the interface makes no sound of its own.
      if (!done.ok) return { ok: false as const, reason: done.reason };
      playSound('till');
      const venue = venueById(venueId);
      /* Asked first: once it is told, the errand has moved on. */
      const says = saidOver(itemId);
      if (venue !== undefined)
        tellStory({ type: 'bought', place: venue.place, count, item: itemId });
      return {
        ok: true as const,
        paidMinor: done.paidMinor,
        ...(says === null ? {} : { says }),
      };
    },
    [buyAt],
  );

  /** Taking a portal: the sound, then the store, which mounts the far side. */
  const onTake = useCallback(
    (portal: PortalDef): void => {
      const { clock } = useGameStore.getState();
      /*
       * The Mend's door asks the stay first: an unpaid bill holds it, and a
       * place in the queue is given up on the way out, out loud.
       */
      if (inMend) {
        const leaving = useMend.getState().leave(simMinute(clock));
        if (!leaving.ok) {
          refuse(leaving.line);
          return;
        }
        if (leaving.line !== '') pushToast(leaving.line, 'warning');
      }
      /*
       * A hotel room's door asks the key card first: its own room, during
       * the stay, and nothing else (`packages/sim/src/stay`). A refused card
       * rattles the handle and says why; a live one lets the door open.
       */
      const keyed = OVERNIGHT_KEYED_DOORS[portal.id];
      if (keyed !== undefined) {
        const stays = useStay.getState();
        const at = { day: clock.day, minuteOfDay: clock.minuteOfDay };
        if (!stays.opens(keyed, at)) {
          playSound('latch');
          refuse(stays.live(at) === null ? OVERNIGHT_COPY.noStay : OVERNIGHT_COPY.noKey);
          return;
        }
      }
      if (portal.to === null) {
        /*
         * A neighbour's door is a knock, not a locked door.
         *
         * The other shut doors in the building say one fixed thing for ever.
         * Behind these there is somebody with a shift, so what you get back
         * is worked out from their routine and the hour on the game's own
         * clock: in, and they answer; out, and the landing tells you so.
         */
        const neighbour = neighbourAtDoor(portal.objectId);
        if (neighbour !== null) {
          const line = knockLine(neighbour, useGameStore.getState().clock);
          const door = interior.objects.find((object) => object.id === portal.objectId);
          const spot = door === undefined ? null : knockSpot(door, characterId);
          if (spot === null) {
            playSound('knock');
            refuse(line);
            return;
          }
          startKnock(
            spot,
            () => {
              playSound('knock');
            },
            () => {
              refuse(line);
            },
          );
          return;
        }
        // A shut door rattles; it does not beep.
        playSound('latch');
        take(portal, performance.now());
        return;
      }
      const cross = (): void => {
        take(portal, performance.now(), landingFor(portal));
      };
      /* A friend's front door is knocked at, and opened by whoever lives there. */
      const caller = {
        who: characterId,
        clock: () => useGameStore.getState().clock,
        refuse,
        enter: cross,
      };
      if (callOn(portal, interior, caller)) return;
      // The crossing itself is heard in `PlaceTransition`: a door, a stair, a lift.
      /*
       * Where a crossing lands is `landingFor`'s business, street or not.
       * This used to force every portal into the district onto Number 14's
       * doormat, so walking out of the grocer — or out of the venue on
       * Fairlight Square, sixty metres away — put the player back outside
       * their own front door. `landingFor` now asks the counterpart portal
       * which building it names and uses that building's own doorstep.
       */
      /*
       * Number 14's lift and the Overnight's run on the shared lift machine:
       * the car moves and counts its floors first, and the crossing is taken
       * only when its doors open on the chosen floor (`OvernightLiftRide`).
       */
      if (portal.kind === 'lift' && useLiftRide.getState().begin(portal)) return;
      cross();
    },
    [take, refuse, inMend, pushToast, interior, characterId],
  );

  /** A refusal is read and then gone; it does not sit on screen. */
  useEffect(() => {
    if (portals.length > 0) return;
    clearRefusal();
  }, [portals, clearRefusal]);

  return (
    /* Other people: the room for wherever the player is standing. */
    <PlayNet characterId={characterId}>
      <div
        style={{ position: 'relative', height: '100%' }}
        data-testid="play-screen"
        /*
         * Which place is on screen, for the walk-through test to assert on. It
         * is an attribute rather than a line of text because a player must
         * never read debug output (CLAUDE.md §6): the place names itself in
         * the title above, in the game's own words.
         */
        data-place={place}
        /* What the scene is dressing the raccoon in, for the purchase spec. */
        data-worn={Object.values(outfit).join(' ')}
      >
        {onTrain !== null ? (
          <Suspense key={tries} fallback={null}>
            <TrainRide characterId={characterId} worn={outfit} />
          </Suspense>
        ) : riding !== null && seat !== null ? (
          <Suspense key={tries} fallback={null}>
            <CabinRide characterId={characterId} seat={seat} worn={outfit} />
          </Suspense>
        ) : away !== null ? (
          <Suspense key={tries} fallback={null}>
            <CoastPlay
              characterId={characterId}
              start={start}
              arrivals={arrivals}
              input={driver}
              hours={sceneHour}
              focusRef={focus}
              motionRef={motion}
            />
          </Suspense>
        ) : onGreen ? (
          <Suspense key={tries} fallback={null}>
            <GreenPlay
              characterId={characterId}
              start={start}
              arrivals={arrivals}
              input={driver}
              hours={sceneHour}
              focusRef={focus}
              motionRef={motion}
            />
          </Suspense>
        ) : outside ? (
          <Suspense key={tries} fallback={null}>
            <StreetScene
              characterId={characterId}
              start={start}
              arrivals={arrivals}
              input={driver}
              focusRef={focus}
              motionRef={motion}
            >
              <WorldWarmUp key={place} />
              <RestWhenCovered />
              <PlayPresence motion={motion} projector />
              <Suspense fallback={null}>
                <GuideTrail />
              </Suspense>
              <StoryArc from={motion} />
            </StreetScene>
          </Suspense>
        ) : (
          /* The game holds the home's dressing back until the player is in. */
          <DressLate.Provider key={tries} value>
            <HouseScene
              focusRef={focus}
              interior={interior}
              extras={scenery}
              director={showcaseOn}
              byClock={inFlat}
              underCeiling={showing !== 'kitchen-3am'}
              {...(showcaseOn && showing === 'kitchen-3am'
                ? { hours: KITCHEN_3AM.hour, homeLight: DEAD_OF_NIGHT_HOME }
                : showcaseOn
                  ? { hours: BREAKFAST_HOUR, homeLight: MORNING_HOME }
                  : firstLight
                    ? { homeLight: MORNING_HOME }
                    : {})}
              {...(inDeepEnd || inClose ? { outside: 'own' as const } : {})}
              {...(commerceLight === undefined ? {} : { hours: commerceLight })}
              {...lampsOn(place, interior, sceneHour)}
            >
              {filmShot === null && !showcaseOn ? (
                /* Home from the coast, he wears the sun indoors too (`state/trip.ts`). */
                <CharacterSunburn value={sunburnt ? SUNBURN_TINT.amount : 0}>
                  <LatePlayer>
                    <LocalPlayer
                      key={fromShowcase ? `resume-${String(resume.count)}` : 'player'}
                      characterId={characterId}
                      start={start}
                      arrivals={arrivals}
                      obstacles={walkable}
                      input={driver}
                      onMove={onMove}
                      action={playerAction}
                      rest={playerRest}
                      gesture={playerGesture}
                      expression={playerFace}
                      worn={outfit}
                      carrying={carrying}
                      clip={cooking ? 'cook' : actionClip}
                      held={actionHeld}
                      inHand={inFlat ? inHand : null}
                    />
                  </LatePlayer>
                </CharacterSunburn>
              ) : null}
              {showcaseOn ? (
                <>
                  {showing === null ? <PlaceComing /> : <ShowcaseStage room={interior} />}
                  {/* The real larder on the fridge's shelves, not the film's stock. */}
                  <ContainerContents objects={interior.objects} />
                </>
              ) : null}
              {inFlat ? (
                <>
                  {showcaseOn ? null : <Roommates />}
                  {showcaseOn ? null : <LandlordAtDoor />}
                  {/* Tuesday's spots are Flat 3B's own furniture, so she lives there only. */}
                  {interior.id === FLAT_3B.id && !showcaseOn ? (
                    <FlatCat objects={interior.objects} seed={seed ?? FLAT_3B.id} />
                  ) : null}
                  <DeviceAnimator objects={interior.objects} motion={motion} />
                  {/* The floor's own dirt, which the broom really moves (`clean/floorDirt.ts`). */}
                  {interior.id === FLAT_3B.id ? <FlatFloorCrumbs seed={FLOOR_SEED} /> : null}
                  {interior.id === FLAT_3B.id ? <FlatBreeze objects={interior.objects} /> : null}
                  {/* Before the projector: the marks land in the picture he sees. */}
                  <ChoiceFrame focusRef={focus} />
                  <TagProjector />
                  <PropAnimator objects={interior.objects} />
                  <FridgeForms objects={interior.objects} player={characterId} />
                  <FocusRing />
                  <StandSpot />
                  {/*
                  Lesson 9 of the experience references: at a raised camera the
                  floor is most of what you can see, so a raccoon who is busy
                  stands in a mark. `scene/feel/FloorMarks.tsx` says what each
                  one costs.
                */}
                  <FloorMarks focusRef={focus} />
                  {/* The warm patch an open fridge throws across the tiles:
                    `docs/TODO.md` §02.7, the half that was never built. */}
                  <DoorSpill objects={interior.objects} />
                </>
              ) : null}
              {/*
              The pixel-ratio ladder and the hidden-tab pause. It only ran inside
              the multiplayer harness before, so in the flat — which is the game
              — nothing stepped the quality down on a struggling phone, nothing
              stopped rendering when the tab went away, and the graphics choice in
              Settings moved nothing. The ratio was capped at 2 by the canvas's
              own static `dpr`, which is the one part of §3 that was holding.
            */}
              <AdaptiveQuality />
              <WorldWarmUp key={place} />
              <RestWhenCovered />
              {/*
              The ear. Both of these only ever ran in the multiplayer harness, so
              the flat — which is the game the founder tests — had silent floors
              and no change in the air between the kitchen and the bathroom.
            */}
              <Footsteps motion={motion} />
              {/* The ear, at the raccoon's head, facing the way the camera faces. */}
              <SoundListener motion={motion} />
              {inMend ? (
                /* The Mend has its own people; its sound is its zone's, in the engine. */
                <PlacePeople crowd={mendCrowd} lead={mendLead} />
              ) : inOvernight ? (
                <>
                  {/* The Overnight's staff and the guests the hour puts there. */}
                  <Suspense fallback={<PlaceComing />}>
                    <OvernightPeople place={place} />
                    <OvernightPlanting place={place} />
                  </Suspense>
                  <RoomTone motion={motion} />
                </>
              ) : (
                <>
                  {commerceLight === undefined ? null : (
                    <Suspense fallback={<PlaceComing />}>
                      <CommercePlace place={place} hour={commerceLight} />
                    </Suspense>
                  )}
                  {inDeepEnd ? (
                    /* The club draws its own hall, light and crowd, centred on its plan. */
                    <Suspense fallback={<PlaceComing />}>
                      <group position={[DEEP_END_OFFSET.x, 0, DEEP_END_OFFSET.z]}>
                        <DeepEndHall open />
                      </group>
                    </Suspense>
                  ) : null}
                  {inClose ? (
                    /* Fern Close draws its own lane, homes, light and sky, on the plan a body walks. */
                    <Suspense fallback={null}>
                      <FernClosePlace focusRef={focus} />
                    </Suspense>
                  ) : null}
                  {inAirport ? (
                    <Suspense fallback={<PlaceComing />}>
                      <PlacePeople crowd={AIRPORT_CROWD} />
                      <KerbTravellers />
                      <FlightBoards minute={airportMinute} />
                      <AirportWorld minute={airportMinute} hour={sceneHour} />
                      <AirportShell hour={sceneHour} />
                    </Suspense>
                  ) : null}
                  <DeskKiosks place={place} />
                  <LandlordPeople place={place} />
                  <HostAtHome key={arrivals} place={place} visitor={motion} />
                  <RoomTone motion={motion} />
                </>
              )}
              <PlayPresence motion={motion} projector={!inFlat} />
              <FilmSlot stage="airport" />
            </HouseScene>
          </DressLate.Provider>
        )}
        {inFlat && !carried ? (
          <>
            <ActionFeedback />
            {showcaseOn ? null : <DevicePanel game={game} />}
            {/* The object's own voice, under the interface's. */}
            <VerbSounds />
            {/* Nothing in the room is his to use while it is a scene. */}
            {showcaseOn ? null : <WorldTagLayer game={game} />}
            {/* How the room feels about what was just said or done, over the
              heads it happened to. `hud/ReactionLayer.tsx` says why. */}
            <ReactionLayer focusRef={focus} />
          </>
        ) : onTrain !== null && trainPhase !== null ? (
          <TrainRideHud
            label={onTrain.label}
            toName={onTrain.toName}
            phase={trainPhase}
            onSkip={useTrainRide.getState().skip}
          />
        ) : riding !== null ? (
          <CabinRideHud ticket={riding} />
        ) : away !== null ? (
          <CoastTripHud at={motion} />
        ) : (
          <PlaceTitle place={place} />
        )}
        <TripBeat />
        {/*
        Go: every way out of here and every place in town, behind one key
        at the end of the action bar. The building you are standing in, cut
        open, is a row in it — offered only inside Number 14.
      */}
        {/*
        In a car, the ways out and the counter pill are not drawn. A door
        you cannot take and a stall you cannot be served at are exactly the
        controls `docs/FEEL.md` §10 is about, and a player at the wheel
        wants the brake under their thumb instead. Lane W's drive cluster
        takes that corner while they are driving.
      */}
        {driving || carried || showcaseOn ? null : (
          <WayOut
            place={place}
            portals={walkThrough}
            extras={placed}
            block={levelOf(place) !== null}
            onTake={onTake}
          />
        )}
        <LiftPanel
          place={place}
          portals={liftPortals}
          below={Math.min(walkThrough.length, PILLS_SHOWN) + (levelOf(place) === null ? 0 : 1)}
          busy={crossing !== null || liftRiding}
          onTake={onTake}
        />
        <OvernightLiftRide
          onArrive={(portal) => {
            /* The ride was the wait; stepping out is a door's beat. */
            take({ ...portal, seconds: PORTAL_TIMING.door }, performance.now(), landingFor(portal));
          }}
        />
        {atCounter === null && !driving && !carried ? (
          <Live>
            {(clock) => <CounterPrompt venue={counter} clock={clock} onOpen={openCounter} />}
          </Live>
        ) : null}
        {ordering === null && !driving && !carried ? (
          <Live>
            {(clock) => <OrderPrompt slot={orderCounter} clock={clock} onOpen={setOrdering} />}
          </Live>
        ) : null}
        {inMend && !driving && !carried ? (
          <Suspense fallback={null}>
            <Live>
              {(clock, needs) => (
                <MendVisit
                  at={motion}
                  clock={clock}
                  needs={needs}
                  coinsMinor={coinsMinor}
                  game={game}
                />
              )}
            </Live>
          </Suspense>
        ) : null}
        {!driving && !carried ? (
          <Live>
            {(clock, needs) => (
              <ActivityDesk
                place={place}
                at={motion}
                clock={clock}
                needs={needs}
                coinsMinor={coinsMinor}
                game={game}
                characterId={characterId}
              />
            )}
          </Live>
        ) : null}
        {inAirport && !driving && !carried ? (
          <Suspense fallback={null}>
            <Live>
              {(clock) => <AirportVisit at={motion} clock={clock} coinsMinor={coinsMinor} />}
            </Live>
          </Suspense>
        ) : null}
        {inOvernight && !driving && !carried ? (
          <Suspense fallback={null}>
            <Live>
              {(clock) => (
                <OvernightVisit
                  place={place}
                  at={motion}
                  clock={clock}
                  coinsMinor={coinsMinor}
                  game={game}
                />
              )}
            </Live>
          </Suspense>
        ) : null}
        <Live>
          {(clock) => (
            <CounterPanel
              venue={atCounter}
              clock={clock}
              balanceMinor={coinsMinor}
              onClose={() => {
                setAtCounter(null);
              }}
              onBuy={onBuyHere}
            />
          )}
        </Live>
        <Live>
          {(clock) => (
            <OrderPanel
              slot={ordering}
              clock={clock}
              balanceMinor={coinsMinor}
              onClose={() => {
                setOrdering(null);
              }}
            />
          )}
        </Live>
        {/* On a train or a flight there is nowhere to walk. */}
        {showcaseOn || carried ? null : <Joystick onChange={input.setStick} />}
        {inFlat ? <ShowcaseOverlay room={interior} /> : null}
        <PlayNetBar selfAt={focus} />
        <ContextTheme />
        <StickFlag />
        {carried ? null : (
          <Suspense fallback={null}>
            <GuideCorner motion={motion} />
          </Suspense>
        )}
        {inFlat && !carried ? (
          <Hud game={game} {...(onSettings === undefined ? {} : { onSettings })} />
        ) : (
          <StreetHud />
        )}
        <GameApiProvider value={game}>{children}</GameApiProvider>
        <PlaceTransition />
        <StoryStage />
      </div>
    </PlayNet>
  );
}
