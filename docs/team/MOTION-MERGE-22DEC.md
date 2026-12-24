# Where t22-motion holds an earlier state of other lanes (22 December)

For the merge of `t22-motion` and `d21-upright` in one push. Motion's branch carries older commits of other lanes. In the files below, a lane has changed the file again since, and motion does not have that change.

**How to use it.** In a file listed under your lane, your version wins, except in files marked **both**: motion changed those itself as well, so keep both sides.

**How it was made.** From git, against base `ff6dd6d0f` and motion `828195414`: files changed by a lane's commits that motion holds, and changed again by commits it does not hold, where the two tips differ. Pictures and `docs/refs` are left out. A file can stand under two lanes, since lanes merged each other. It must be made again if motion takes in more work before the merge.

## HUD (d21-upright), at `cb1d884c1`: 68 files

**Both** (keep both sides):

- `apps/client/src/scene/camera/foregroundFade.ts`
- `apps/client/src/scene/clips/posedBody.testkit.ts`
- `docs/DECISIONS.md`
- `packages/content/src/interactions.ts`

The lane's version wins:

- `apps/client/src/comedy/ChoiceSheet.tsx`
- `apps/client/src/comedy/comedy.module.css`
- `apps/client/src/hud/ActionPrompt.tsx`
- `apps/client/src/hud/EmoteButton.tsx`
- `apps/client/src/hud/Hud.tsx`
- `apps/client/src/hud/OffscreenMarkers.tsx`
- `apps/client/src/hud/PairChips.tsx`
- `apps/client/src/hud/QuestCard.tsx`
- `apps/client/src/hud/SpeechLayer.tsx`
- `apps/client/src/hud/StatusChip.tsx`
- `apps/client/src/hud/StreetHud.tsx`
- `apps/client/src/hud/WayOut.tsx`
- `apps/client/src/hud/greetPrompt.module.css`
- `apps/client/src/hud/hud.module.css`
- `apps/client/src/hud/pairChips.module.css`
- `apps/client/src/hud/phone/Phone.tsx`
- `apps/client/src/hud/phone/PhoneKey.tsx`
- `apps/client/src/hud/phone/phone.module.css`
- `apps/client/src/hud/wayOut.module.css`
- `apps/client/src/input/useInput.ts`
- `apps/client/src/map/ui/CityMap.module.css`
- `apps/client/src/map/ui/CityMap.tsx`
- `apps/client/src/net/play/play.module.css`
- `apps/client/src/scene/CameraRig.tsx`
- `apps/client/src/scene/LocalPlayer.tsx`
- `apps/client/src/scene/camera/foregroundFade.test.ts`
- `apps/client/src/scene/camera/indoorArm.test.ts`
- `apps/client/src/scene/cameraFraming.test.ts`
- `apps/client/src/scene/cameraFraming.ts`
- `apps/client/src/scene/props/Prop.tsx`
- `apps/client/src/screens/FlatScreen.module.css`
- `apps/client/src/screens/journey/JourneySheet.tsx`
- `apps/client/src/screens/journey/journey.module.css`
- `apps/client/src/screens/pause/PauseSheet.tsx`
- `apps/client/src/story/missions/missions.module.css`
- `apps/client/src/styles/identity.css`
- `apps/client/src/styles/tokens.css`
- `apps/client/src/ui/CoachMark.module.css`
- `apps/client/src/ui/QuestCard.module.css`
- `apps/client/src/ui/QuestCard.tsx`
- `apps/client/src/ui/RadialMenu.module.css`
- `apps/client/src/ui/Sheet.module.css`
- `apps/client/src/ui/Sheet.tsx`
- `apps/client/src/ui/SheetHandle.module.css`
- `apps/client/src/ui/SpeechBubble.module.css`
- `apps/client/src/ui/gallery/Gallery.tsx`
- `apps/client/src/ui/index.ts`
- `docs/recommendations/upright.md`
- `docs/team/controls-report.md`
- `packages/content/src/camera.ts`
- `packages/content/src/copy.ts`
- `packages/content/src/worldTags.ts`
- `playwright.config.ts`
- `tests/e2e/comedy.spec.ts`
- `tests/e2e/controls-handover.spec.ts`
- `tests/e2e/doing-card.spec.ts`
- `tests/e2e/first-journey.spec.ts`
- `tests/e2e/lane6-help-admin-shots.spec.ts`
- `tests/e2e/laneY-expression.spec.ts`
- `tests/e2e/phone-together.spec.ts`
- `tests/e2e/rent-pay-in.spec.ts`
- `tests/e2e/streak.spec.ts`
- `tests/e2e/typing.spec.ts`
- `tools/dev/shoot-camera.ts`

## bodies (d21-bodies), at `6f1e32260`: 13 files

**Both** (keep both sides):

- `apps/client/src/scene/CharacterRig.tsx`
- `apps/client/src/scene/clips/posedBody.testkit.ts`
- `docs/DECISIONS.md`
- `packages/content/src/homes/glasshouse.ts`
- `packages/content/src/index.ts`
- `packages/sim/src/interact/rest.ts`

The lane's version wins:

- `apps/client/src/comedy/directed/bodiesApart.test.ts`
- `apps/client/src/dev/PassingSheet.tsx`
- `apps/client/src/film3/sets/FlatSet.tsx`
- `apps/client/src/scene/LocalPlayer.tsx`
- `apps/client/src/scene/studio/RaccoonStage.tsx`
- `docs/team/bodies-contract.md`
- `packages/sim/src/ai/crowd/crowd.ts`

## creation and kit (t22-design), at `7d0cb4314`: 23 files

**Both** (keep both sides):

- `apps/client/src/scene/clips/posedBody.testkit.ts`
- `docs/DECISIONS.md`
- `packages/content/src/index.ts`

The lane's version wins:

- `apps/client/src/kit/Choice.module.css`
- `apps/client/src/kit/Portrait.module.css`
- `apps/client/src/kit/Portrait.tsx`
- `apps/client/src/kit/RaccoonStage.module.css`
- `apps/client/src/kit/RaccoonStage.tsx`
- `apps/client/src/kit/Tabs.module.css`
- `apps/client/src/kit/Tabs.tsx`
- `apps/client/src/kit/gallery/KitGallery.tsx`
- `apps/client/src/scene/studio/RaccoonStage.tsx`
- `apps/client/src/screens/CreateCharacterScreen.module.css`
- `apps/client/src/screens/CreateCharacterScreen.tsx`
- `docs/design/SYSTEM.md`
- `packages/content/src/character/copy.ts`
- `packages/content/src/copy.ts`
- `packages/content/src/stage.ts`
- `tests/e2e/create-shots.spec.ts`
- `tests/e2e/hardening.spec.ts`
- `tools/design/cast-light.ts`
- `tools/design/cast-sheet.py`
- `tools/design/shoot-create.ts`

## camera (t22-controls), at `f77b7db7d`: 58 files

**Both** (keep both sides):

- `apps/client/src/scene/CharacterRig.tsx`
- `apps/client/src/scene/camera/foregroundFade.ts`
- `apps/client/src/scene/clips/posedBody.testkit.ts`
- `apps/client/src/scene/props/FurnitureModel.tsx`
- `docs/DECISIONS.md`
- `packages/content/src/interactions.ts`

The lane's version wins:

- `apps/client/src/comedy/ChoiceSheet.tsx`
- `apps/client/src/comedy/comedy.module.css`
- `apps/client/src/hud/ActionPrompt.tsx`
- `apps/client/src/hud/Hud.tsx`
- `apps/client/src/hud/OffscreenMarkers.tsx`
- `apps/client/src/hud/PairChips.tsx`
- `apps/client/src/hud/QuestCard.tsx`
- `apps/client/src/hud/SpeechLayer.tsx`
- `apps/client/src/hud/WayOut.tsx`
- `apps/client/src/hud/greetPrompt.module.css`
- `apps/client/src/hud/hud.module.css`
- `apps/client/src/hud/pairChips.module.css`
- `apps/client/src/hud/phone/Phone.tsx`
- `apps/client/src/hud/phone/PhoneKey.tsx`
- `apps/client/src/hud/phone/phone.module.css`
- `apps/client/src/hud/wayOut.module.css`
- `apps/client/src/input/useInput.ts`
- `apps/client/src/perf/stats.ts`
- `apps/client/src/scene/CameraRig.tsx`
- `apps/client/src/scene/LocalPlayer.tsx`
- `apps/client/src/scene/camera/foregroundFade.test.ts`
- `apps/client/src/scene/camera/indoorArm.test.ts`
- `apps/client/src/scene/camera/indoorArm.ts`
- `apps/client/src/scene/camera/wallFade.test.ts`
- `apps/client/src/scene/cameraFraming.test.ts`
- `apps/client/src/scene/cameraFraming.ts`
- `apps/client/src/scene/cameraLadder.test.ts`
- `apps/client/src/scene/cameraLadder.ts`
- `apps/client/src/scene/props/Prop.tsx`
- `apps/client/src/scene/props/wallMounts.ts`
- `apps/client/src/screens/pause/PauseSheet.tsx`
- `apps/client/src/ui/CoachMark.module.css`
- `apps/client/src/ui/Sheet.module.css`
- `apps/client/src/ui/Sheet.tsx`
- `apps/client/src/ui/SpeechBubble.module.css`
- `apps/client/src/world/life/Crowd.tsx`
- `apps/client/src/world/life/CrowdNear.tsx`
- `docs/recommendations/upright.md`
- `docs/team/camera-contract.md`
- `docs/team/controls-report.md`
- `packages/content/src/camera.ts`
- `packages/content/src/copy.ts`
- `packages/content/src/palette.ts`
- `packages/content/src/worldTags.ts`
- `tests/e2e/comedy.spec.ts`
- `tests/e2e/controls-handover.spec.ts`
- `tests/e2e/controls-rest.spec.ts`
- `tests/e2e/first-journey.spec.ts`
- `tests/e2e/phone-together.spec.ts`
- `tests/e2e/streak.spec.ts`
- `tests/e2e/typing.spec.ts`
- `tools/dev/shoot-camera.ts`

## world (t22-world), at `bee795569`: 21 files

**Both** (keep both sides):

- `apps/client/src/scene/clips/posedBody.testkit.ts`
- `apps/client/src/scene/props/FurnitureModel.tsx`
- `docs/DECISIONS.md`
- `packages/content/src/apartment/types.ts`
- `packages/content/src/furniture/models.ts`

The lane's version wins:

- `apps/client/src/dev/RoomPreview.tsx`
- `apps/client/src/scene/Apartment.tsx`
- `apps/client/src/scene/CameraRig.tsx`
- `apps/client/src/scene/HouseScene.tsx`
- `apps/client/src/scene/Surround.tsx`
- `apps/client/src/scene/props/Prop.tsx`
- `apps/client/src/scene/props/materials.ts`
- `apps/client/src/scene/props/registry.ts`
- `apps/client/src/scene/props/shapes.tsx`
- `apps/client/src/world/homes/preview/HomesPreview.tsx`
- `apps/client/src/world/venue/stands.ts`
- `docs/TODO.md`
- `docs/recommendations/t22-world.md`
- `packages/content/src/apartment/flat-3b.ts`
- `packages/content/src/palette.ts`
- `tools/world/measure-lane.ts`
