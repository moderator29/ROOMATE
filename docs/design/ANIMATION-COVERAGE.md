# Animation coverage

Owner: Lane 3. Every activity a character does in the game, the motion it
needs, whether that motion exists today, and how it is tested. Requests from
other lanes come through the coordinator and are added here before work
starts. Updated 14 December 2026.

**Rules.** The approved T-poses and models are never changed or squashed.
Clips come from the Meshy animation library on the existing rigs (Lane 3
only, each spend logged in `tools/meshy/runs.json` before it is made), or
are staged in code on top of an existing clip (as lying down is). A row is
**Tested** only when a test or a screenshot in the running game proves it.

**Status words.** Exists: the clip is in the shipped GLB. Staged: built in
code from existing clips and anchors. Stand-in: something plays, but it is
not the right motion. Missing: nothing yet.

## What the rigs carry today

The full tier (player and roommates, `tools/meshy/plan.ts` `FULL_ACTIONS`):
`idle` (Idle), `walk` (Casual_Walk), `run` (Run_02), `sit` (Chair_Sit_Idle_M),
`lie` (Sleep_Normally, a kneeling sleep), `scrub` (Scheming_Hand_Rub),
`reach` (Male_Bend_Over_Pick_Up), `stand-use` (open_door), `lean`
(Hand_on_Hip_Gesture), `eat` (Stand_and_Drink). The met tier (people a
player only meets) carries `idle`, `walk`, `lean`, `stand-use`.

## Home and daily life (Lane 3)

| Activity                      | Motion needed                            | Status today                                                      | Test                                                   |
| ----------------------------- | ---------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------ |
| Stand, idle                   | idle with life                           | Exists                                                            | Tested (`laneW-sitting.spec.ts` frames, many shots)    |
| Walk, run                     | walk, run                                | Exists                                                            | Tested (walk frame sequences in `docs/screens/`)       |
| Slow walk, brisk, jog, sprint | four more gaits, blended by ground speed | Missing (walk and run rescaled)                                   | Not started (movement item)                            |
| Sit on a chair, sofa, bench   | sit down, seated idle, stand up          | Exists + staged (`restFit.ts`: hips on the cushion at any height) | Tested (`restFit.test.ts`); e2e blocked by a HUD panel |
| Lie in bed, get up            | edge sit, lie flat on the back, rise     | Staged (`lieStage`: sit clip, then the body tipped flat)          | Tested (`lie-down.spec.ts`, fails on the old code)     |
| Sleep, any bed, NPCs too      | as above, starts lying if placed there   | Staged                                                            | Tested (`docs/screens/mend/03-in-bed-844x390.png`)     |
| Slippers on                   | bend, shoes off, slippers on, stand      | Staged (`footwearSwap.ts` on `reach`)                             | Unit tested; not yet seen in the running game          |
| Bend and pick up              | reach down                               | Exists (`reach`)                                                  | Not tested on its own                                  |
| Carry                         | arms holding a box or bag while walking  | Missing                                                           | Not started                                            |
| Phone in hand                 | look at a phone, thumb, pocket it        | Missing (Lane 4 exposes the hook)                                 | Not started                                            |
| Laptop, desk work             | seated typing                            | Stand-in (`sit`)                                                  | Not started                                            |
| Watch TV                      | seated, head to the screen               | Stand-in (`sit`)                                                  | Not started                                            |
| Cook                          | stir, chop at a counter                  | Stand-in (`stand-use`)                                            | Not started                                            |
| Clean, wash up                | wipe, scrub at a sink                    | Stand-in (`scrub` is a hand rub)                                  | Not started                                            |
| Eat, drink                    | hand to mouth, standing and seated       | Exists standing (`eat`); seated missing                           | Not started                                            |
| Open a door                   | push or pull a handle                    | Exists (`stand-use` is open_door)                                 | Not tested on its own                                  |
| Greet, wave                   | wave, nod                                | Missing                                                           | Not started                                            |
| React to rain                 | hunch, hand over the head                | Missing (Lane 6/2 expose the weather state)                       | Not started                                            |
| Look at a target              | head and eyes turn to a person or thing  | Missing (code: head bone aim)                                     | Not started                                            |
| Personality reactions         | laugh, shrug, sulk, cheer                | Missing                                                           | Not started                                            |

## Vehicles (Lane 3 for the raccoon, Lane 30 for the vehicle and its anchors)

Anchors needed from Lane 30's vehicle data (asked of the coordinator, 14 December):
a stand point and facing outside each door, the door hinge side, the seat's
hip point and facing, the steering wheel centre and its radius, foot pedals;
for two wheels the saddle hip point, both handlebar grips, both foot pegs
and the lean axis.

| Activity                        | Motion needed                                  | Status today | Test        |
| ------------------------------- | ---------------------------------------------- | ------------ | ----------- |
| Get into a car                  | walk to the door, open, step in, sit, close    | Missing      | Not started |
| Drive                           | seated, hands on the wheel, wheel turn follows | Missing      | Not started |
| Get out of a car                | open, step out, close                          | Missing      | Not started |
| Passenger, taxi                 | seated, hands in lap                           | Missing      | Not started |
| Mount and dismount a motorcycle | leg over, settle, reverse                      | Missing      | Not started |
| Ride a motorcycle               | crouched sport or upright cruiser, lean        | Missing      | Not started |
| Ride a scooter                  | upright seated, feet on the board, lean        | Missing      | Not started |

## Recreation and the gym (Lane 18, through the coordinator)

| Activity                     | Motion needed                   | Status today | Test        |
| ---------------------------- | ------------------------------- | ------------ | ----------- |
| Treadmill                    | jog in place on the belt        | Missing      | Not started |
| Bench press                  | lie on the bench, press the bar | Missing      | Not started |
| Barbell                      | squat or deadlift               | Missing      | Not started |
| Exercise bike                | seated pedalling                | Missing      | Not started |
| Mat work                     | stretch, sit-ups, push-ups      | Missing      | Not started |
| Football, basketball, tennis | kick, dribble and shoot, swing  | Missing      | Not started |
| Swimming                     | swim stroke, tread water        | Missing      | Not started |
| Bowling, arcade              | bowl, stand at a cabinet        | Missing      | Not started |
| Parachuting                  | freefall, canopy hang, landing  | Missing      | Not started |

## Nightlife (Lane 13, through the coordinator)

Queued after the vehicle poses, 14 December.

| Activity               | Motion needed                         | Status today           | Test        |
| ---------------------- | ------------------------------------- | ---------------------- | ----------- |
| Dance on the floor     | three or more loops, mixed in a crowd | Missing                | Not started |
| DJ at the booth        | hands on the decks, nod               | Missing                | Not started |
| Lean at the bar, drink | bar lean, drink                       | Exists (`lean`, `eat`) | Not started |
| Queue at the door      | idle shuffle                          | Exists (`idle`)        | Not started |

## Pedestrians and the city (Lane 17, through the coordinator)

| Activity                  | Motion needed           | Status today               | Test        |
| ------------------------- | ----------------------- | -------------------------- | ----------- |
| Walk with purpose, stroll | walk at two paces       | Exists (`walk`, rescaled)  | Lane 17     |
| Wait at a stop            | idle, check phone       | Idle exists; phone missing | Not started |
| Talk in a group           | gesture, nod            | Missing                    | Not started |
| Deliver, carry a parcel   | carry walk              | Missing                    | Not started |
| Walk a dog on a lead      | arm forward on the lead | Missing                    | Not started |

## Work clips (Lane 22, `CAST-AT-WORK.md` §11, requested 14 December)

All **Missing** today, each with a stand-in from the ten clips until it lands:
`type`, `serve`, `carry`, `shovel`, `operate`, `guard`, `call`, `present`,
`perform`, `read-meter`, `cook`, `stack`, `hand-out`, `film`, `broadcast`,
`coach`, `sweep`, `inspect`, `trade`, `write`, `study`, `rest`. Seated ones
(`type`, `write`, `study`, `operate` at a desk, `rest`) also need sit anchors
on work seats, which use the same `restAt` anchors and `fitRestFrame` as a
chair at home.

## Who does what (Lane 3 and Lane 32, W-08)

- **Lane 3:** the rig side. Sit and lie anchors (the lie fix is done for
  every bed and every NPC placed on one), the staged poses (vehicles, bench,
  saddle), breathing and the bed cover, the camera, the six speeds, and
  every Meshy spend (the only lane that may). Also the crowd level of
  detail Lane 23 asked for: about 10.5k triangles and 2K textures per
  raccoon is too much on a busy street, so distant raccoons get a decimated
  mesh and 1K textures through `tools/meshy/optimise-glb.ts`, near ones keep
  the full model.
- **Lane 32:** clip sourcing and retargeting. The gym, pool and parachute
  clips (Lane 18, `ACTIVITIES.md` §5 and §8), the 22 work clips above, the
  dance and DJ clips (Lane 13): find each in the Meshy library or a CC0
  set, check it on our rig, and hand Lane 3 a priced batch list. Lane 3
  logs and runs the Meshy spend; Lane 32 wires each landed clip to its
  `AnimHint` and proves it with a frame sequence.

## Source plan for every missing clip

The founder, 14 December: _"the animations and high quality I want you to
use the best of best"_. Lane 32 (W-08) works the missing clips with Lane 3.

**Our rig.** Every raccoon is rigged by Meshy on the Mixamo skeleton
template (`skeleton_template: mixamo`, DECISIONS 5 December), so any clip
authored on that bone naming retargets by name, with no remapping, and a
humanoid clip on another rig retargets through a bone map. Raccoon
proportions (short legs, big head) are why every imported clip is checked
in the running game for foot slide, hands through the body and feet
through the floor before it is called done.

**Sources, in order of preference.**

1. **The Meshy animation library on our own rigs** (Lane 3 only). Already
   proven on these exact models; 3 credits per clip per character
   (`DECISIONS.md`, 5 December). Balance checked 14 December with the free
   call: **1803 credits**. Every batch is written to `tools/meshy/runs.json`
   with its reason before the call that spends it.
2. **CC0 humanoid animation libraries, retargeted** — candidates to check,
   licence read on the download page before anything is downloaded and
   logged in `ASSETS.csv` (CLAUDE.md §12): Quaternius's animation library
   and Kenney's character animations. Used where they have a motion Meshy
   does not, or a better one.
3. **Staged in code** from existing clips plus anchors, as lying down is:
   right for poses that are mostly about where the body is (seated in a
   car, on a bench press, on a bike saddle) with a held clip and bone
   offsets.
4. **Paid libraries** only as a shortlist with price and licence for the
   founder's word (BUILD-FLOW money rule). None proposed yet.

| Missing clip                                    | First source                                  | Fallback                                              | Characters               |
| ----------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- | ------------------------ |
| Slow walk, brisk walk, jog, sprint              | Meshy gait clips                              | CC0 locomotion set                                    | full tier, met tier walk |
| Carry                                           | Meshy carry walk                              | staged: arms held on walk                             | full tier, crowd workers |
| Phone in hand, texting                          | Meshy phone idle and walk                     | CC0                                                   | full tier, crowd         |
| Typing at a desk, laptop                        | Meshy seated typing                           | staged on `sit`                                       | full tier                |
| Cooking (stir, chop)                            | Meshy                                         | CC0                                                   | full tier, cooks         |
| Wiping, washing up                              | Meshy                                         | CC0                                                   | full tier, caretaker     |
| Seated eating and drinking                      | Meshy                                         | staged: `eat` arms on `sit`                           | full tier, diners        |
| Wave, nod, greet                                | Meshy                                         | CC0                                                   | everyone                 |
| Rain hunch                                      | Meshy                                         | staged: head and arm bones                            | everyone                 |
| Laugh, shrug, sulk, cheer                       | Meshy emote clips                             | CC0                                                   | full tier                |
| Car entry and exit                              | Meshy (if the library has it)                 | staged from walk, `reach`, `sit` on Lane 30's anchors | full tier                |
| Seated driving, hands on the wheel              | staged: `sit` with arm IK to the wheel anchor | Meshy driving clip                                    | full tier, taxi drivers  |
| Motorcycle and scooter mount, ride, lean        | staged: saddle anchor, grip IK, body lean     | CC0 riding clip                                       | full tier, riders        |
| Treadmill, bike, bench, barbell, mat            | Meshy fitness clips                           | CC0; staged for the bench                             | full tier, gym crowd     |
| Football, basketball, tennis, swimming, bowling | Meshy sports clips                            | CC0                                                   | full tier                |
| Parachute (freefall, canopy, landing)           | CC0 or Meshy fall and land clips              | staged: held pose, sway                               | full tier                |
| Dancing (three or more loops), DJ               | Meshy dance clips                             | CC0                                                   | full tier, club crowd    |
| Dog on a lead (the walker's arm)                | staged: arm forward on `walk`                 | —                                                     | crowd                    |

**Cost estimate before any spend.** A full-tier character gaining 20 clips
is 60 credits; doing that for the four household raccoons is 240, and for
the 20 cast GLBs 1200. So the first batch is the household four plus the
crowd's commonest look, about 300 credits, and the cast follows only for
the clips each role plays (a cook needs cooking, not parachuting).

## Order of work

1. Six speeds (movement item), with the gait blend measured against ground
   speed so feet do not slide.
2. Vehicle poses: car door, seated driving, motorcycle and scooter mount and
   ride. Needs the anchors above.
3. Dance clips for Lane 13.
4. Gym poses for Lane 18.
5. Daily-life gaps: carry, phone in hand, cook, clean, greet, rain, look-at.

Each batch is priced in Meshy credits and logged before it is spent.
