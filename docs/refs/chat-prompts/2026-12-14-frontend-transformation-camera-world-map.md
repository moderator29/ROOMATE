# 14 December 2026, evening: frontend transformation, camera, living world, map

The founder's message, kept word for word. No images came with it in this message; it refers to the screenshots and recordings sent earlier (docs/refs/benchmark/2026-12-14/).

---

One thing big prompt here what you do is substitute related works to other agents that's have similar work and free 2 agents for this new work okay ? This is a very big industry standard fronted upgrade etc for this... also all our characters should have a place of what they do work you get like a hospital lady character is in hospital a boss/ landlord should not only be a landlord you get can be other things the crypto bros should have you know all the crypto stuffs in his house setup etc stuffs like that you get me ? And he can also do real works build construction sites 🏗️ with characters that would fit there and more others stuffs like court that a layer is in there you get a character  would be done just be building and when done tell me back in chat all characters you need to have real customs like other have that's you put the wrong ones there so we can then design for those ones too I want this to feel creative and relative and flow well the looks and industry standard change the color the looks of house upgrade it all to the new scopes the vibes the chairs flowers tables. Tv etc new upgrade wife flow the demarcation to room should be wall big wall not stuffs like this many many things more high gen flow industry standard the messages should be upgrade high end should have inbox and direct msg one built is direct msg no inbox for each users to then click that enter our chat you get me ? And also a option to invite people to a group and it would be in chat option to send msg there think of many many things upgrades flows more things tvs in hospital should be on functioning looks clean high  gen many many little things needed to get right well okay ?!!!! You get me 
Digest this deep and get to work!!!! And read it all line to line I repeat line to line okay ?!

ROOMATE — COMPLETE CAMERA, PLAYER MOVEMENT, MOBILE CONTROLS & GAMEPLAY FREEDOM SYSTEM

CRITICAL: THIS IS A FOUNDATIONAL GAMEPLAY UPGRADE, NOT A SMALL UI IMPROVEMENT

I want you to treat this as one of the most important systems in ROOMATE.

The camera, character movement and controls determine how players experience absolutely everything in the game. Whether they are walking around their home, exploring a forest, visiting a shopping centre, driving a vehicle, attending an event, visiting a friend or exploring a new neighbourhood, they must feel completely comfortable controlling their experience.

I do not want players fighting the camera, struggling with oversized buttons, becoming trapped behind objects, or feeling restricted to one viewing angle.

I want a premium, modern, highly responsive gameplay experience that feels carefully designed for mobile gaming while also working beautifully on tablets and desktop.

THE PLAYER MUST FEEL IN CONTROL OF THE WORLD, NOT CONTROLLED BY THE GAME’S LIMITATIONS.

Read every section carefully. Inspect the existing implementation before making changes. Preserve working systems, identify technical limitations and create a proper implementation plan.

Do not just describe the improvements. Implement, run, test, inspect and refine them.

⸻

1. BUILD A COMPLETE MULTI-MODE CAMERA SYSTEM

ROOMATE should support different ways of experiencing the same world.

Do not treat these as decorative camera presets. Each mode must be properly implemented, usable and connected to character movement, interaction, buildings and vehicles.

1.1 First-person eye-view camera

This is extremely important.

I want a proper first-person experience where the playable character is hidden from the player’s view, but the camera behaves as though the player is looking through the character’s actual eyes.

Requirements:

* Hide the playable character’s visible body and head in first-person mode without disabling the character’s underlying movement, collision or interaction systems.
* Position the camera naturally at the character’s eye level.
* Allow players to look left, right, up and down.
* Allow natural movement in the direction the player is looking.
* Make camera rotation smooth and responsive.
* Support looking around without unnecessarily rotating the character’s entire body.
* When the player moves, the camera should remain physically connected to the character.
* Use subtle movement feedback without excessive camera bobbing.
* Avoid motion sickness through comfortable defaults and configurable settings.
* Prevent the camera from entering walls, furniture, ceilings and other geometry.
* Handle doorways, stairs, corridors and narrow spaces correctly.
* Provide appropriate first-person interaction positioning.

When the character performs an interaction, the camera should behave intelligently.

For example:

* Looking at a television should allow the player to interact with it.
* Approaching a door should allow the player to open it.
* Approaching a shop counter should allow the player to use the service.
* Entering a vehicle should transition into an appropriate vehicle viewpoint.
* Sitting down should move the camera into a suitable seated position where supported.

Do not allow first-person mode to become a floating camera detached from the playable character.

1.2 Third-person follow camera

This should be one of the main ways players experience ROOMATE.

The playable raccoon should be visible from behind, with a camera positioned at a comfortable distance and elevation.

Requirements:

* Follow the character smoothly.
* Allow free horizontal camera rotation around the character.
* Allow vertical camera angle adjustment.
* Allow zooming closer and farther away.
* Keep the character properly framed.
* Make movement direction respond naturally to camera orientation.
* Support walking, jogging and sprinting without camera instability.
* Prevent camera snapping during turns.
* Avoid clipping into buildings, walls, trees, furniture and vehicles.
* Maintain appropriate positioning in narrow environments.
* Provide smooth transitions when entering or leaving buildings.

The camera should make it enjoyable to watch the character move.

Pay particular attention to the character’s original ROOMATE proportions, tail movement, body orientation and animations.

1.3 Overhead and high-altitude camera

I want a genuinely useful overhead camera.

Players should be able to move from a close character view to a high view of their surroundings.

Examples:

* See the entire room.
* See the complete house.
* See the property, garden and driveway.
* See neighbouring buildings.
* See a parking area.
* See an entire street.
* See a larger neighbourhood.
* See a district from above.

The camera must preserve the depth and appearance of the 3D environment.

Allow players to:

* Zoom in and out smoothly.
* Adjust the camera angle.
* Rotate the view.
* Pan around the accessible area.
* Return to their character.
* Select a comfortable overhead height.

Do not make the overhead camera a separate static map pretending to be gameplay. It should be a genuine view of the actual world.

1.4 Free-look and orbit camera

Create a proper free-look camera.

Players should be able to inspect their surroundings and enjoy different viewing angles.

Where appropriate, support:

* Orbiting around the player.
* Orbiting around a selected object.
* Inspecting a house from different angles.
* Looking around vehicles.
* Viewing furniture and interiors.
* Moving the camera independently within safe, defined boundaries.
* Resetting the camera to the player.
* Returning to normal gameplay.

The system should understand where free camera movement is permitted and where it should remain attached to the player.

1.5 Camera mode switching

Create a clean camera selection experience.

Players should not need to open complicated menus every time they want to change their view.

Make switching between first-person, third-person, overhead and free-look straightforward.

Transitions must preserve:

* Character position.
* Character movement state.
* Current activity where appropriate.
* Interaction state.
* Camera orientation where useful.
* Vehicle state.

Never allow switching modes to teleport the player, interrupt an important interaction or cause the camera to appear in the wrong location.

⸻

2. MAKE CAMERA MOVEMENT FEEL NATURAL AND INTELLIGENT

A technically functional camera is not enough.

The camera needs to understand the environment.

Indoor behaviour

When entering a house, apartment, shop or other building:

* Prevent the camera from clipping through walls.
* Adjust distance when the room is small.
* Avoid ceiling obstructions.
* Handle multiple floors.
* Support stairs and lifts.
* Maintain visibility of the playable character where possible.
* Handle narrow corridors.
* Avoid awkward camera positioning around furniture.

Outdoor behaviour

When exploring outdoors:

* Avoid trees and vegetation blocking the player unnecessarily.
* Handle fences, buildings and vehicles.
* Maintain useful viewing distances.
* Allow wide landscape views.
* Prevent sudden camera jumps when moving through crowded spaces.

Camera collision and occlusion

Implement a proper collision and visibility strategy.

If an object obstructs the camera, the system should intelligently adjust the camera distance, angle or visibility rather than allowing it to become trapped.

Where appropriate, temporarily fade obstructing objects without making the environment look broken.

Do not allow players to see through buildings or access impossible camera positions that reveal unfinished geometry.

Camera comfort

Provide configurable settings:

* Camera sensitivity.
* Horizontal and vertical sensitivity.
* Inverted vertical movement.
* Camera smoothing.
* Camera follow distance.
* Camera field of view where supported.
* Camera shake reduction.
* Reduced camera motion option.

Use comfortable defaults.

⸻

3. CHARACTER MOVEMENT — GIVE PLAYERS REAL CONTROL

Movement must feel responsive, natural and enjoyable.

I want distinct speeds, not one fixed movement speed.

Provide:

1. Slow walking.
2. Normal walking.
3. Brisk walking.
4. Jogging.
5. Fast running / sprinting.

Players should be able to control how fast they move.

Movement implementation

* Smooth acceleration.
* Smooth deceleration.
* Responsive directional movement.
* Natural turning.
* Proper stopping.
* Appropriate movement animations.
* Correct animation blending between speeds.
* Ground detection.
* Slope handling.
* Stair navigation.
* Doorway navigation.
* Collision handling.
* Appropriate movement behaviour indoors and outdoors.

The character must not slide, float, teleport or become stuck.

Preserve the existing raccoon movement and animation systems where they work. Improve them instead of unnecessarily replacing them.

Sprinting

Add a clear, accessible sprint control.

Players should be able to run quickly when they want to travel longer distances.

Do not make sprinting difficult to activate or require complicated combinations.

Where stamina is implemented, make it understandable and balanced. Do not introduce unnecessary restrictions that make ordinary exploration frustrating.

Movement testing

Test all speeds in:

* Small rooms.
* Large houses.
* Corridors.
* Stairs.
* Gardens.
* Streets.
* Shops.
* Forests.
* Beaches.
* Parks.
* Parking areas.
* Crowded environments.
* Vehicle entrances.

A movement system is not complete until it works in real gameplay environments.

⸻

4. MOBILE CONTROLS — DESIGN FOR THE PLAYER’S HANDS

This is a major priority.

ROOMATE must be easy and enjoyable to play on a mobile touchscreen.

Do not simply take a desktop control layout and shrink it.

Design a proper mobile control experience.

4.1 Movement joystick

Create a refined virtual joystick.

It must be:

* Compact.
* Visually clean.
* Easy to reach.
* Responsive.
* Smooth.
* Comfortable for different hand sizes.
* Customisable where practical.

The joystick should respond accurately to directional input.

Avoid unnecessarily large circles occupying a significant portion of the screen.

4.2 Camera touch controls

Players should be able to control camera movement naturally using touchscreen gestures.

Consider:

* Dragging to rotate the camera.
* Pinching to zoom.
* Appropriate camera sensitivity.
* Clear separation between movement input and camera input.
* Sensible gesture handling.
* No accidental camera rotation while pressing other controls.

These gestures must be carefully tested on actual touch devices.

4.3 Action buttons

Create a compact contextual action system.

Instead of displaying every possible action permanently, show relevant actions when the player approaches an object, character or activity.

Examples:

* Open.
* Sit.
* Sleep.
* Interact.
* Talk.
* Enter vehicle.
* Exit vehicle.
* Shop.
* Pick up.
* Use.
* Inspect.

Make these actions easy to understand and use.

Do not cover the character or the main gameplay view with unnecessary buttons.

4.4 Expandable secondary controls

Secondary actions should be accessible through compact, intelligently organised controls.

For example:

* Camera settings.
* Character actions.
* Emotes.
* Inventory.
* Social interactions.
* Additional gameplay actions.

Use expandable menus where appropriate.

Do not bury important controls in complicated navigation.

4.5 Customisable mobile layout

Where technically practical, allow players to customise:

* Joystick position.
* Action-button position.
* Button size.
* Camera sensitivity.
* Control opacity.
* HUD visibility.

Provide a reset-to-default option.

The default configuration must already be excellent.

⸻

5. COMPLETE HUD AND INTERFACE REFINEMENT

Review the entire in-game interface.

The objective is not to remove useful information. It is to present it more intelligently.

Design principles

* Smaller, sharper controls.
* Cleaner containers.
* More refined spacing.
* Consistent iconography.
* Clear text hierarchy.
* Subtle depth.
* Carefully selected colours.
* Smooth transitions.
* Compact information presentation.
* Consistent interaction states.

Avoid oversized buttons, unnecessarily large cards and excessive whitespace.

The game world should remain visible.

HUD priorities

Keep only genuinely useful information visible during normal gameplay.

Secondary information should be available when needed.

Review:

* Player status.
* Mood.
* Wallet.
* Notifications.
* Navigation.
* Phone.
* Map.
* Inventory.
* Interaction prompts.
* Activity information.
* Camera controls.

Every component must have a reason to occupy screen space.

Device responsiveness

Inspect and test:

* Small mobile screens.
* Large mobile screens.
* Tablets.
* Desktop browser windows.

The interface should adapt to screen size, orientation and available gameplay space.

Do not allow important buttons to become inaccessible around device safe areas, notches or operating-system overlays.

⸻

6. ACCESSIBILITY AND PLAYER COMFORT

A premium game should accommodate different playing preferences.

Add sensible options for:

* Reduced camera motion.
* Camera sensitivity.
* Inverted camera controls.
* Adjustable control size.
* Adjustable interface opacity.
* Optional simplified HUD.
* Clear interaction indicators.
* Readable text.
* Audio and visual feedback settings.

Avoid excessive screen movement, flashing or distracting effects.

Make the game comfortable for long sessions.

⸻

7. INTEGRATION WITH THE REST OF ROOMATE

The camera and controls must work with the entire game.

They cannot be developed as isolated systems.

Integrate with:

* Character creation and character rigs.
* Character movement.
* Character animations.
* Interactions.
* Furniture.
* Buildings and interiors.
* Stairs and lifts.
* Vehicles.
* Driving.
* Swimming where implemented.
* Recreation.
* Social interactions.
* First-person and third-person activities.
* Map navigation.
* Mobile HUD.

For example:

A player walking into their house should be able to move around naturally, rotate the camera, switch to first-person, inspect the kitchen, interact with a television, return to third-person and continue moving without losing their position.

Another player should be able to zoom out and inspect the entire property.

These are connected gameplay experiences, not separate demonstrations.

⸻

8. PERFORMANCE AND TECHNICAL QUALITY

Profile the camera and control systems on the actual supported devices.

Optimise:

* Input responsiveness.
* Camera calculations.
* Collision checks.
* Occlusion.
* Rendering.
* Animation updates.
* Mobile performance.
* Memory usage.
* Frame stability.

Do not introduce a camera system that performs beautifully on desktop but becomes unusable on mobile.

Use sensible performance budgets and test with populated environments.

⸻

9. MANDATORY SELF-TESTING AND QUALITY ASSURANCE

You must inspect your own implementation.

For each development cycle:

1. Run the game.
2. Test actual character movement.
3. Test each camera mode.
4. Test camera transitions.
5. Test mobile touch controls.
6. Test different screen sizes.
7. Record gameplay.
8. Capture screenshots.
9. Review the recordings and screenshots yourselves.
10. Identify awkward movement, bad framing, clipping, poor spacing, oversized controls and broken interactions.
11. Fix the issues.
12. Repeat the test.

Do not wait for the founder to identify every problem.

The recordings and screenshots are your own development inspection tools.

Update the project roadmap continuously with accurate statuses and evidence.

Use these statuses:

* Not started.
* In progress.
* Blocked.
* Implemented.
* Tested.
* Needs improvement.

Never mark a feature as tested simply because it compiles.

⸻

10. ACCEPTANCE CRITERIA

This system is only ready when:

* First-person mode works properly.
* Third-person mode works properly.
* Overhead mode works properly.
* Free-look/orbit mode works properly.
* Camera transitions are smooth.
* Camera collision is handled.
* Zoom and rotation work.
* Character movement has distinct controllable speeds.
* Running and walking feel natural.
* Mobile joystick works.
* Touch camera controls work.
* Contextual actions work.
* Buttons are compact and comfortable.
* HUD does not unnecessarily obstruct gameplay.
* Responsive layouts work across supported devices.
* The system works indoors and outdoors.
* The camera works with vehicles and interactions.
* Performance is measured and acceptable.
* Actual gameplay recordings have been reviewed.
* Identified problems have been corrected.

FINAL PRINCIPLE: THE PLAYER SHOULD BE ABLE TO CHOOSE HOW THEY EXPERIENCE ROOMATE, HOW THEY MOVE THROUGH IT, HOW THEY LOOK AROUND AND HOW THEY INTERACT WITH THE WORLD.

Do not compromise this system with a rushed implementation. It is foundational to the entire game.

ROOMATE — LIVING WORLD, ENVIRONMENTAL ATMOSPHERE, FORESTS, WILDLIFE, AUDIO & DESTINATION PERSONALITY

THE OBJECTIVE: MAKE EVERY LOCATION FEEL LIKE A REAL PLACE

I want to take ROOMATE’s environments to a much higher level.

A world is not impressive simply because it contains buildings, roads, trees and objects.

What makes a world memorable is the feeling it gives players when they enter it.

A forest should feel like a forest. A busy shopping street should feel like a busy shopping street. A residential neighbourhood should feel inhabited. A beach should feel relaxing and alive. A home should feel personal. A restaurant should feel like somewhere people genuinely visit.

I want ROOMATE to have this level of environmental identity and atmosphere.

The world should feel beautiful, immersive, detailed, believable and enjoyable to explore.

DO NOT BUILD EMPTY SCENERY. BUILD PLACES THAT HAVE A REASON TO EXIST AND A REASON FOR PLAYERS TO VISIT.

Study the supplied Vatar/Lagos Life screenshots and recordings as references for the breadth of the world and how different spaces connect. Do not copy their art, branding, assets or layouts.

ROOMATE should have its own original, more refined and international identity.

⸻

1. BUILD A WORLD WITH DISTINCT ENVIRONMENTAL IDENTITIES

Every district, neighbourhood and destination should have a recognisable visual identity.

Do not use the same arrangement of buildings, trees, roads, furniture and decorations everywhere.

Each place should have its own:

* Architecture.
* Landscaping.
* Lighting.
* Colour palette.
* Street furniture.
* Ambient sound.
* Population.
* Activities.
* Environmental details.
* Time-of-day atmosphere.
* Social behaviour.

The player should be able to recognise where they are simply by experiencing the environment.

Residential neighbourhoods

Create residential areas that feel comfortable, attractive and lived in.

Include:

* Different house designs.
* Modern bungalows.
* Duplexes.
* Family homes.
* Larger luxury homes.
* Gardens.
* Driveways.
* Garages.
* Fences.
* Front entrances.
* Streetlights.
* Trees.
* Hedges.
* Neighbourhood roads.
* Pedestrian routes.
* Parking areas.
* Outdoor furniture.
* Visible everyday activity.

Houses should not look like identical buildings repeatedly placed along a road.

Vary the architectural details, landscaping, entrances, rooflines, windows and outdoor arrangements.

Commercial districts

Shopping and business districts should feel different from residential streets.

Include:

* Retail buildings.
* Restaurants.
* Cafes.
* Supermarkets.
* Markets.
* Offices.
* Service businesses.
* Parking areas.
* Pedestrian spaces.
* Signage.
* Street furniture.
* Delivery activity.
* Customers.
* Workers.
* Vendors.

Give businesses individual identities rather than using the same building repeatedly with different labels.

Public spaces

Create attractive, functional community environments:

* Public squares.
* Parks.
* Gardens.
* Recreation centres.
* Sports facilities.
* Community centres.
* Outdoor event spaces.
* Walking routes.
* Waterfront locations.

Every destination should have meaningful interactions and activities.

⸻

2. FORESTS — BUILD BEAUTIFUL, SUBSTANTIAL NATURAL ENVIRONMENTS

I particularly want ROOMATE to have high-quality forests.

Not a few trees scattered over a green floor.

I want proper, beautiful forest environments that players genuinely enjoy exploring.

Forest design

Create forests with:

* Tall trees of different species and silhouettes.
* Medium-sized trees.
* Smaller trees.
* Dense vegetation.
* Natural clearings.
* Shrubs.
* Ferns.
* Grass.
* Bushes.
* Rocks.
* Fallen branches.
* Tree roots.
* Natural ground variation.
* Forest paths.
* Wooden bridges where appropriate.
* Small streams.
* Water features.
* Natural resting spots.

Arrange vegetation deliberately.

Avoid random scattering, repetitive spacing and obvious duplicated tree patterns.

Create different forest densities, open areas and narrow trails.

Forest atmosphere

The environment should change with the time of day.

During the morning:

* Soft daylight.
* Gentle environmental ambience.
* Birds and wildlife.
* Morning mist where appropriate.
* A peaceful atmosphere.

During the afternoon:

* Brighter sunlight.
* More visible environmental activity.
* Moving shadows.
* Natural outdoor ambience.

During sunset:

* Warmer light.
* Longer shadows.
* A different environmental mood.
* Appropriate wildlife and sound transitions.

At night:

* Reduced visibility.
* Natural darkness.
* Moonlight where appropriate.
* Subtle environmental lighting.
* Night insects and other suitable wildlife sounds.

Do not simply change the colour of the sky. Make lighting and environmental behaviour respond coherently.

Forest activities

A forest should have reasons for players to explore it.

Create activities such as:

* Walking trails.
* Nature exploration.
* Wildlife watching.
* Photography.
* Picnic locations.
* Outdoor relaxation.
* Collectible discoveries.
* Nature challenges.
* Guided exploration.
* Camping where appropriate.
* Outdoor recreation.

Make these real gameplay activities with proper interactions and rewards where suitable.

⸻

3. WILDLIFE AND SMALL ANIMAL LIFE

Add believable wildlife throughout appropriate environments.

The world should not feel like humans and raccoons are the only forms of life.

Examples include:

* Birds.
* Butterflies.
* Squirrels.
* Rabbits.
* Cats.
* Dogs.
* Ducks.
* Other suitable small animals.

Do not place every animal everywhere.

Choose species appropriate to each environment.

Wildlife behaviour

Animals should have actual behaviour:

* Walking.
* Running.
* Resting.
* Eating.
* Exploring.
* Looking around.
* Reacting to sounds.
* Moving away from players where appropriate.
* Interacting with suitable environmental objects.
* Returning to natural routines.

Birds should not all remain permanently on the same branch.

Small animals should not simply stand in place as decorative models.

Use believable movement, animation and navigation.

Wildlife interactions

Where appropriate, allow players to:

* Observe animals.
* Approach them carefully.
* Feed suitable animals using appropriate food.
* Take photographs.
* Discover wildlife locations.
* Learn about species through optional game information.
* Experience small environmental events.

Interactions must respect sensible animal behaviour.

Do not force every animal to become a pet or allow every animal to be picked up.

Performance

Use efficient animation, visibility management and population limits.

A forest should feel alive without overwhelming mobile performance.

⸻

4. TREES, PLANTS AND LANDSCAPING MUST FEEL NATURAL

Treat landscaping as an important part of world design.

Create a varied collection of:

* Large shade trees.
* Decorative trees.
* Palm trees.
* Flowering trees.
* Small garden trees.
* Hedges.
* Flower beds.
* Decorative plants.
* Bushes.
* Grass varieties.
* Potted plants.
* Garden borders.
* Natural ground cover.

Use these deliberately across different locations.

Important visual requirements

* Correct scale.
* Natural proportions.
* Consistent art direction.
* Good placement.
* Attractive silhouettes.
* Appropriate lighting.
* Natural shadowing.
* Avoid repeated identical arrangements.
* Avoid trees floating above the ground.
* Avoid objects intersecting buildings or roads.

The environment should look designed by a professional environment artist.

⸻

5. WEATHER AND ENVIRONMENTAL CONDITIONS

Weather must influence the feeling and behaviour of the world.

Implement a coherent environmental system rather than isolated visual effects.

Where supported by the world design, include:

* Sunny weather.
* Cloudy weather.
* Rain.
* Heavy rain.
* Fog.
* Wind.
* Thunderstorms where appropriate.
* Seasonal changes.
* Snow in suitable regions.

Rain

When it rains:

* Rain should be visible.
* Outdoor ambience should change.
* Surfaces should become wet.
* Roads should reflect light appropriately.
* Puddles should appear where suitable.
* Characters should react to rain.
* NPC behaviour should change where appropriate.
* Indoor spaces should sound different from outdoor spaces.

Wind

Where appropriate:

* Tree leaves should move.
* Grass and vegetation should react.
* Outdoor objects should respond subtly.
* Environmental audio should change.

Snow

In suitable regions:

* Snow should accumulate.
* Paths and surfaces should look different.
* Trees should reflect the weather.
* Footprints may appear where practical.
* Characters should respond to cold.
* Indoor environments should provide a contrasting warm atmosphere.

Do not introduce snow everywhere simply for visual variety. Give different regions coherent climates.

Day and night

The world should have believable lighting transitions.

Include:

* Morning light.
* Afternoon light.
* Sunset.
* Night.
* Dawn.

Buildings, homes, businesses, streetlights and environmental lighting should respond to the time of day.

Avoid a world that looks identical at every hour.

⸻

6. SOUND DESIGN — GIVE EVERY PLACE ITS OWN AUDIO IDENTITY

This is essential.

A beautiful environment without appropriate sound can still feel empty.

Create a connected environmental audio system.

Forest audio

Examples:

* Birds.
* Wind through trees.
* Leaves moving.
* Insects.
* Distant animal sounds.
* Running water where appropriate.
* Footsteps on different surfaces.

Residential audio

Examples:

* Distant conversations.
* Doors opening.
* Vehicles passing.
* Birds in gardens.
* Household activity.
* Neighbourhood ambience.

Commercial areas

Examples:

* Customers talking.
* Shop activity.
* Doors and entrances.
* Cash register sounds.
* Delivery activity.
* Vehicles.
* Street conversations.

Beach and waterfront

Examples:

* Waves.
* Water movement.
* Wind.
* Birds.
* People enjoying the beach.
* Boats where appropriate.

Indoor spaces

Different interiors should sound different.

Examples:

* A quiet bedroom.
* A busy kitchen.
* A lively restaurant.
* A shopping centre.
* An office.
* A station.
* A recreational facility.

Use appropriate spatial audio behaviour where supported.

Sound should respond to distance, location and environment.

For example, entering a building should naturally reduce or change the outdoor ambience.

Do not play every sound at full volume everywhere.

Audio settings

Provide sensible settings for:

* Master volume.
* Music.
* Ambient sound.
* Effects.
* Voice and dialogue.
* Environmental audio.

Avoid repetitive sounds, excessive noise and audio overlap.

⸻

7. EVERY DESTINATION MUST HAVE ACTIVITIES AND SOCIAL LIFE

I do not want locations that look impressive in screenshots but have nothing to do.

Every important destination must have a purpose.

For each location, identify:

1. Why players visit.
2. What players can do.
3. What characters and NPCs do there.
4. What objects can be interacted with.
5. What activities are available.
6. What rewards or progression may exist.
7. How the location changes over time.
8. What makes it different from other locations.

Forests

Exploration, wildlife observation, photography, trails, picnics and recreation.

Parks

Exercise, relaxation, sports, social gatherings, events and outdoor activities.

Beaches

Swimming, relaxing, beach vendors, food, volleyball, water activities, photography and social experiences.

Shopping districts

Browsing, buying, selling, meeting people, eating, services and discovering new businesses.

Residential neighbourhoods

Visiting friends, household activities, social interactions, neighbourhood events and everyday life.

Restaurants and cafes

Ordering food, eating, socialising, working, meeting friends and character interactions.

Recreation centres

Sports, fitness, games, competitions, classes and community activities.

Transport stations

Travel, ticket purchasing, waiting, boarding, passenger interactions and discovering destinations.

Every existing named ROOMATE location

Audit Market Row, Market Hall, Number 14, Fairlight Square, The Long Night, The Mend, The Short Lease and the other existing destinations.

Preserve their established identity and improve their content.

Do not replace existing environments with generic new designs.

⸻

8. NPCs MUST MAKE ENVIRONMENTS FEEL POPULATED

Characters should not be placed randomly to make a location appear busy.

They need routines and reasons for being there.

Examples:

* People walking through parks.
* Visitors exploring forests.
* Customers entering shops.
* Friends meeting at restaurants.
* Workers carrying out jobs.
* Vendors serving customers.
* People sitting on benches.
* Families spending time outdoors.
* People walking dogs.
* Drivers parking and leaving vehicles.
* People waiting at transport stations.

Give NPCs appropriate movement, activities and interactions.

Use different behaviours according to location, personality and time of day.

Avoid making every NPC repeat the same animation.

Population quality

Prioritise believable behaviour over simply increasing NPC numbers.

A smaller population with convincing routines is better than a huge population of characters standing still or walking aimlessly.

⸻

9. MAKE LOCATIONS CHANGE WITH PLAYER ACTIVITY

The environment should respond to what players do.

Examples:

* Players sit on outdoor furniture.
* People use recreation equipment.
* Vendors serve customers.
* Players interact with objects.
* Park activities change over time.
* A restaurant becomes busier during appropriate periods.
* Weather affects outdoor activities.
* NPCs respond to player presence.
* Social events attract visitors.
* Players’ purchases affect inventory and the world.

The environment should have continuity.

If an interaction changes an object or location, that change should be represented correctly in the game state.

Do not create temporary visual effects that pretend a permanent gameplay action occurred.

⸻

10. CREATE MEMORABLE ATMOSPHERE AND SMALL DISCOVERIES

ROOMATE should have small details that make players want to explore.

Examples:

* A beautiful clearing deep inside a forest.
* A quiet bench overlooking water.
* A small animal following a path.
* A hidden picnic location.
* A beautiful sunset view.
* A lively street market.
* A distinctive little cafe.
* A neighbourhood gathering.
* A scenic walking trail.
* An unexpected harmless NPC interaction.

These discoveries should be deliberate and placed carefully.

Not every discovery needs a major reward.

Sometimes the reward is simply finding a beautiful place or experiencing something funny.

Add optional environmental stories and small activities without overcrowding the world.

⸻

11. MAKE THE WORLD FUNNY, WARM AND MEMORABLE

ROOMATE should not feel lifeless or overly serious.

Its humour should emerge naturally from the world.

Examples:

* A squirrel behaving unexpectedly near a picnic.
* A character getting distracted while exploring.
* A funny conversation between neighbours.
* An awkward social moment in a cafe.
* A harmless unexpected encounter in a park.
* A roommate making a ridiculous comment about an outing.

Use character personalities, contextual dialogue, physical reactions and environmental events.

Avoid forcing jokes into every location.

Some moments should be funny, some peaceful, some exciting and some genuinely emotional.

The world needs variety.

⸻

12. ART DIRECTION AND VISUAL CONSISTENCY

Create a clear visual standard for all environments.

ROOMATE should feel premium, polished and recognisable.

Maintain consistency across:

* Trees.
* Plants.
* Grass.
* Buildings.
* Roads.
* Furniture.
* Vehicles.
* Animals.
* Characters.
* Lighting.
* Environmental effects.
* Materials.

Avoid mixing unrelated art styles.

Do not fill the world with random primitive placeholders and call them finished.

Use the established ROOMATE visual direction and existing approved references.

Use public assets only after checking their licence, technical quality, compatibility and visual consistency.

Prioritise original or properly licensed assets.

Use procedural techniques where appropriate, but do not allow procedural generation to create repetitive, unnatural environments.

⸻

13. ENVIRONMENT PERFORMANCE

All this must work on supported mobile devices.

Optimise:

* Tree rendering.
* Vegetation.
* Shadows.
* Lighting.
* Audio sources.
* Wildlife animation.
* NPC population.
* Environmental effects.
* Asset loading.
* Distant geometry.
* Visibility and culling.

Use levels of detail and appropriate environmental streaming.

Do not render every distant leaf, animal and object at maximum detail.

Make forests and large outdoor environments visually rich without sacrificing responsiveness.

Profile actual gameplay rather than assuming performance is acceptable.

⸻

14. SELF-REVIEW, RECORDING AND CONTINUOUS ROADMAP UPDATES

The screenshots and recordings are for the development team to inspect its own implementation.

For each meaningful environment upgrade:

1. Run the actual game.
2. Visit the location.
3. Explore it using different camera modes.
4. Capture screenshots and recordings.
5. Inspect the visual quality.
6. Inspect environmental scale and proportions.
7. Inspect vegetation placement.
8. Listen to the audio.
9. Check NPC and wildlife behaviour.
10. Test activities and interactions.
11. Identify imperfections.
12. Fix them.
13. Record the improved result.
14. Update the roadmap.

Inspect the world from:

* Character-level views.
* First-person views.
* Third-person views.
* Overhead views.
* Distant views.
* Different times of day.
* Different weather conditions.

Look for repetitive buildings, empty areas, poor lighting, badly placed trees, floating objects, unrealistic scale, weak sound design and broken activities.

Do not wait for the founder to find these problems.

The development team must own its own quality assurance.

Update the canonical roadmap continuously and accurately.

⸻

15. ACCEPTANCE CRITERIA

The world upgrade must demonstrate:

* Distinct environmental identities.
* Beautiful, substantial forests.
* Proper tree and vegetation variety.
* Believable wildlife.
* Meaningful outdoor activities.
* Unique destination atmospheres.
* Appropriate ambient audio.
* Weather and time-of-day integration.
* Believable NPC routines.
* Functional environmental interactions.
* Coherent environmental art direction.
* Mobile performance optimisation.
* Actual gameplay testing.
* Self-reviewed recordings and screenshots.
* Fixed visual and functional imperfections.
* Accurate roadmap updates.

Do not claim the entire world is complete if only one location has been upgraded.

Track each destination separately.

Prioritise quality and depth. A beautifully finished, interactive forest and park experience is better than ten unfinished outdoor areas.

FINAL PRINCIPLE: WHEN A PLAYER ENTERS A PLACE IN ROOMATE, THEY SHOULD FEEL THAT THEY HAVE ARRIVED SOMEWHERE WITH ITS OWN ATMOSPHERE, PEOPLE, SOUNDS, ACTIVITIES AND PERSONALITY.

MAKE THE WORLD BEAUTIFUL. MAKE IT FEEL ALIVE. GIVE PLAYERS REASONS TO EXPLORE. MAKE EVERY DESTINATION MEMORABLE.

ROOMATE — COMPLETE VISUAL, FRONTEND, WORLD AND PLAYER EXPERIENCE TRANSFORMATION

READ THIS ENTIRE PROMPT BEFORE DOING ANYTHING

I want you to approach this as a major professional game-production upgrade, not a routine UI polish task.

Study every line of this document and every screenshot attached to this Claude conversation. Treat the screenshots as direct visual evidence of the current product. Inspect the existing implementation yourself, identify what is working, what is weak, what is incomplete, what looks artificial, what feels confusing, and what needs to be redesigned or rebuilt.

Do not skim this document. Do not select only the easiest requirements. Do not simply acknowledge the instructions and continue building the same experience. Every section matters.

The current ROOMATE build has a foundation, and I appreciate the progress already made. However, I want the next stage to feel like a substantial new generation of the game. I want the improvement to be immediately obvious from the first screen, throughout character creation, gameplay, exploration, shops, buildings, interactions, vehicles, menus and every other area.

My current visual assessment is approximately 2/10. The target is to move towards an 8/10 professional experience, with a clear identity that can continue improving over time.

I want a small game in scope that delivers an exceptionally rich life-simulation experience. Think about the immersion, environmental quality, character presence, freedom, camera, detail and usability people associate with major games. Do not copy another game’s identity or promise impossible scope. Build a coherent ROOMATE world with its own personality.

THE PLAYER’S EXPERIENCE IS THE PRODUCT. EVERYTHING ELSE EXISTS TO MAKE THAT EXPERIENCE POSSIBLE.

ROOMATE must feel like a complete, living, polished game world with its own identity, not a collection of partly connected demos.

⸻

1. ESTABLISH A NEW VISUAL STANDARD FOR ROOMATE

The current game has an identifiable purple-and-gold interface, but the execution needs to become more refined.

I want you to develop a consistent, premium visual language across the entire product.

Visual direction

* Modern, clean, sophisticated and memorable.
* Strong visual hierarchy.
* Smaller, more refined controls.
* Better typography and spacing.
* More deliberate colour use.
* Beautiful environmental lighting.
* Better materials and surface variation.
* More sophisticated 3D models.
* Consistent character proportions.
* Better camera composition.
* Smooth transitions and subtle motion.
* More visual depth and atmosphere.
* Stronger distinction between locations and experiences.

Do not simply make everything purple, add gold borders and call it premium.

ROOMATE needs a recognisable visual identity that feels designed by an experienced game studio.

Keep the existing brand identity where it works, but rethink how it is applied. The interface should feel like a modern game interface, not a website dashboard placed over a 3D scene.

The slogan is:

Slow is smooth. Smooth is fast.

Use it intelligently in the identity, loading screens, selected messages and gameplay philosophy. It should not be plastered everywhere.

Avoid these visual problems

* Oversized buttons.
* Oversized cards.
* Thick borders around every component.
* Excessive empty space.
* Repeated generic containers.
* Huge text where small text would work.
* Excessive rounded rectangles.
* Inconsistent icon styles.
* Randomly positioned interface elements.
* Generic AI-looking illustrations.
* Repeated basic 3D assets.
* Unfinished-looking buildings and environments.
* Floating UI that blocks the player or important world objects.
* Inconsistent spacing and alignment.
* Fake depth created only by shadows and borders.

The interface should be compact without becoming difficult to use. Smaller text and controls should remain readable on mobile.

Use a deliberate type scale. Distinguish headings, labels, secondary descriptions, prices, status indicators and contextual hints.

Use icons consistently and professionally. Replace placeholder symbols with appropriate designed icons or assets. Do not invent random decorative symbols when a clear icon or meaningful visual representation is available.

⸻

2. REDESIGN THE ENTIRE FRONTEND, NOT JUST THE HOME SCREEN

Audit every screen, page, modal, drawer, panel, tab, menu, notification, card, button, interaction prompt and transition in the current game.

I want a full frontend audit and redesign.

This includes:

* Initial loading experience.
* Welcome and landing screen.
* Main menu.
* Play flow.
* Character creation.
* Character customisation.
* Character profile.
* Gameplay HUD.
* Player status and needs.
* Interaction menus.
* Dialogue screens.
* Location and destination menus.
* World map.
* Inventory.
* Wardrobe.
* Vehicle dealership.
* Vehicle ownership and garage.
* Shops and markets.
* Property and housing.
* Phone interface.
* Messaging.
* Friends and multiplayer.
* Wallet and transactions.
* Jobs and activities.
* Travel and transport.
* Settings.
* Notifications.
* Achievements and rewards.
* Leaderboards.
* Help and support.
* Reporting.
* Admin-facing experiences where appropriate.

Every screen must feel like part of one coherent product.

Do not redesign one screen and leave the remaining screens looking like a different application.

Layout and responsive quality

Test the actual experience on:

* Small mobile screens.
* Large mobile screens.
* Landscape mobile.
* Portrait mobile where supported.
* Tablets.
* Desktop browser.

The game is landscape-first, so optimise the actual gameplay experience for landscape. Do not allow browser dimensions or mobile safe areas to ruin the layout.

On mobile:

* Keep the 3D game visible.
* Keep controls within comfortable thumb reach.
* Avoid covering the character.
* Avoid covering important interactions.
* Keep the HUD compact.
* Use contextual panels instead of permanently displaying everything.
* Make menus easy to open, close and navigate.
* Avoid forcing users to scroll through enormous cards when a more compact layout would work.
* Respect safe areas and browser chrome.
* Ensure the user can still control the game while relevant panels are open.

On desktop and tablets, use the available space intelligently without stretching every component.

The game should feel intentionally designed for each screen size, not like a mobile website enlarged to fit a desktop.

⸻

3. TRANSFORM THE FIRST FEW SECONDS OF THE GAME

The first impression is extremely important.

Study the existing ROOMATE welcome screen. The current logo, background, subtitle, buttons and layout are not yet strong enough to establish the quality I want.

I want a completely rethought first-entry experience.

The first few seconds should communicate:

* ROOMATE has its own identity.
* This is a living world.
* There are interesting places to explore.
* The player has freedom.
* The characters have personality.
* The game has humour.
* There is something worth discovering.

Create a more sophisticated introduction using the actual game world, beautiful camera composition, carefully selected lighting, character presence, environmental animation and polished transitions.

Do not rely on a static blurred background with two large buttons.

The opening should feel like entering a real game.

Consider:

* A short cinematic environmental introduction.
* A character or world moment.
* A subtle animated ROOMATE identity.
* A clean continue/play flow.
* A refined character creation entry.
* A returning-player flow.
* A first-time onboarding flow.
* A skip option where appropriate.

Keep it fast. Do not make users watch a long introduction every time they enter.

Character creation must be redesigned

The current character creation experience needs a major visual and interaction upgrade.

It should feel like a proper character studio.

Include a strong character preview, smooth rotation, useful zoom, lighting that makes the character easy to inspect, clear customisation categories, refined selection controls and immediate visual feedback.

Consider:

* Character body and proportions.
* Fur and colour variations consistent with the original ROOMATE character design.
* Clothing.
* Bags.
* Scarves.
* Caps and hats.
* Glasses.
* Chains and necklaces.
* Face accessories.
* Other approved wearables.
* Outfit combinations.
* Saved looks.
* Previewing items before purchase.
* Equipping and removing items.
* Ownership and inventory status.

Do not replace the established original playable raccoon design with generic raccoons or humanoid characters. Preserve its identity and proportions.

Make accessories physically fit the character. A bag should sit properly on the back, a chain should rest around the neck, glasses should fit the face and a cap should sit naturally on the head.

Character creation should be a genuinely enjoyable experience, not a list of buttons.

⸻

4. BUILD A MUCH MORE IMPRESSIVE WORLD

I want the city to feel like a place people could spend hours exploring.

The current world should not feel like a collection of flat surfaces with buildings placed on top.

Improve the full environment:

* Roads and pavements.
* Road markings.
* Intersections.
* Crossings.
* Street lights.
* Drainage.
* Kerbs.
* Roadside details.
* Building fronts.
* Shopfronts.
* Windows.
* Doors.
* Roofs.
* Balconies.
* Gardens.
* Fences.
* Street furniture.
* Signage.
* Street vendors.
* Trees.
* Shrubs.
* Flowers.
* Grass.
* Parks.
* Water features.
* Public spaces.
* Parking areas.
* Street activity.
* Background buildings.
* Environmental sounds.
* Lighting and shadows.

Make the world visually layered. There should be foreground, middle ground and background detail.

The city needs its own identity

Develop distinctive neighbourhoods and districts, not a repeated set of buildings with different labels.

Each district should have:

* Its own architectural identity.
* Its own colour and material palette.
* Its own street arrangement.
* Its own activities.
* Its own NPC personalities.
* Its own businesses.
* Its own sounds.
* Its own atmosphere.
* Its own recognisable landmarks.

Preserve established ROOMATE locations and lore, including Market Row, Number 14, Fairlight Square, Market Hall, The Green, The Long Night, The Mend and The Short Lease where they exist.

However, review the current naming system. Some destination names and generic labels feel like placeholders. Develop a coherent ROOMATE naming style for new streets, neighbourhoods, parks, buildings, shops and landmarks.

Names should feel memorable, natural and believable. They should make players feel attached to the world.

Do not rename established locations casually. Propose a naming map, check existing lore and update references consistently if a change is approved.

Residential environments

Create a much richer range of homes:

* Modern bungalows.
* Family houses.
* Duplexes.
* Larger luxury homes.
* Smaller starter homes.
* Apartment blocks.
* Different architectural styles.
* Homes with gardens.
* Homes with garages.
* Homes with balconies.
* Homes with pools where appropriate.
* Different street layouts and property boundaries.

Homes should not all look like copies of one model.

Make their interiors believable, furnished and usable.

A home should have a real layout, useful furniture, lighting, appliances, decor, storage and meaningful interactions.

Forests and rural environments

This is a major visual opportunity.

I want beautiful forests and rural environments that feel like another side of the ROOMATE world.

Create carefully designed natural areas with:

* Large mature trees.
* Different tree species and silhouettes.
* Layered vegetation.
* Forest paths.
* Hills and slopes.
* Streams and ponds.
* Rocks and natural formations.
* Grass and ground cover.
* Flowers and shrubs.
* Wildlife.
* Birds.
* Butterflies and insects where suitable.
* Ambient wind.
* Moving leaves.
* Natural light passing through trees.
* Atmospheric distance.
* Beautiful morning, afternoon and evening lighting.

Do not fill the forest with randomly scattered identical trees.

Create intentional compositions, depth, clear paths and beautiful viewpoints.

Include opportunities for players to explore, relax, camp, take photographs, encounter animals, discover hidden areas and participate in activities.

Rural environments should feel peaceful, spacious and visually distinct from the city.

World population

The city must feel alive.

Populate it with believable NPCs and animals performing meaningful activities.

NPCs should:

* Walk along pavements.
* Cross roads safely.
* Visit shops.
* Sit in public spaces.
* Talk to each other.
* Carry items.
* Use phones.
* Enter and leave buildings.
* Drive vehicles.
* Work.
* Exercise.
* Rest.
* React to weather.
* React to nearby events.
* Interact with the player.

Avoid NPCs standing motionless in groups or walking aimlessly into walls.

Use sensible population density, schedules, pathfinding and performance controls.

⸻

5. IMPROVE EVERY CHARACTER AND THEIR PHYSICAL PRESENCE

Characters must feel like living beings, not small moving models.

Review their scale, proportions, animation quality, movement, facial expression, posture, reactions and interactions.

The playable raccoons should be more visually present and readable in the world.

Improve:

* Walking.
* Fast walking.
* Jogging.
* Running.
* Sprinting.
* Turning.
* Starting and stopping.
* Sitting.
* Standing.
* Sleeping.
* Lying down.
* Bending.
* Picking objects up.
* Putting objects down.
* Opening doors.
* Closing doors.
* Using phones.
* Eating.
* Drinking.
* Cooking.
* Cleaning.
* Wearing accessories.
* Mounting vehicles.
* Dismounting vehicles.
* Social gestures.
* Celebrations.
* Confusion.
* Surprise.
* Frustration.
* Embarrassment.
* Laughter.

The character should look at relevant objects and other characters. Head movement, body posture, eye direction and gestures should make interactions believable.

Use animation blending, appropriate transitions and correct interaction positioning.

Do not make a character teleport from a standing position into an object interaction.

If the player chooses to sit, the character should approach the correct seat, align with it, sit down and then perform the sitting activity.

If the player chooses to sleep, the character should move to the bed, get into it properly and transition into a sleeping pose.

If the player chooses to clean, the character should move to the dirty area and perform the relevant cleaning animation.

Build a reusable interaction-animation system rather than hardcoding a separate broken flow for every object.

⸻

6. REDESIGN THE GAME HUD AND CONTROLS

The current HUD needs a serious improvement.

The goal is to show useful information without making the game feel like it is covered in buttons.

Create a compact, premium gameplay interface.

Consider:

* Small status indicators.
* A clear time and weather display.
* Wallet balance.
* Important notifications.
* Contextual interaction prompts.
* A compact quick-access menu.
* A refined phone button.
* A refined map button.
* Character profile access.
* Inventory and wardrobe access.
* Camera controls.
* Vehicle controls when relevant.
* A contextual action wheel.

Do not permanently show every feature.

Use contextual visibility. For example, vehicle controls should appear when the player is driving, while object interaction options should appear when the player approaches an appropriate object.

Buttons should be smaller, sharper, more consistent and easier to understand.

The user should be able to discover features without having to keep a large number of controls on screen.

Interaction menus

The current interaction menu sometimes covers the character and world.

Improve its positioning, size, hierarchy and behaviour.

When a player approaches an NPC or object:

1. Detect the relevant target.
2. Show a subtle interaction indicator.
3. Let the player open the available actions.
4. Present only actions that are actually possible.
5. Let the player select an action.
6. Move the character into position.
7. Play the correct animation.
8. Update the relevant game state.
9. Show a concise result or reaction.
10. Allow the player to continue naturally.

Do not show actions that are unavailable or irrelevant.

Do not display contradictory options, such as offering slippers while the character is already wearing footwear unless the action is explicitly to change footwear.

⸻

7. CAMERA AND VIEWING EXPERIENCE

The camera is one of the most important parts of the game.

Make it feel smooth, responsive, controllable and genuinely useful.

Players should be able to explore the world from multiple viewpoints.

Implement and test:

* Close third-person follow.
* Standard third-person follow.
* Wider third-person view.
* High-angle view.
* Overhead view.
* Isometric-style view.
* Far-above strategic view.
* Free-look/orbit view.
* First-person or eye-level view where technically suitable.

The first-person view should create the feeling that the player is seeing through the character’s eyes. The playable character should not remain visible in front of the camera in a way that defeats the purpose of the view.

The third-person view should show the character from behind, with enough space to see movement, surroundings and nearby interactions.

Allow players to zoom in and out smoothly.

Allow camera rotation and angle adjustment with appropriate mobile and desktop controls.

Add useful camera presets and remember the player’s preferred view where appropriate.

Camera quality requirements

* Smooth transitions between camera modes.
* No sudden snapping.
* No clipping through walls or ceilings.
* No getting trapped behind objects.
* No camera passing through the ground.
* Correct behaviour indoors and outdoors.
* Correct behaviour around stairs and different floors.
* Useful framing while interacting.
* Useful framing while driving.
* Sensible camera behaviour in crowded spaces.
* Sensible behaviour around large buildings and trees.
* Appropriate camera collision and occlusion.
* Player-adjustable sensitivity.
* Comfortable controls on mobile.

Allow players to inspect a location from a higher viewpoint, then smoothly return to normal gameplay.

The camera should not feel locked or heavy.

Test camera movement in apartments, narrow corridors, streets, shops, forests, parks, vehicles and multi-floor buildings.

⸻

8. WORLD MAP AND DESTINATION EXPERIENCE

The destination menu in the screenshots is functional as a starting point, but it looks repetitive and basic.

Redesign the destination experience.

The world map should help players understand where they are, what is nearby, what is available and how to get there.

Include:

* District boundaries.
* Streets.
* Landmarks.
* Shops.
* Homes.
* Parks.
* Workplaces.
* Transport stations.
* Hotels.
* Recreation areas.
* Travel destinations.
* Player location.
* Friends where appropriate.
* Active events.
* Available activities.

Use distinctive icons and visual categories.

When a destination is selected, show a clean information panel with:

* Destination name.
* A proper image or visual preview.
* Description.
* Distance.
* Estimated travel time.
* Available travel methods.
* Cost where relevant.
* Activities available.
* Opening status where applicable.
* A clear navigation action.

Do not display the same generic shop icon for every place.

Give every location a recognisable identity.

Allow players to move from a city-level map into a district view and, where useful, a building-level view.

⸻

9. BUILD A BETTER SHOPPING AND VEHICLE PRESENTATION

The current vehicle shop cards look like basic placeholder illustrations.

This needs to become a proper dealership experience.

Create an attractive vehicle browsing flow with visually strong 3D vehicle previews.

Vehicle categories should include:

* Bicycles.
* Scooters.
* Motorcycles.
* Compact cars.
* Hatchbacks.
* Sedans.
* SUVs.
* Luxury cars.
* Sports cars.
* Supercars.
* Vans.
* Taxis.
* Utility vehicles.
* Emergency vehicles where appropriate.

Vehicles can take inspiration from real automotive design categories, including the proportions and design language associated with high-performance Italian supercars, luxury sedans and practical city vehicles. Do not use unlicensed manufacturer logos, trademarks or direct copies.

Each vehicle should have a distinctive silhouette, proportions, wheels, lights, windows, materials, interior and details.

Do not use square wheels, generic boxes or the same body shape recoloured repeatedly.

Vehicle preview

Allow players to:

* Rotate the vehicle.
* Zoom in.
* Inspect its exterior.
* Inspect its interior where available.
* View colour options.
* View its class and useful specifications.
* Compare vehicles.
* See its price.
* See ownership status.
* Preview before purchase.

Use proper 3D models and materials. If existing assets are inadequate, identify the highest-value assets to replace first.

Vehicle ownership

Purchasing a vehicle must create a real owned vehicle in the player’s persistent garage or ownership system.

The experience should continue after purchase.

Players should be able to find their vehicle, approach it, interact with it, mount it, drive it, stop, dismount and park it.

Do not make a purchase button the end of the feature.

⸻

10. PHONE, MENUS AND GAME SYSTEMS

The phone should become a central, well-designed part of the game.

Give it a believable operating-system-style interface with ROOMATE’s own visual identity.

Organise features into clear, useful areas:

* Messages.
* Contacts.
* Friends.
* Wallet.
* Transactions.
* Jobs.
* Shopping.
* Travel.
* Housing.
* Notifications.
* Calendar.
* Activities.
* Player profile.
* Settings.
* Support.
* AI assistance.

Do not place everything on one crowded screen.

Use a coherent navigation structure with clear icons, compact cards, useful summaries and smooth transitions.

Every screen should connect to actual game data.

If the wallet changes, the displayed balance should update. If a player buys an item, the inventory should update. If a friend sends a message, the conversation should show it.

Do not build attractive disconnected mockups.

⸻

11. MAKE EVERY LOCATION FEEL COMPLETE

Audit every existing destination.

Do not allow one beautiful location to hide the fact that other locations are empty.

Each destination should have a clear identity and several meaningful things to do.

For example:

* Parks should have activities, people, animals and places to sit.
* Shops should have products, staff, customers and purchasing flows.
* Cafes should have seating, food, ordering and eating.
* Workplaces should have actual work activities.
* Recreation centres should have activities and equipment.
* Residential areas should have neighbours, entrances and usable homes.
* Forests should have exploration, wildlife and environmental detail.
* Transport stations should have routes, tickets and travel flows.

Create a destination-content audit and identify the locations that are currently dry.

Prioritise a smaller number of excellent, complete experiences over many empty locations.

⸻

12. AUDIO, LIGHTING AND ATMOSPHERE

Visual quality is not only geometry.

Improve:

* Day and night lighting.
* Ambient occlusion where suitable.
* Shadows.
* Reflections where performance allows.
* Material response.
* Window lighting.
* Interior lighting.
* Street lighting.
* Weather effects.
* Ambient sound.
* Footsteps.
* Doors.
* Vehicles.
* NPC voices or vocal reactions where appropriate.
* Location-specific soundscapes.
* Music transitions.

Different locations should sound and feel different.

A forest should not sound like a shopping street. A busy market should not sound like an empty apartment.

Build atmosphere without overwhelming the player.

⸻

13. PERFORMANCE AND TECHNICAL QUALITY

A beautiful game that runs badly is not a successful upgrade.

Profile the actual game and identify performance bottlenecks.

Consider:

* Draw calls.
* Polygon budgets.
* Texture sizes.
* Lighting cost.
* Shadow cost.
* Animation cost.
* NPC update frequency.
* Pathfinding.
* Asset loading.
* Memory use.
* Mobile GPU limits.
* Network updates.
* Scene transitions.

Use appropriate level of detail, culling, instancing, asset streaming and quality settings.

Maintain a strong balance between visual quality and mobile performance.

Do not solve performance by making the world look empty.

⸻

14. HOW YOU MUST WORK

Do not start by rewriting everything.

First audit the current implementation.

Identify:

1. What already works.
2. What works but looks poor.
3. What is incomplete.
4. What is disconnected.
5. What is broken.
6. What needs a full redesign.
7. What should be preserved.
8. What needs a new shared system.

Create a clear implementation roadmap with priorities, dependencies and acceptance criteria.

Use these statuses:

* Not started.
* In progress.
* Blocked.
* Implemented.
* Tested.
* Needs improvement.

Update the roadmap continuously while building. Do not wait until the end.

If you discover a new issue while testing, add it to the roadmap and address it in priority order.

Screenshots and screen recordings

The screenshots and recordings I provide in this Claude conversation are for you and your agents to inspect your own work.

Use them to identify visual defects, awkward flows, incorrect proportions, camera problems, UI overlap, missing interactions, unfinished environments and other imperfections.

Do not treat them as something the founder must inspect and tell you what is wrong.

You are responsible for reviewing your own output, spotting problems and fixing them.

After meaningful implementation stages:

1. Run the actual game.
2. Capture screenshots or screen recordings.
3. Inspect them critically.
4. Identify what looks wrong.
5. Fix the problems.
6. Repeat the test.

Do not mark a feature complete because it compiles.

A feature is complete only when it works and looks correct in the actual game.

Agent coordination

Keep the established agent structure organised.

* Agent 1: World and Gameplay.
* Agent 2: Frontend and Experience.

Give each agent clear ownership. Coordinate shared interfaces and avoid conflicting edits.

If a dedicated story-mode workstream is required, assign it under the existing agent structure or use an additional agent only if the current orchestration supports it safely.

Both agents must understand the canonical ROOMATE vision and record their acknowledgement in the project’s actual task/status documentation.

Final expectation

I want to enter ROOMATE after this work and immediately feel that I am playing a substantially more complete, beautiful and professionally designed game.

The first screen should be better. Character creation should be better. The city should be better. The characters should be better. The camera should be better. The menus should be better. The shops should be better. The vehicles should be better. The interactions should be better. The entire experience should feel connected.

Do not stop at a redesign proposal.

Audit, plan, implement, test, inspect, fix and continue.

MAKE ROOMATE FEEL LIKE A WORLD PEOPLE WANT TO LIVE IN, NOT JUST A GAME THEY OPEN ONCE.

ROOMATE — DEEP GAMEPLAY REALISM, CHARACTER ANIMATION, VEHICLE OWNERSHIP, WORLD DETAIL AND IMMERSION

THIS IS A CONTINUATION OF THE FULL ROOMATE TRANSFORMATION

Read this alongside the previous ROOMATE upgrade prompt and the screenshots attached to this Claude conversation.

I want you to go deeper than visual redesign. The objective is to make the actual gameplay feel substantially more believable, complete, satisfying and enjoyable.

A beautiful interface cannot compensate for characters that do not behave naturally, vehicles that cannot be used properly, environments that feel unfinished or interactions that simply display text without physically happening.

Think through the experience as if you were designing a complete life simulation with a professional multidisciplinary game team.

I want you to identify the missing details yourself. Do not wait for me to list every single possible interaction.

The instruction is to think ahead, inspect the current build, identify missing flows, design them properly, implement them and test them.

⸻

1. CHARACTER INTERACTION MUST FEEL PHYSICAL

One of the most important improvements is making every interaction feel like the character is genuinely performing an action.

Look at the attached screenshots showing the raccoon interacting with another character.

The dialogue and action options are a useful foundation, but the entire experience needs better positioning, animation, timing and visual feedback.

When a player chooses an action, the game should not simply show a message or change a status bar.

The character must physically perform the action.

Example: putting on slippers

Imagine the character is wearing shoes and the player selects an option to change into slippers.

The correct flow should be:

1. Check that the player owns the slippers.
2. Check that the character is wearing footwear that can be changed.
3. Present the correct action.
4. The character moves to a suitable position if necessary.
5. The character bends down naturally.
6. The character reaches towards the footwear.
7. The character removes the shoes.
8. The shoes are placed in a suitable location or returned to the appropriate storage state.
9. The character picks up the slippers.
10. The character puts them on.
11. The character stands up naturally.
12. The visible character model updates.
13. The inventory and equipped state update.
14. The action completes with appropriate feedback.

The character should not simply switch from shoes to slippers instantly.

If the character cannot perform the full animation because of a technical limitation, build the best coherent animation available rather than pretending that the physical action happened.

Other physical interaction examples

Using a bed

* Approach the bed.
* Find a valid side.
* Align with the bed.
* Sit or climb onto it.
* Lie down.
* Adjust posture.
* Sleep.
* Wake up and get out properly.

Using a chair

* Approach the chair.
* Align with it.
* Turn naturally.
* Sit down.
* Remain seated during the activity.
* Stand up naturally.

Washing a plate

* Pick up the plate if needed.
* Move to the sink.
* Position the character correctly.
* Turn on the tap.
* Wash the plate.
* Finish and place it in the appropriate location.
* Update cleanliness and household state.

Cooking

* Move to the kitchen.
* Select the appropriate recipe.
* Gather ingredients if required.
* Use the counter, cooker or relevant appliance.
* Play the correct cooking animation.
* Show the actual food preparation process.
* Finish the meal.
* Update food state, inventory and cleanliness.

Cleaning

* Detect the dirty object or area.
* Move close enough.
* Select the correct tool.
* Perform the appropriate animation.
* Show the mess gradually disappearing.
* Update the environment state.

Using a phone

* Character takes out the phone.
* Holds it correctly.
* Looks at the screen.
* Uses it.
* Puts it away.

Opening a door

* Approach the correct side.
* Reach for the handle.
* Open it.
* Walk through.
* Close it where appropriate.

Build a reusable interaction framework with animation definitions, target positions, interaction states, interruption handling, completion events and failure handling.

The character should not be forced to teleport into an animation or snap into unnatural positions.

⸻

2. CHARACTER PERSONALITY, EXPRESSIONS AND REACTIONS

The raccoons should become memorable.

Improve their idle behaviour, reactions, expressions, body language and social presence.

Examples:

* Looking around when idle.
* Shifting weight.
* Looking at nearby people.
* Reacting to a sudden sound.
* Smiling when happy.
* Looking disappointed when something goes wrong.
* Showing confusion.
* Laughing.
* Celebrating.
* Reacting to hunger.
* Reacting to tiredness.
* Reacting to cold or heat.
* Showing embarrassment.
* Reacting to compliments.
* Reacting to teasing.
* Reacting when another character approaches.
* Responding differently depending on their relationship.

Avoid making every character use the same reaction.

Give characters distinct personalities and conversational styles.

A dramatic character should not behave exactly like a quiet, unbothered character.

Personality should influence dialogue, gestures, reactions, routines and social preferences.

Social interaction flow

When approaching another character:

1. Identify the target.
2. Show the correct interaction indicator.
3. Open a compact interaction menu.
4. Present contextually valid actions.
5. Show useful information about the character where appropriate.
6. Let the player choose.
7. Position both characters correctly.
8. Play the appropriate animation and dialogue.
9. Update relationship and conversation state.
10. Allow the interaction to end naturally.

Add greetings, introductions, conversations, jokes, compliments, friendly teasing, invitations, requests, arguments and other appropriate social actions.

The interaction should feel like two characters communicating, not two static models displaying text.

⸻

3. FIRST-PERSON EYES VIEW AND THIRD-PERSON CHARACTER VIEW

I specifically want two distinct ways of experiencing the game.

View A: Eyes / first-person view

The player sees the world from the character’s eye position.

The playable character should not be visible as a full body in front of the camera.

The view should:

* Follow the character’s head or eye position appropriately.
* Move smoothly.
* Allow looking left and right.
* Allow looking up and down.
* Respond to player controls.
* Have sensible collision.
* Work inside buildings.
* Work outdoors.
* Avoid clipping into objects.
* Transition naturally when the character interacts with objects.

For suitable interactions, show the character’s hands or arms where technically possible.

For example, if the character picks something up, the object should appear in the appropriate position relative to the first-person camera and animation.

View B: Third-person back view

Show the character from behind.

The player should be able to see the raccoon walking, running, turning, interacting and exploring.

The camera should follow smoothly and maintain useful framing.

Additional viewing options

Add:

* Close third-person.
* Normal third-person.
* Wide third-person.
* High-angle.
* Overhead.
* Isometric.
* Free camera.
* Useful camera presets.

Allow zooming in and out and camera rotation.

Make camera controls discoverable without filling the screen with controls.

When a player enters a vehicle, use a suitable vehicle camera. When they exit, return smoothly to their previous preferred view.

Allow camera transitions during interactions without losing player control unnecessarily.

⸻

4. WALKING, RUNNING AND MOVEMENT CONTROL

Players must have proper control over movement speed.

Implement distinct movement states:

* Slow walk.
* Normal walk.
* Brisk walk.
* Jog.
* Run.
* Sprint.

The player should be able to control the speed using the appropriate input for the device.

For mobile, consider an analog joystick with variable movement intensity and a separate sprint control.

For desktop, support keyboard and mouse controls.

For controllers, support suitable analog input and configurable buttons where supported.

Movement should have:

* Smooth acceleration.
* Smooth deceleration.
* Natural turning.
* Correct animation blending.
* Responsive direction changes.
* Sensible collision.
* Appropriate movement around furniture.
* Stair navigation.
* Slope handling.
* Crowd navigation.
* Indoor and outdoor consistency.

Do not make movement feel excessively heavy or slow.

Do not make sprinting look like ordinary walking at a higher speed.

The character’s body movement must match the speed.

The camera should also respond naturally to different movement speeds without making the player uncomfortable.

⸻

5. COMPLETE VEHICLE OWNERSHIP AND DRIVING EXPERIENCE

This is a priority.

I showed you the current vehicle shop and the motorcycle purchase flow.

The player should not buy a bike and then discover that there is no proper way to use it.

Buying a vehicle is only the beginning of the experience.

Build the complete vehicle lifecycle.

A. Purchase

* Browse vehicles.
* Filter by category.
* Preview the vehicle.
* Inspect its design.
* See the price.
* See the specifications.
* Compare options.
* Purchase after confirmation.
* Validate the wallet balance.
* Deduct the correct amount.
* Save vehicle ownership.
* Add it to the player’s garage.

B. Finding the vehicle

After purchase, the player needs to know where the vehicle is.

Provide a clear garage or owned-vehicles area.

Allow the player to:

* View owned vehicles.
* See their current location.
* Navigate to the vehicle.
* Request a vehicle delivery or retrieval only if that system exists.
* Identify which vehicle is currently active.
* Rename or customise where supported.
* View its condition and fuel or energy state if implemented.

Do not create fake vehicle locations.

C. Approaching and mounting

When the player approaches an owned vehicle:

1. Detect the correct vehicle.
2. Confirm ownership or permission.
3. Show an appropriate interaction prompt.
4. Offer valid options.
5. Allow the player to mount or enter.
6. Move the character into the correct position.
7. Play a mounting or entry animation.
8. Attach the character to the correct seat or riding position.
9. Switch to the appropriate vehicle camera.
10. Activate driving controls.

For a motorcycle, the raccoon should physically approach it, mount it, sit on it, place its hands on the handlebars and place its feet appropriately.

For a bicycle, use a suitable riding posture and pedalling animation.

For a car, use an appropriate door-opening and entering animation, seat position, door-closing flow and driving pose.

Do not merely move the character model on top of the vehicle.

D. Driving

Vehicles must be genuinely controllable.

Implement:

* Acceleration.
* Braking.
* Reverse where appropriate.
* Steering.
* Turning.
* Wheel rotation.
* Suspension behaviour.
* Collision.
* Vehicle sounds.
* Lights.
* Appropriate handling for different vehicle types.
* Sensible road navigation.
* Parking.
* Entry and exit.

A motorcycle should handle differently from a car.

A bicycle should feel different from a scooter.

A sports car should not behave exactly like a van.

E. Dismounting

The player must be able to stop and get off.

For a motorcycle:

* Stop safely.
* Play the dismount animation.
* Place the character beside the bike.
* Return control to the character.
* Keep the vehicle in the world.

For a car:

* Stop.
* Open the appropriate door.
* Exit.
* Close the door where appropriate.
* Return to normal character movement.

F. Parking and vehicle storage

Create a proper parking system.

Players should be able to park owned vehicles in appropriate locations.

Consider:

* Street parking.
* Designated parking spaces.
* Home garages.
* Apartment parking.
* Public parking areas.
* Vehicle storage facilities.
* Motorcycle parking.
* Bicycle racks.
* Vehicle retrieval.

Where parking is restricted or unsafe, communicate that clearly.

For players who own lower-tier vehicles or cannot afford private parking, provide sensible lower-cost parking options.

Do not create a system where a player buys a motorcycle and has nowhere reasonable to leave it.

Vehicle ownership should create a useful, enjoyable and persistent experience.

G. Vehicle condition and maintenance

Where appropriate, introduce:

* Fuel or energy.
* Vehicle condition.
* Repair.
* Cleaning.
* Parking fees.
* Storage.
* Insurance or ownership documentation only if the game economy supports it.
* Theft or recovery only if the feature can be designed fairly.

Keep these systems understandable. Do not turn ordinary driving into an annoying list of chores.

⸻

6. VEHICLE DESIGN QUALITY

The vehicle models in the current screenshots look too basic.

This is an area where visual quality will make a huge difference.

Create an original vehicle design family with different proportions and silhouettes.

Include:

* Bicycles.
* Scooters.
* Motorcycles.
* Compact cars.
* Hatchbacks.
* Sedans.
* Executive sedans.
* SUVs.
* Pickup trucks.
* Vans.
* Taxis.
* Police vehicles.
* Ambulances.
* Fire service vehicles.
* Sports cars.
* Luxury cars.
* Supercars.

Make each category recognisable.

A compact city car should not look like a small box with four wheels.

A supercar should have a low stance, purposeful proportions, detailed lights, suitable wheels and a distinctive body.

A van should have a different cabin and body design.

A police vehicle should be recognisable through its appropriate visual treatment without copying protected real-world branding.

Do not use Ferrari, Lamborghini or other manufacturer logos without permission. Use original designs inspired by broad automotive design categories rather than direct replicas.

Vehicle detail checklist

* Correct wheel proportions.
* Rounded tyres.
* Realistic wheel arches.
* Detailed headlights.
* Tail lights.
* Windows.
* Windscreens.
* Mirrors.
* Door seams.
* Handles.
* Grilles.
* Bumpers.
* Rooflines.
* Interiors.
* Seats.
* Steering wheels.
* Dashboard details.
* Number plates using fictional game-world styling.
* Proper paint materials.
* Reflections where suitable.
* Correct ground contact.

Use suitable licensed assets or original models. Inspect licences, quality, scale, materials and performance before importing anything.

Do not fill the world with placeholder vehicles and then call the vehicle system finished.

⸻

7. POLICE, TRAIN STATIONS AND MORE TRANSPORT EXPERIENCES

Expand the city with functional public services and travel options.

Police system

Create a proper police station with:

* Exterior design.
* Reception.
* Public access.
* Offices.
* Staff.
* Interview or report areas where suitable.
* Police vehicles.
* Parking.
* Appropriate NPC routines.

If police gameplay is introduced, make it coherent and proportionate to ROOMATE’s life-simulation identity.

Do not simply add police buildings as decoration.

Train stations

Build proper train stations and railway experiences.

Include:

* Station entrances.
* Ticket purchase.
* Ticket validation where suitable.
* Departure information.
* Waiting areas.
* Platforms.
* Trains.
* Boarding.
* Seating.
* Journey transitions.
* Arrival stations.
* Destination information.

Players should have meaningful travel alternatives to flying.

Other transport

Explore:

* Buses.
* Taxis.
* Ride-hailing.
* Ferries.
* Boats.
* Motorcycles.
* Bicycles.
* Scooters.
* Private cars.
* Walking routes.

Make each transport option useful and appropriately priced.

Airport and flights

Retain and improve the broader airport vision:

* Browse destinations.
* Buy tickets.
* Check in.
* Handle baggage.
* Pass through the appropriate airport flow.
* Board.
* Experience the plane interior.
* Travel.
* Arrive at the destination.

Keep the experience streamlined enough that travel is enjoyable rather than tedious.

⸻

8. PARACHUTING, RECREATION AND ADVENTURE

Introduce activities that make the world memorable.

Consider:

* Parachuting.
* Scenic viewpoints.
* Hiking.
* Forest exploration.
* Camping.
* Swimming.
* Boating.
* Cycling.
* Sports.
* Fitness.
* Recreation centres.
* Social events.
* Photography.
* Outdoor challenges.
* Community activities.

Parachuting should have a proper flow:

1. Find an available activity.
2. Read the relevant information.
3. Confirm participation.
4. Reach the launch location.
5. Equip the appropriate equipment.
6. Start the activity.
7. Experience the jump.
8. Control movement during descent where suitable.
9. Deploy the parachute.
10. Land safely.
11. Complete the activity and receive the correct result or reward.

Make it fun, visually exciting and safe within the fictional game world.

Do not add buttons for activities that do not exist.

⸻

9. FORESTS, WILDLIFE AND NATURAL WORLD QUALITY

I want the rural and forest environments to be genuinely beautiful.

Think about the feeling of walking into a large, peaceful forest.

Build:

* Tall trees with distinct shapes.
* Dense and sparse vegetation.
* Forest clearings.
* Natural paths.
* Hills.
* Rocks.
* Streams.
* Ponds.
* Waterfalls where appropriate.
* Wildflowers.
* Grass variation.
* Bushes.
* Fallen branches.
* Natural ground variation.
* Distant landscape silhouettes.
* Atmospheric lighting.

Add appropriate wildlife:

* Birds.
* Butterflies.
* Small animals.
* Other suitable forest creatures.

Animals should have believable behaviour.

They should move, rest, react to the player, search for food or interact with their environment where appropriate.

Do not make every animal stand motionless as decoration.

Make forests feel different at different times of day and in different weather.

Create places where players naturally want to stop, look around and take screenshots.

⸻

10. BUILDING FLOWS, FLATS AND INTERIORS

Buildings should feel like real places rather than empty boxes.

Improve:

* Building entrances.
* Doors.
* Corridors.
* Stairs.
* Lifts.
* Floor navigation.
* Apartments.
* Rooms.
* Kitchens.
* Bathrooms.
* Bedrooms.
* Living rooms.
* Balconies.
* Shared spaces.
* Furniture placement.
* Lighting.
* Windows.
* Decor.
* Storage.

The player should understand how to enter a building, move around it and use its facilities.

Multi-floor buildings

Provide clear floor navigation.

The camera and character should move correctly between floors.

Do not let players fall through floors, get trapped in walls or lose track of their location.

Furniture interactions

Furniture should support appropriate actions.

Examples:

* Sit on a sofa.
* Sit at a desk.
* Use a computer.
* Watch television.
* Sleep in a bed.
* Open a wardrobe.
* Use storage.
* Turn on lights.
* Use fans.
* Use air conditioning.
* Open and close curtains where appropriate.

Real object placement

Objects should have correct proportions and placement.

A television should sit on a stand or mount properly.

A laptop should be placed on a desk.

A chair should align with the desk.

A bed should have enough space around it.

Avoid floating furniture, clipping, overlapping objects and badly arranged interiors.

⸻

11. UNIQUE PLACE NAMES AND WORLD IDENTITY

Review the current destination list shown in the screenshots.

I want the world to have a naming identity that people remember.

Do not use repetitive or generic naming patterns for every location.

Create a world naming guide covering:

* Districts.
* Streets.
* Residential blocks.
* Apartment buildings.
* Shops.
* Restaurants.
* Cafes.
* Parks.
* Forests.
* Stations.
* Hotels.
* Recreation centres.
* Landmarks.
* Public spaces.

Names should feel like they belong to the same fictional world while remaining varied.

Some names can be playful. Others can be elegant, familiar, funny or slightly unusual.

A location should feel like a place with a history and personality.

Preserve established names unless there is a clear reason to propose a change.

Create a proper naming map before changing existing data, so the world does not end up with inconsistent names across the map, menus, dialogue and missions.

⸻

12. THE AI COPILOT MUST FEEL LIKE PART OF ROOMATE

Build a sophisticated in-game assistant that helps players understand and enjoy the world.

I do not want a generic chatbot pasted into a corner.

It should feel like a native game feature with a distinctive personality, subtle presence and useful contextual intelligence.

The copilot should help players with:

* Understanding controls.
* Learning the game.
* Finding locations.
* Understanding the map.
* Finding activities.
* Managing their home.
* Understanding the wallet.
* Finding jobs.
* Shopping.
* Travelling.
* Vehicle ownership.
* Character customisation.
* Social interactions.
* Multiplayer.
* Explaining missions and objectives.
* Finding available features.
* Understanding game rules.

It should answer naturally and guide users through actual game flows.

Contextual assistance

Where appropriate and permitted, the copilot can understand the player’s current context.

For example:

* If the player is near a motorcycle, explain how to mount it.
* If the player has bought a bike but has not used it, explain where to find it.
* If the player is lost, offer navigation help.
* If the player is in a shop, explain the available purchase process.
* If the player is new, provide a short useful introduction.
* If the player is low on money, explain legitimate earning opportunities.
* If the player is in a forest, suggest relevant activities.

The copilot must use real game state. It must not invent money balances, owned vehicles, destinations, available missions or completed activities.

It must never spend money, purchase an item, send a message or perform another consequential action without the player’s explicit confirmation.

Give the assistant an approachable ROOMATE personality. It can be funny, helpful, witty and memorable without becoming annoying.

⸻

13. IN-GAME HELP, BUG REPORTING AND SUPPORT

Every player should have an easy way to ask for help or report a problem.

Create a compact support entry point that is accessible during gameplay.

Players should be able to:

* Report a bug.
* Report a broken interaction.
* Report a visual problem.
* Ask a question.
* Submit feedback.
* Report inappropriate behaviour where applicable.
* Request assistance.

When a report is submitted, capture useful context where appropriate and with clear privacy controls:

* Game version.
* Device type.
* Current location.
* Relevant interaction.
* Time of report.
* Optional screenshot.
* Optional diagnostic information.

Give the player a confirmation and a way to track the status of their request.

Build an actual support workflow for the admin team. Do not make a button that only displays a success message without saving the report.

⸻

14. ADMIN PANEL AND MODERATION EXPERIENCE

The admin panel needs to become a proper management environment.

Consider:

* Player management.
* Moderator management.
* Role-based permissions.
* Reports.
* Support tickets.
* Bug reports.
* User safety.
* Content management.
* Economy monitoring.
* Transactions.
* Inventory issues.
* Vehicle ownership issues.
* World events.
* Player sessions.
* Analytics.
* Activity logs.
* Configuration.
* Announcements.
* Rewards.
* Moderation actions.
* Audit history.

Support multiple staff members with different roles.

Do not give every moderator full administrator access.

Use permission checks on the server, not merely hidden frontend buttons.

Record sensitive actions in audit logs.

Make it clear who performed an action, when it happened and what changed.

Create a useful dashboard that helps staff understand what needs attention without overwhelming them.

⸻

15. ECONOMY, INVENTORY AND PERSISTENCE

All important player actions must connect to real game state.

If a player buys a motorcycle:

* The correct amount is deducted.
* Ownership is saved.
* The vehicle is added to the garage.
* The vehicle can be found.
* The vehicle can be used.
* The transaction is recorded.

If a player equips slippers:

* Ownership is checked.
* The character model updates.
* The equipped state is saved.
* The inventory remains accurate.

If a player parks a vehicle:

* Its location or parking state is saved appropriately.
* It can be retrieved.
* The system prevents duplicate ownership or invalid state.

Use server-side validation, reliable persistence, transaction safety and appropriate error handling.

Never trust the frontend alone for money, purchases, rewards or ownership.

Avoid duplicate purchases caused by repeated clicks or network retries.

Do not show successful results before the underlying action has actually succeeded.

⸻

16. STORY MODE AND MEMORABLE WORLD EXPERIENCES

ROOMATE needs a compelling story experience that uses the world and its characters.

Develop an original narrative that fits the game’s identity.

Include:

* Memorable characters.
* Strong personalities.
* Meaningful dialogue.
* Missions.
* Side stories.
* Player choices.
* Consequences.
* Relationships.
* Funny situations.
* Emotional moments.
* Rewards.
* Progression.
* Save state.
* Replay opportunities.

The story should be connected to the actual world, buildings, characters, activities and systems.

Do not create a separate menu-based story that has no relationship with gameplay.

Assign a clearly owned story-mode workstream. Preserve the existing agent structure and avoid uncontrolled agent creation.

⸻

17. HUMOUR AND THE ROOMATE PERSONALITY

The game should be funny across the whole experience.

Comedy should arise naturally from characters, activities, relationships, unexpected events and everyday life.

Examples:

* A roommate finishing the last food and pretending not to know what happened.
* A character trying to fix something and making it worse.
* A neighbour who always has an opinion.
* Funny messages.
* Awkward conversations.
* Unusual but believable street encounters.
* Funny reactions to weather.
* Work situations.
* Shopping decisions.
* Vehicle mishaps.
* Friendly teasing.
* Household misunderstandings.

Use different comedic styles and character personalities.

Avoid repeating the same jokes or filling every screen with memes.

The humour must be integrated into actual game events. Do not invent financial transactions, purchases or achievements just to create a joke.

The game should remain warm, funny, unpredictable and enjoyable.

⸻

18. SELF-TESTING AND QUALITY CONTROL

This section is mandatory.

I am providing screenshots and recordings so you can inspect your own work.

You and your agents must review the actual game yourselves, identify problems and fix them.

Do not wait for me to point out every defect.

For every important flow, test the entire journey.

Required test journeys

Character creation

* Enter the game.
* Open character creation.
* Change appearance.
* Preview clothing.
* Equip an item.
* Save.
* Exit.
* Re-enter.
* Confirm the character remains correct.

Footwear

* Start wearing shoes.
* Approach a suitable location.
* Select slippers.
* Perform the physical changing animation.
* Confirm the visible model updates.
* Confirm the inventory and equipped state.

Motorcycle

* Browse the shop.
* Preview a motorcycle.
* Purchase it.
* Confirm the wallet deduction.
* Confirm ownership.
* Find the motorcycle.
* Approach it.
* Mount it.
* Drive.
* Stop.
* Dismount.
* Park it.
* Leave the area.
* Return and confirm the motorcycle is still in the correct state.

Camera

* Switch between first-person and third-person.
* Zoom in and out.
* Rotate.
* Look up and down.
* Enter a building.
* Walk through a narrow corridor.
* Climb stairs.
* Enter a vehicle.
* Exit a vehicle.
* Visit a forest.
* Test overhead view.
* Confirm the camera never becomes trapped or unusable.

Social interaction

* Approach another character.
* Open interaction options.
* Select a conversation.
* Confirm both characters position themselves correctly.
* Confirm animations and dialogue work.
* Confirm the interaction ends cleanly.

Destination navigation

* Open the map.
* Select a destination.
* Review its details.
* Choose a travel method.
* Navigate.
* Arrive.
* Confirm the destination contains actual activities.

Support

* Submit a bug report.
* Confirm it is saved.
* Open the admin queue.
* Review it.
* Change its status.
* Confirm the player can see the appropriate update.

Visual inspection

After each meaningful development stage:

1. Open the actual game.
2. Inspect the experience on mobile.
3. Inspect landscape gameplay.
4. Inspect desktop or tablet where supported.
5. Capture screenshots or screen recordings.
6. Look for visual defects.
7. Look for awkward transitions.
8. Look for bad proportions.
9. Look for clipping.
10. Look for missing actions.
11. Look for confusing menus.
12. Fix the problems.
13. Test again.

Do not accept an implementation simply because the code compiles.

Do not call something complete because a button is visible.

Do not call a vehicle feature complete because a vehicle model appears in a shop.

Do not call an animation complete because the character changes pose.

The complete user journey is the acceptance standard.

⸻

19. CONTINUOUS ROADMAP AND AGENT RESPONSIBILITY

Keep the project roadmap updated continuously as work progresses.

Every major requirement should have:

* An owner.
* A priority.
* A status.
* Dependencies.
* Acceptance criteria.
* Testing evidence.
* Known limitations.
* Next action.

Use the agreed statuses:

* Not started.
* In progress.
* Blocked.
* Implemented.
* Tested.
* Needs improvement.

If a feature is only partially implemented, say so.

If an asset is temporary, label it as temporary.

If an animation is missing, do not mark the flow complete.

If something is blocked, explain the actual blocker and the next action needed.

Keep the existing two-agent structure coordinated:

Agent 1 — World and Gameplay
Owns world construction, characters, animation, NPCs, interactions, vehicles, buildings, transport, activities and simulation.

Agent 2 — Frontend and Experience
Owns all screens, menus, HUD, character creation, phone, map, social features, responsive layouts, support UI and player-facing flows.

Story mode should have a clearly assigned owner and integration plan.

Agents must coordinate through agreed interfaces and avoid conflicting edits.

Both agents must acknowledge the canonical ROOMATE vision in the actual project task/status documentation.

⸻

20. FINAL QUALITY STANDARD

I want you to think about all the small things that make an ordinary game feel extraordinary.

The way a character bends down.

The way a motorcycle is mounted.

The way a door opens.

The way the camera follows.

The way a player finds a parking space.

The way a forest looks from a distance.

The way sunlight enters a room.

The way a character reacts to a friend.

The way a menu opens without covering the world.

The way a destination feels different from the previous one.

The way a player understands what to do without needing to read a long explanation.

The way every action produces a believable result.

These details are not optional decoration. They are what make the experience convincing.

I want you to think like a game director, gameplay designer, technical artist, animator, UX designer, world builder, systems engineer and QA lead.

Do not merely implement the examples in this document. Use them to understand the quality standard, then inspect the entire game and identify other missing details.

Build the systems in a sensible order. Prioritise the complete core experience, but do not ignore the larger vision.

I do not expect you to pretend that a huge amount of work can be completed instantly. I expect disciplined, continuous progress, excellent decisions, honest status reporting and a visible improvement in every completed stage.

When I open the game to test the next build, I want to feel that I have entered a substantially different and more complete ROOMATE experience.

MAKE THE CHARACTERS FEEL ALIVE. MAKE THE WORLD FEEL REAL. MAKE EVERY INTERACTION MATTER. MAKE THE EXPERIENCE FEEL LIKE ROOMATE.

ROOMATE — DEEP GAMEPLAY REALISM, CHARACTER ANIMATION, VEHICLE OWNERSHIP, WORLD DETAIL AND IMMERSION

THIS IS A CONTINUATION OF THE FULL ROOMATE TRANSFORMATION

Read this alongside the previous ROOMATE upgrade prompt and the screenshots attached to this Claude conversation.

I want you to go deeper than visual redesign. The objective is to make the actual gameplay feel substantially more believable, complete, satisfying and enjoyable.

A beautiful interface cannot compensate for characters that do not behave naturally, vehicles that cannot be used properly, environments that feel unfinished or interactions that simply display text without physically happening.

Think through the experience as if you were designing a complete life simulation with a professional multidisciplinary game team.

I want you to identify the missing details yourself. Do not wait for me to list every single possible interaction.

The instruction is to think ahead, inspect the current build, identify missing flows, design them properly, implement them and test them.

⸻

1. CHARACTER INTERACTION MUST FEEL PHYSICAL

One of the most important improvements is making every interaction feel like the character is genuinely performing an action.

Look at the attached screenshots showing the raccoon interacting with another character.

The dialogue and action options are a useful foundation, but the entire experience needs better positioning, animation, timing and visual feedback.

When a player chooses an action, the game should not simply show a message or change a status bar.

The character must physically perform the action.

Example: putting on slippers

Imagine the character is wearing shoes and the player selects an option to change into slippers.

The correct flow should be:

1. Check that the player owns the slippers.
2. Check that the character is wearing footwear that can be changed.
3. Present the correct action.
4. The character moves to a suitable position if necessary.
5. The character bends down naturally.
6. The character reaches towards the footwear.
7. The character removes the shoes.
8. The shoes are placed in a suitable location or returned to the appropriate storage state.
9. The character picks up the slippers.
10. The character puts them on.
11. The character stands up naturally.
12. The visible character model updates.
13. The inventory and equipped state update.
14. The action completes with appropriate feedback.

The character should not simply switch from shoes to slippers instantly.

If the character cannot perform the full animation because of a technical limitation, build the best coherent animation available rather than pretending that the physical action happened.

Other physical interaction examples

Using a bed

* Approach the bed.
* Find a valid side.
* Align with the bed.
* Sit or climb onto it.
* Lie down.
* Adjust posture.
* Sleep.
* Wake up and get out properly.

Using a chair

* Approach the chair.
* Align with it.
* Turn naturally.
* Sit down.
* Remain seated during the activity.
* Stand up naturally.

Washing a plate

* Pick up the plate if needed.
* Move to the sink.
* Position the character correctly.
* Turn on the tap.
* Wash the plate.
* Finish and place it in the appropriate location.
* Update cleanliness and household state.

Cooking

* Move to the kitchen.
* Select the appropriate recipe.
* Gather ingredients if required.
* Use the counter, cooker or relevant appliance.
* Play the correct cooking animation.
* Show the actual food preparation process.
* Finish the meal.
* Update food state, inventory and cleanliness.

Cleaning

* Detect the dirty object or area.
* Move close enough.
* Select the correct tool.
* Perform the appropriate animation.
* Show the mess gradually disappearing.
* Update the environment state.

Using a phone

* Character takes out the phone.
* Holds it correctly.
* Looks at the screen.
* Uses it.
* Puts it away.

Opening a door

* Approach the correct side.
* Reach for the handle.
* Open it.
* Walk through.
* Close it where appropriate.

Build a reusable interaction framework with animation definitions, target positions, interaction states, interruption handling, completion events and failure handling.

The character should not be forced to teleport into an animation or snap into unnatural positions.

⸻

2. CHARACTER PERSONALITY, EXPRESSIONS AND REACTIONS

The raccoons should become memorable.

Improve their idle behaviour, reactions, expressions, body language and social presence.

Examples:

* Looking around when idle.
* Shifting weight.
* Looking at nearby people.
* Reacting to a sudden sound.
* Smiling when happy.
* Looking disappointed when something goes wrong.
* Showing confusion.
* Laughing.
* Celebrating.
* Reacting to hunger.
* Reacting to tiredness.
* Reacting to cold or heat.
* Showing embarrassment.
* Reacting to compliments.
* Reacting to teasing.
* Reacting when another character approaches.
* Responding differently depending on their relationship.

Avoid making every character use the same reaction.

Give characters distinct personalities and conversational styles.

A dramatic character should not behave exactly like a quiet, unbothered character.

Personality should influence dialogue, gestures, reactions, routines and social preferences.

Social interaction flow

When approaching another character:

1. Identify the target.
2. Show the correct interaction indicator.
3. Open a compact interaction menu.
4. Present contextually valid actions.
5. Show useful information about the character where appropriate.
6. Let the player choose.
7. Position both characters correctly.
8. Play the appropriate animation and dialogue.
9. Update relationship and conversation state.
10. Allow the interaction to end naturally.

Add greetings, introductions, conversations, jokes, compliments, friendly teasing, invitations, requests, arguments and other appropriate social actions.

The interaction should feel like two characters communicating, not two static models displaying text.

⸻

3. FIRST-PERSON EYES VIEW AND THIRD-PERSON CHARACTER VIEW

I specifically want two distinct ways of experiencing the game.

View A: Eyes / first-person view

The player sees the world from the character’s eye position.

The playable character should not be visible as a full body in front of the camera.

The view should:

* Follow the character’s head or eye position appropriately.
* Move smoothly.
* Allow looking left and right.
* Allow looking up and down.
* Respond to player controls.
* Have sensible collision.
* Work inside buildings.
* Work outdoors.
* Avoid clipping into objects.
* Transition naturally when the character interacts with objects.

For suitable interactions, show the character’s hands or arms where technically possible.

For example, if the character picks something up, the object should appear in the appropriate position relative to the first-person camera and animation.

View B: Third-person back view

Show the character from behind.

The player should be able to see the raccoon walking, running, turning, interacting and exploring.

The camera should follow smoothly and maintain useful framing.

Additional viewing options

Add:

* Close third-person.
* Normal third-person.
* Wide third-person.
* High-angle.
* Overhead.
* Isometric.
* Free camera.
* Useful camera presets.

Allow zooming in and out and camera rotation.

Make camera controls discoverable without filling the screen with controls.

When a player enters a vehicle, use a suitable vehicle camera. When they exit, return smoothly to their previous preferred view.

Allow camera transitions during interactions without losing player control unnecessarily.

⸻

4. WALKING, RUNNING AND MOVEMENT CONTROL

Players must have proper control over movement speed.

Implement distinct movement states:

* Slow walk.
* Normal walk.
* Brisk walk.
* Jog.
* Run.
* Sprint.

The player should be able to control the speed using the appropriate input for the device.

For mobile, consider an analog joystick with variable movement intensity and a separate sprint control.

For desktop, support keyboard and mouse controls.

For controllers, support suitable analog input and configurable buttons where supported.

Movement should have:

* Smooth acceleration.
* Smooth deceleration.
* Natural turning.
* Correct animation blending.
* Responsive direction changes.
* Sensible collision.
* Appropriate movement around furniture.
* Stair navigation.
* Slope handling.
* Crowd navigation.
* Indoor and outdoor consistency.

Do not make movement feel excessively heavy or slow.

Do not make sprinting look like ordinary walking at a higher speed.

The character’s body movement must match the speed.

The camera should also respond naturally to different movement speeds without making the player uncomfortable.

⸻

5. COMPLETE VEHICLE OWNERSHIP AND DRIVING EXPERIENCE

This is a priority.

I showed you the current vehicle shop and the motorcycle purchase flow.

The player should not buy a bike and then discover that there is no proper way to use it.

Buying a vehicle is only the beginning of the experience.

Build the complete vehicle lifecycle.

A. Purchase

* Browse vehicles.
* Filter by category.
* Preview the vehicle.
* Inspect its design.
* See the price.
* See the specifications.
* Compare options.
* Purchase after confirmation.
* Validate the wallet balance.
* Deduct the correct amount.
* Save vehicle ownership.
* Add it to the player’s garage.

B. Finding the vehicle

After purchase, the player needs to know where the vehicle is.

Provide a clear garage or owned-vehicles area.

Allow the player to:

* View owned vehicles.
* See their current location.
* Navigate to the vehicle.
* Request a vehicle delivery or retrieval only if that system exists.
* Identify which vehicle is currently active.
* Rename or customise where supported.
* View its condition and fuel or energy state if implemented.

Do not create fake vehicle locations.

C. Approaching and mounting

When the player approaches an owned vehicle:

1. Detect the correct vehicle.
2. Confirm ownership or permission.
3. Show an appropriate interaction prompt.
4. Offer valid options.
5. Allow the player to mount or enter.
6. Move the character into the correct position.
7. Play a mounting or entry animation.
8. Attach the character to the correct seat or riding position.
9. Switch to the appropriate vehicle camera.
10. Activate driving controls.

For a motorcycle, the raccoon should physically approach it, mount it, sit on it, place its hands on the handlebars and place its feet appropriately.

For a bicycle, use a suitable riding posture and pedalling animation.

For a car, use an appropriate door-opening and entering animation, seat position, door-closing flow and driving pose.

Do not merely move the character model on top of the vehicle.

D. Driving

Vehicles must be genuinely controllable.

Implement:

* Acceleration.
* Braking.
* Reverse where appropriate.
* Steering.
* Turning.
* Wheel rotation.
* Suspension behaviour.
* Collision.
* Vehicle sounds.
* Lights.
* Appropriate handling for different vehicle types.
* Sensible road navigation.
* Parking.
* Entry and exit.

A motorcycle should handle differently from a car.

A bicycle should feel different from a scooter.

A sports car should not behave exactly like a van.

E. Dismounting

The player must be able to stop and get off.

For a motorcycle:

* Stop safely.
* Play the dismount animation.
* Place the character beside the bike.
* Return control to the character.
* Keep the vehicle in the world.

For a car:

* Stop.
* Open the appropriate door.
* Exit.
* Close the door where appropriate.
* Return to normal character movement.

F. Parking and vehicle storage

Create a proper parking system.

Players should be able to park owned vehicles in appropriate locations.

Consider:

* Street parking.
* Designated parking spaces.
* Home garages.
* Apartment parking.
* Public parking areas.
* Vehicle storage facilities.
* Motorcycle parking.
* Bicycle racks.
* Vehicle retrieval.

Where parking is restricted or unsafe, communicate that clearly.

For players who own lower-tier vehicles or cannot afford private parking, provide sensible lower-cost parking options.

Do not create a system where a player buys a motorcycle and has nowhere reasonable to leave it.

Vehicle ownership should create a useful, enjoyable and persistent experience.

G. Vehicle condition and maintenance

Where appropriate, introduce:

* Fuel or energy.
* Vehicle condition.
* Repair.
* Cleaning.
* Parking fees.
* Storage.
* Insurance or ownership documentation only if the game economy supports it.
* Theft or recovery only if the feature can be designed fairly.

Keep these systems understandable. Do not turn ordinary driving into an annoying list of chores.

⸻

6. VEHICLE DESIGN QUALITY

The vehicle models in the current screenshots look too basic.

This is an area where visual quality will make a huge difference.

Create an original vehicle design family with different proportions and silhouettes.

Include:

* Bicycles.
* Scooters.
* Motorcycles.
* Compact cars.
* Hatchbacks.
* Sedans.
* Executive sedans.
* SUVs.
* Pickup trucks.
* Vans.
* Taxis.
* Police vehicles.
* Ambulances.
* Fire service vehicles.
* Sports cars.
* Luxury cars.
* Supercars.

Make each category recognisable.

A compact city car should not look like a small box with four wheels.

A supercar should have a low stance, purposeful proportions, detailed lights, suitable wheels and a distinctive body.

A van should have a different cabin and body design.

A police vehicle should be recognisable through its appropriate visual treatment without copying protected real-world branding.

Do not use Ferrari, Lamborghini or other manufacturer logos without permission. Use original designs inspired by broad automotive design categories rather than direct replicas.

Vehicle detail checklist

* Correct wheel proportions.
* Rounded tyres.
* Realistic wheel arches.
* Detailed headlights.
* Tail lights.
* Windows.
* Windscreens.
* Mirrors.
* Door seams.
* Handles.
* Grilles.
* Bumpers.
* Rooflines.
* Interiors.
* Seats.
* Steering wheels.
* Dashboard details.
* Number plates using fictional game-world styling.
* Proper paint materials.
* Reflections where suitable.
* Correct ground contact.

Use suitable licensed assets or original models. Inspect licences, quality, scale, materials and performance before importing anything.

Do not fill the world with placeholder vehicles and then call the vehicle system finished.

⸻

7. POLICE, TRAIN STATIONS AND MORE TRANSPORT EXPERIENCES

Expand the city with functional public services and travel options.

Police system

Create a proper police station with:

* Exterior design.
* Reception.
* Public access.
* Offices.
* Staff.
* Interview or report areas where suitable.
* Police vehicles.
* Parking.
* Appropriate NPC routines.

If police gameplay is introduced, make it coherent and proportionate to ROOMATE’s life-simulation identity.

Do not simply add police buildings as decoration.

Train stations

Build proper train stations and railway experiences.

Include:

* Station entrances.
* Ticket purchase.
* Ticket validation where suitable.
* Departure information.
* Waiting areas.
* Platforms.
* Trains.
* Boarding.
* Seating.
* Journey transitions.
* Arrival stations.
* Destination information.

Players should have meaningful travel alternatives to flying.

Other transport

Explore:

* Buses.
* Taxis.
* Ride-hailing.
* Ferries.
* Boats.
* Motorcycles.
* Bicycles.
* Scooters.
* Private cars.
* Walking routes.

Make each transport option useful and appropriately priced.

Airport and flights

Retain and improve the broader airport vision:

* Browse destinations.
* Buy tickets.
* Check in.
* Handle baggage.
* Pass through the appropriate airport flow.
* Board.
* Experience the plane interior.
* Travel.
* Arrive at the destination.

Keep the experience streamlined enough that travel is enjoyable rather than tedious.

⸻

8. PARACHUTING, RECREATION AND ADVENTURE

Introduce activities that make the world memorable.

Consider:

* Parachuting.
* Scenic viewpoints.
* Hiking.
* Forest exploration.
* Camping.
* Swimming.
* Boating.
* Cycling.
* Sports.
* Fitness.
* Recreation centres.
* Social events.
* Photography.
* Outdoor challenges.
* Community activities.

Parachuting should have a proper flow:

1. Find an available activity.
2. Read the relevant information.
3. Confirm participation.
4. Reach the launch location.
5. Equip the appropriate equipment.
6. Start the activity.
7. Experience the jump.
8. Control movement during descent where suitable.
9. Deploy the parachute.
10. Land safely.
11. Complete the activity and receive the correct result or reward.

Make it fun, visually exciting and safe within the fictional game world.

Do not add buttons for activities that do not exist.

⸻

9. FORESTS, WILDLIFE AND NATURAL WORLD QUALITY

I want the rural and forest environments to be genuinely beautiful.

Think about the feeling of walking into a large, peaceful forest.

Build:

* Tall trees with distinct shapes.
* Dense and sparse vegetation.
* Forest clearings.
* Natural paths.
* Hills.
* Rocks.
* Streams.
* Ponds.
* Waterfalls where appropriate.
* Wildflowers.
* Grass variation.
* Bushes.
* Fallen branches.
* Natural ground variation.
* Distant landscape silhouettes.
* Atmospheric lighting.

Add appropriate wildlife:

* Birds.
* Butterflies.
* Small animals.
* Other suitable forest creatures.

Animals should have believable behaviour.

They should move, rest, react to the player, search for food or interact with their environment where appropriate.

Do not make every animal stand motionless as decoration.

Make forests feel different at different times of day and in different weather.

Create places where players naturally want to stop, look around and take screenshots.

⸻

10. BUILDING FLOWS, FLATS AND INTERIORS

Buildings should feel like real places rather than empty boxes.

Improve:

* Building entrances.
* Doors.
* Corridors.
* Stairs.
* Lifts.
* Floor navigation.
* Apartments.
* Rooms.
* Kitchens.
* Bathrooms.
* Bedrooms.
* Living rooms.
* Balconies.
* Shared spaces.
* Furniture placement.
* Lighting.
* Windows.
* Decor.
* Storage.

The player should understand how to enter a building, move around it and use its facilities.

Multi-floor buildings

Provide clear floor navigation.

The camera and character should move correctly between floors.

Do not let players fall through floors, get trapped in walls or lose track of their location.

Furniture interactions

Furniture should support appropriate actions.

Examples:

* Sit on a sofa.
* Sit at a desk.
* Use a computer.
* Watch television.
* Sleep in a bed.
* Open a wardrobe.
* Use storage.
* Turn on lights.
* Use fans.
* Use air conditioning.
* Open and close curtains where appropriate.

Real object placement

Objects should have correct proportions and placement.

A television should sit on a stand or mount properly.

A laptop should be placed on a desk.

A chair should align with the desk.

A bed should have enough space around it.

Avoid floating furniture, clipping, overlapping objects and badly arranged interiors.

⸻

11. UNIQUE PLACE NAMES AND WORLD IDENTITY

Review the current destination list shown in the screenshots.

I want the world to have a naming identity that people remember.

Do not use repetitive or generic naming patterns for every location.

Create a world naming guide covering:

* Districts.
* Streets.
* Residential blocks.
* Apartment buildings.
* Shops.
* Restaurants.
* Cafes.
* Parks.
* Forests.
* Stations.
* Hotels.
* Recreation centres.
* Landmarks.
* Public spaces.

Names should feel like they belong to the same fictional world while remaining varied.

Some names can be playful. Others can be elegant, familiar, funny or slightly unusual.

A location should feel like a place with a history and personality.

Preserve established names unless there is a clear reason to propose a change.

Create a proper naming map before changing existing data, so the world does not end up with inconsistent names across the map, menus, dialogue and missions.

⸻

12. THE AI COPILOT MUST FEEL LIKE PART OF ROOMATE

Build a sophisticated in-game assistant that helps players understand and enjoy the world.

I do not want a generic chatbot pasted into a corner.

It should feel like a native game feature with a distinctive personality, subtle presence and useful contextual intelligence.

The copilot should help players with:

* Understanding controls.
* Learning the game.
* Finding locations.
* Understanding the map.
* Finding activities.
* Managing their home.
* Understanding the wallet.
* Finding jobs.
* Shopping.
* Travelling.
* Vehicle ownership.
* Character customisation.
* Social interactions.
* Multiplayer.
* Explaining missions and objectives.
* Finding available features.
* Understanding game rules.

It should answer naturally and guide users through actual game flows.

Contextual assistance

Where appropriate and permitted, the copilot can understand the player’s current context.

For example:

* If the player is near a motorcycle, explain how to mount it.
* If the player has bought a bike but has not used it, explain where to find it.
* If the player is lost, offer navigation help.
* If the player is in a shop, explain the available purchase process.
* If the player is new, provide a short useful introduction.
* If the player is low on money, explain legitimate earning opportunities.
* If the player is in a forest, suggest relevant activities.

The copilot must use real game state. It must not invent money balances, owned vehicles, destinations, available missions or completed activities.

It must never spend money, purchase an item, send a message or perform another consequential action without the player’s explicit confirmation.

Give the assistant an approachable ROOMATE personality. It can be funny, helpful, witty and memorable without becoming annoying.

⸻

13. IN-GAME HELP, BUG REPORTING AND SUPPORT

Every player should have an easy way to ask for help or report a problem.

Create a compact support entry point that is accessible during gameplay.

Players should be able to:

* Report a bug.
* Report a broken interaction.
* Report a visual problem.
* Ask a question.
* Submit feedback.
* Report inappropriate behaviour where applicable.
* Request assistance.

When a report is submitted, capture useful context where appropriate and with clear privacy controls:

* Game version.
* Device type.
* Current location.
* Relevant interaction.
* Time of report.
* Optional screenshot.
* Optional diagnostic information.

Give the player a confirmation and a way to track the status of their request.

Build an actual support workflow for the admin team. Do not make a button that only displays a success message without saving the report.

⸻

14. ADMIN PANEL AND MODERATION EXPERIENCE

The admin panel needs to become a proper management environment.

Consider:

* Player management.
* Moderator management.
* Role-based permissions.
* Reports.
* Support tickets.
* Bug reports.
* User safety.
* Content management.
* Economy monitoring.
* Transactions.
* Inventory issues.
* Vehicle ownership issues.
* World events.
* Player sessions.
* Analytics.
* Activity logs.
* Configuration.
* Announcements.
* Rewards.
* Moderation actions.
* Audit history.

Support multiple staff members with different roles.

Do not give every moderator full administrator access.

Use permission checks on the server, not merely hidden frontend buttons.

Record sensitive actions in audit logs.

Make it clear who performed an action, when it happened and what changed.

Create a useful dashboard that helps staff understand what needs attention without overwhelming them.

⸻

15. ECONOMY, INVENTORY AND PERSISTENCE

All important player actions must connect to real game state.

If a player buys a motorcycle:

* The correct amount is deducted.
* Ownership is saved.
* The vehicle is added to the garage.
* The vehicle can be found.
* The vehicle can be used.
* The transaction is recorded.

If a player equips slippers:

* Ownership is checked.
* The character model updates.
* The equipped state is saved.
* The inventory remains accurate.

If a player parks a vehicle:

* Its location or parking state is saved appropriately.
* It can be retrieved.
* The system prevents duplicate ownership or invalid state.

Use server-side validation, reliable persistence, transaction safety and appropriate error handling.

Never trust the frontend alone for money, purchases, rewards or ownership.

Avoid duplicate purchases caused by repeated clicks or network retries.

Do not show successful results before the underlying action has actually succeeded.

⸻

16. STORY MODE AND MEMORABLE WORLD EXPERIENCES

ROOMATE needs a compelling story experience that uses the world and its characters.

Develop an original narrative that fits the game’s identity.

Include:

* Memorable characters.
* Strong personalities.
* Meaningful dialogue.
* Missions.
* Side stories.
* Player choices.
* Consequences.
* Relationships.
* Funny situations.
* Emotional moments.
* Rewards.
* Progression.
* Save state.
* Replay opportunities.

The story should be connected to the actual world, buildings, characters, activities and systems.

Do not create a separate menu-based story that has no relationship with gameplay.

Assign a clearly owned story-mode workstream. Preserve the existing agent structure and avoid uncontrolled agent creation.

⸻

17. HUMOUR AND THE ROOMATE PERSONALITY

The game should be funny across the whole experience.

Comedy should arise naturally from characters, activities, relationships, unexpected events and everyday life.

Examples:

* A roommate finishing the last food and pretending not to know what happened.
* A character trying to fix something and making it worse.
* A neighbour who always has an opinion.
* Funny messages.
* Awkward conversations.
* Unusual but believable street encounters.
* Funny reactions to weather.
* Work situations.
* Shopping decisions.
* Vehicle mishaps.
* Friendly teasing.
* Household misunderstandings.

Use different comedic styles and character personalities.

Avoid repeating the same jokes or filling every screen with memes.

The humour must be integrated into actual game events. Do not invent financial transactions, purchases or achievements just to create a joke.

The game should remain warm, funny, unpredictable and enjoyable.

⸻

18. SELF-TESTING AND QUALITY CONTROL

This section is mandatory.

I am providing screenshots and recordings so you can inspect your own work.

You and your agents must review the actual game yourselves, identify problems and fix them.

Do not wait for me to point out every defect.

For every important flow, test the entire journey.

Required test journeys

Character creation

* Enter the game.
* Open character creation.
* Change appearance.
* Preview clothing.
* Equip an item.
* Save.
* Exit.
* Re-enter.
* Confirm the character remains correct.

Footwear

* Start wearing shoes.
* Approach a suitable location.
* Select slippers.
* Perform the physical changing animation.
* Confirm the visible model updates.
* Confirm the inventory and equipped state.

Motorcycle

* Browse the shop.
* Preview a motorcycle.
* Purchase it.
* Confirm the wallet deduction.
* Confirm ownership.
* Find the motorcycle.
* Approach it.
* Mount it.
* Drive.
* Stop.
* Dismount.
* Park it.
* Leave the area.
* Return and confirm the motorcycle is still in the correct state.

Camera

* Switch between first-person and third-person.
* Zoom in and out.
* Rotate.
* Look up and down.
* Enter a building.
* Walk through a narrow corridor.
* Climb stairs.
* Enter a vehicle.
* Exit a vehicle.
* Visit a forest.
* Test overhead view.
* Confirm the camera never becomes trapped or unusable.

Social interaction

* Approach another character.
* Open interaction options.
* Select a conversation.
* Confirm both characters position themselves correctly.
* Confirm animations and dialogue work.
* Confirm the interaction ends cleanly.

Destination navigation

* Open the map.
* Select a destination.
* Review its details.
* Choose a travel method.
* Navigate.
* Arrive.
* Confirm the destination contains actual activities.

Support

* Submit a bug report.
* Confirm it is saved.
* Open the admin queue.
* Review it.
* Change its status.
* Confirm the player can see the appropriate update.

Visual inspection

After each meaningful development stage:

1. Open the actual game.
2. Inspect the experience on mobile.
3. Inspect landscape gameplay.
4. Inspect desktop or tablet where supported.
5. Capture screenshots or screen recordings.
6. Look for visual defects.
7. Look for awkward transitions.
8. Look for bad proportions.
9. Look for clipping.
10. Look for missing actions.
11. Look for confusing menus.
12. Fix the problems.
13. Test again.

Do not accept an implementation simply because the code compiles.

Do not call something complete because a button is visible.

Do not call a vehicle feature complete because a vehicle model appears in a shop.

Do not call an animation complete because the character changes pose.

The complete user journey is the acceptance standard.

⸻

19. CONTINUOUS ROADMAP AND AGENT RESPONSIBILITY

Keep the project roadmap updated continuously as work progresses.

Every major requirement should have:

* An owner.
* A priority.
* A status.
* Dependencies.
* Acceptance criteria.
* Testing evidence.
* Known limitations.
* Next action.

Use the agreed statuses:

* Not started.
* In progress.
* Blocked.
* Implemented.
* Tested.
* Needs improvement.

If a feature is only partially implemented, say so.

If an asset is temporary, label it as temporary.

If an animation is missing, do not mark the flow complete.

If something is blocked, explain the actual blocker and the next action needed.

Keep the existing two-agent structure coordinated:

Agent 1 — World and Gameplay
Owns world construction, characters, animation, NPCs, interactions, vehicles, buildings, transport, activities and simulation.

Agent 2 — Frontend and Experience
Owns all screens, menus, HUD, character creation, phone, map, social features, responsive layouts, support UI and player-facing flows.

Story mode should have a clearly assigned owner and integration plan.

Agents must coordinate through agreed interfaces and avoid conflicting edits.

Both agents must acknowledge the canonical ROOMATE vision in the actual project task/status documentation.

⸻

20. FINAL QUALITY STANDARD

I want you to think about all the small things that make an ordinary game feel extraordinary.

The way a character bends down.

The way a motorcycle is mounted.

The way a door opens.

The way the camera follows.

The way a player finds a parking space.

The way a forest looks from a distance.

The way sunlight enters a room.

The way a character reacts to a friend.

The way a menu opens without covering the world.

The way a destination feels different from the previous one.

The way a player understands what to do without needing to read a long explanation.

The way every action produces a believable result.

These details are not optional decoration. They are what make the experience convincing.

I want you to think like a game director, gameplay designer, technical artist, animator, UX designer, world builder, systems engineer and QA lead.

Do not merely implement the examples in this document. Use them to understand the quality standard, then inspect the entire game and identify other missing details.

Build the systems in a sensible order. Prioritise the complete core experience, but do not ignore the larger vision.

I do not expect you to pretend that a huge amount of work can be completed instantly. I expect disciplined, continuous progress, excellent decisions, honest status reporting and a visible improvement in every completed stage.

When I open the game to test the next build, I want to feel that I have entered a substantially different and more complete ROOMATE experience.

MAKE THE CHARACTERS FEEL ALIVE. MAKE THE WORLD FEEL REAL. MAKE EVERY INTERACTION MATTER. MAKE THE EXPERIENCE FEEL LIKE ROOMATE.

ROOMATE — COMPLETE GAME TRANSFORMATION

Industry-standard visual overhaul, premium frontend, living world, character quality, gameplay depth and exceptional user experience

Claude, I need you to read this entire instruction carefully, from the first line to the last. Do not skim it, extract only the easiest tasks, or treat it as a collection of optional design suggestions. Every section contains requirements that matter to the quality of ROOMATE.

This is a major product and game-quality transformation. I want you to approach it with the judgement, creativity and attention to detail of a highly experienced game studio with dedicated UI/UX designers, gameplay engineers, technical artists, animators, world designers and quality-assurance specialists.

Our current game has a foundation worth building on. I appreciate the progress already made. However, looking honestly at the current screens and gameplay, I would rate the overall presentation and experience around 2/10 compared with the standard I want us to reach. The objective is to move towards an exceptionally polished experience, targeting an 8/10 or higher in the areas we can realistically complete and verify.

I do not want a superficial reskin. I want the experience to feel as though a serious development team has spent months improving the entire product.

The player’s experience is the product. Everything else exists to make that experience possible.

The game should remain recognisably ROOMATE. Preserve its identity, humour, raccoon characters, world-building and life-simulation philosophy. Do not turn it into a generic game, a generic AI-generated 3D environment or a clone of another title.

The goal is a small game with an exceptionally rich, immersive, open-world life-simulation feeling. When I enter the game, I should immediately notice the difference.

⸻

1. FIRST, CONDUCT A COMPLETE EXPERIENCE AUDIT

Before changing anything, inspect the entire existing project and play through the actual game.

Do not judge the project only by reading code. Experience it as a player.

Inspect:

* The first page and loading experience.
* The first few seconds after entering the game.
* The play and character-creation screens.
* Every major menu and navigation path.
* The HUD and gameplay controls.
* The home, rooms, flats and building interiors.
* Streets, roads, districts and outdoor environments.
* Shops, markets, restaurants and other destinations.
* Character interactions and dialogue.
* Character movement, reactions and animations.
* Inventory, wardrobe and shopping.
* Vehicles, bicycles and transport.
* The map and destination navigation.
* Multiplayer and social features.
* Settings, notifications and other supporting screens.
* Every existing admin-facing or support-facing interface.

Use the screenshots and screen recordings supplied in this Claude conversation as actual inspection material. Review them yourself. Identify what looks wrong, what feels unfinished, what is confusing, what breaks immersion, what is poorly positioned and what is visually inconsistent.

Do not wait for me to identify every imperfection.

Create a complete visual and functional audit. Record the issues, rank them by impact, and add them to the project roadmap. Continue discovering issues throughout development.

Important: preserve what already works

Do not destroy working systems just to make the code look new.

Understand the existing architecture, assets, interactions and state management. Improve or replace components where necessary, but preserve functioning gameplay and existing progress.

Do not create duplicate systems, duplicate components, disconnected mock screens or unnecessary parallel implementations.

⸻

2. THE VISUAL DIRECTION: MAKE ROOMATE LOOK LIKE A REAL, PREMIUM GAME

The current presentation sometimes feels like a basic AI-generated game prototype. I want that impression removed.

The game needs a coherent, deliberate visual identity. Every environment, character, interface, building, vehicle, prop, animation and interaction should look as though it belongs to the same professionally directed game.

I want:

* Distinctive art direction rather than generic asset combinations.
* Consistent object proportions and scale.
* Deliberate colour relationships.
* Beautiful lighting and readable environments.
* Better material quality and surface treatment.
* More convincing geometry and silhouettes.
* Proper environmental composition.
* Thoughtful placement of props and decoration.
* Natural variation between buildings and locations.
* Carefully designed visual hierarchy.
* Stronger depth, atmosphere and sense of scale.
* Excellent animation and transitions.
* A recognisable ROOMATE personality.

Avoid the common AI-generated-game appearance: random objects, repetitive buildings, generic assets, inconsistent scale, awkward geometry, empty environments, excessive outlines, unrelated colours, primitive-looking vehicles, meaningless decorations and interfaces that look assembled from templates.

Do not simply add more objects. Design environments with intention.

A street should look planned. A home should look furnished by someone with taste. A restaurant should look like a restaurant. A shopping centre should feel like a real destination. A vehicle should have a recognisable design identity.

Every object should have a reason to exist.

Establish a consistent visual design system

Create or improve a canonical design system covering:

* Colour palette and usage.
* Typography and type hierarchy.
* Font sizes and weights.
* Spacing and alignment.
* Border and corner treatments.
* Shadows and elevation.
* Iconography.
* Buttons and interaction states.
* Cards and information panels.
* Navigation patterns.
* Modal and drawer behaviour.
* Animation and transition standards.
* Accessibility and contrast.
* Responsive breakpoints.
* Game-specific HUD conventions.

The result must be consistent without making every screen look identical.

Use the ROOMATE identity intelligently. Deep, rich colours and the existing brand character can remain, but improve the balance, refinement, readability and use of space.

⸻

3. COMPLETE FRONTEND OVERHAUL — EVERY SCREEN MATTERS

This is one of the highest-priority requirements.

I do not want you to improve only the home screen while leaving the rest of the game looking like the old prototype.

Review and redesign the entire frontend, including screens that are rarely visited.

A. First impression and starting page

The first few seconds matter enormously.

Completely rethink the opening experience:

* Brand presentation.
* Background environment.
* Logo placement and scale.
* Loading sequence.
* Main navigation.
* Play experience.
* Character-creation entry.
* Settings.
* Leaderboard.
* Returning-player experience.
* New-player onboarding.

The current starting page needs a much stronger identity. Make it feel like entering a real game world, not opening a basic website with a game in the background.

Use beautiful environmental imagery or an actual in-game scene where appropriate. Use motion carefully. Give the player a reason to be excited to enter.

Do not overload the opening screen. Premium design is about deliberate decisions, not putting everything on one page.

B. Character creation must be completely redesigned

I want a noticeably different, much more premium character-creation experience.

The current character creator should not simply receive a few extra buttons.

Build a well-designed character studio:

* Large, clear character preview.
* Smooth character rotation.
* Zoom in and out.
* Multiple preview angles.
* Clear category navigation.
* Better accessory presentation.
* Outfit combinations.
* Colour and appearance selection where supported.
* Equipped-item indicators.
* Before-and-after preview.
* Save outfit.
* Reset or undo.
* Preview before confirming.
* Clear confirmation and return flow.

The character should remain visible and properly framed while the player explores options.

Organise categories logically: body and appearance, clothing, bags, scarves, hats, glasses, chains, masks and other supported accessories.

Do not present items as random icons that do not correspond to what the character actually wears.

When a player equips an item, the 3D character must visibly wear it in the correct position and scale. A bag belongs on the character’s back. Glasses fit the face. A chain sits around the neck. A cap sits properly on the head.

Preserve ROOMATE’s original raccoon design and proportions.

C. Smaller, smarter interface

Look carefully at the current screenshots. Many buttons and panels are too large, text is unnecessarily large, and too much screen space is consumed by controls.

I want a more intelligent layout.

* Reduce oversized buttons.
* Use smaller, more refined typography where appropriate.
* Reduce unnecessary whitespace.
* Avoid giant cards that display very little information.
* Make more useful information accessible without overwhelming the player.
* Group related actions.
* Use compact menus and expandable panels.
* Make icons consistent and recognisable.
* Improve alignment and spacing.
* Use clear selected, disabled, active, loading and error states.
* Keep important actions easy to reach.
* Avoid controls covering the playable character.
* Make navigation predictable.

Do not shrink everything blindly. Text must remain readable, buttons must remain touch-friendly, and important information must retain visual priority.

Design specifically for mobile landscape gameplay, while also checking portrait screens, tablets, desktop and browser layouts.

The game should adapt intelligently rather than simply stretching the same interface.

D. Redesign every supporting interface

Review and improve:

* Phone interface.
* Wallet and banking.
* Messages and contacts.
* Friends and multiplayer.
* Notifications.
* Inventory.
* Wardrobe.
* Shopping.
* Job and career screens.
* Housing and property.
* Travel and tickets.
* World map.
* Settings.
* Leaderboards.
* Daily activities.
* Rewards and streaks.
* Profile.
* Help and reporting.
* Pause menu.
* Loading screens.
* Confirmation dialogs.
* Error and empty states.

Each interface must have a clear purpose and proper navigation. They must connect to real game state.

Do not leave placeholder buttons, fake transactions or decorative screens that do not work.

⸻

4. THE CITY MUST FEEL LIKE A REAL PLACE

The world is not just a collection of buildings around a character.

The player should feel as though they are living in a populated, functioning city.

Improve the entire environment:

* Streets and roads.
* Road widths and intersections.
* Pavements and walkways.
* Crossings and traffic markings.
* Trees and vegetation.
* Street lights.
* Benches.
* Bus stops.
* Shopfronts.
* Building entrances.
* Roadside vendors.
* Gardens and public spaces.
* Car parks.
* Residential areas.
* Commercial areas.
* City landmarks.
* Background skylines.
* Environmental depth and atmosphere.

A. District identity

Every district needs its own character, architecture, colour personality, landmarks, activities and atmosphere.

Do not make every district look like the same environment with different labels.

Develop the existing districts and their established identity. Explore better names and distinctive location identities for new places. Names should feel like places people could genuinely remember, talk about and love visiting.

Do not rename established canonical locations carelessly. Review the existing world and its naming system first. Improve weak or generic names where appropriate, and document any proposed changes before applying them.

B. Make the city visually believable

The current environments need more convincing depth and scale.

Improve:

* Building silhouettes.
* Rooflines.
* Windows and balconies.
* Building materials.
* Doors and entrances.
* Staircases and corridors.
* Exterior lighting.
* Signage and storefronts.
* Roadside details.
* Trees of different sizes and shapes.
* Grass, plants and landscaping.
* Benches, bins and street furniture.
* Traffic placement.
* Pedestrian space.
* Background buildings.
* Transitions between districts.

Trees must not look like repeated placeholders. Use variation in species, shape, height, density and placement. Design parks, gardens, roadside planting and residential landscaping with intention.

Do not scatter props randomly. Use environmental composition.

C. Urban and rural environments

The world should not feel like one continuous urban neighbourhood.

Create a meaningful contrast between:

* Dense commercial districts.
* Residential neighbourhoods.
* Quiet suburban roads.
* Modern housing estates.
* Rural roads and countryside.
* Green open spaces.
* Waterfront areas.
* Beach destinations.
* Recreational areas.
* Industrial and working areas.

Rural areas should have their own architecture, roads, scenery, vegetation, activities and atmosphere. They should not simply be empty land outside the city.

D. Homes and flats

Improve the full residential experience.

Include a variety of:

* Modern bungalows.
* Different bungalow layouts.
* Duplexes.
* Larger family homes.
* Luxury homes.
* Apartment buildings.
* Small flats.
* Larger multi-bedroom homes.
* Houses with gardens, garages and driveways.
* Homes with balconies and swimming pools where appropriate.

Homes should have different architectural styles and interiors. Avoid repeating the same house with a different colour.

Interiors should be designed room by room, with sensible furniture placement, good lighting, believable circulation and useful interactive objects.

Include living rooms, bedrooms, kitchens, bathrooms, dining areas, balconies, storage spaces and other appropriate rooms.

Furniture and appliances should be functional where the gameplay supports them. A television, laptop, fan, AC, bed, cooker, sink or washing machine should not simply be decoration if the player is expected to interact with it.

⸻

5. CHARACTERS MUST FEEL ALIVE

This is another critical area.

Improve the playable raccoons and the wider population.

The characters should not look like tiny figures moving around a 3D model.

Improve:

* Default character scale and visibility.
* Body proportions.
* Facial expressions.
* Eye direction.
* Head movement.
* Tail movement.
* Hand and paw positioning.
* Idle animations.
* Walking and running.
* Turning and stopping.
* Reactions to other characters.
* Emotional responses.
* Interaction animations.
* Social gestures.
* Character-to-object alignment.

Preserve the original ROOMATE raccoon design. Do not replace it with generic raccoons or humanoid characters.

The wider world can contain humans and animals, but the playable character identity remains the original ROOMATE raccoon.

A. Contextual animation

When a character performs an action, the animation must communicate what is happening.

Examples:

* To sit, the character approaches the seat, aligns with it and sits down.
* To sleep, the character approaches the bed, gets into the correct position and lies down.
* To cook, the character moves to the cooker or counter and performs an appropriate cooking animation.
* To wash a plate, the character approaches the sink, positions themselves correctly and performs the washing action.
* To pick something up, the character reaches for it and visibly collects it.
* To wear slippers, the character should bend down, remove or change footwear as appropriate, and visibly put the slippers on.
* To use a phone, the character should bring the phone into their hands and interact with it.
* To open a door, the character approaches it, reaches for the handle and opens it.

The action should not instantly complete with no visible movement.

B. Fix contradictory interaction options

Inspect the interaction system for nonsensical options.

For example, in the supplied gameplay screenshot, the character is already wearing shoes, yet the interaction interface offers an option to put on slippers.

That is not a good interaction flow.

The available options must reflect the character’s actual state, clothing, position, inventory and environment.

If the character is already wearing shoes, offer sensible options such as changing footwear, removing shoes or selecting another available action. Do not offer an action that contradicts the current state.

This principle applies to every interaction in the game.

C. Interaction quality

Every contextual interaction should answer:

1. What is the player interacting with?
2. Is the character close enough?
3. Is the action currently possible?
4. Does the character have the required item or ability?
5. What animation should play?
6. What changes in the world?
7. What feedback should the player receive?
8. Can the action be interrupted or cancelled?
9. What happens if the action fails?

Avoid gibberish dialogue, duplicate choices, irrelevant options and generic interaction menus.

Make the options concise, understandable and contextual.

⸻

6. MOVEMENT AND CAMERA — GIVE THE PLAYER REAL CONTROL

This is a major gameplay priority.

The player should feel in control of their character and camera.

Camera

Support multiple useful views:

* Close third-person.
* Standard third-person.
* Wide follow camera.
* High overhead view.
* Far-above strategic view.
* Isometric-style view.
* Free-look or orbit mode where appropriate.
* Indoor and outdoor camera behaviour.

Allow the player to:

* Zoom in.
* Zoom out.
* Rotate the camera.
* Adjust viewing angle.
* Change camera distance.
* Move between useful camera presets.
* Look around without unintentionally moving the character.

Camera movement must be smooth and responsive.

Prevent camera clipping through walls, ceilings, trees and vehicles. Improve occlusion handling and transitions between indoor and outdoor spaces.

Do not trap the player in one fixed angle. At the same time, do not allow camera movement that makes navigation confusing or exposes broken geometry.

Character movement

Give players meaningful movement control:

* Slow walking.
* Normal walking.
* Brisk walking.
* Jogging.
* Running.
* Sprinting.

Support sensible touch, keyboard and controller input where applicable.

Movement should have smooth acceleration, deceleration, turning and animation transitions. The character must not feel stuck, excessively heavy or unnaturally slippery.

Test movement in rooms, corridors, staircases, streets, crowded places, parks, beaches and vehicle environments.

The player should be able to control the experience comfortably.

⸻

7. VEHICLES: REBUILD THE QUALITY AND THE EXPERIENCE

Look carefully at the supplied vehicle-shopping screenshots.

The current vehicle presentation is not good enough. Some vehicles look like basic primitive constructions rather than designed vehicles.

I want a serious vehicle-quality upgrade.

Create visually distinctive vehicle classes inspired by the variety and proportions of real automotive design:

* Compact cars.
* Hatchbacks.
* Sedans.
* Executive sedans.
* SUVs.
* Luxury SUVs.
* Sports cars.
* Supercars.
* Convertibles.
* Taxis.
* Police vehicles.
* Delivery vans.
* Commercial vans.
* Buses.
* Motorcycles.
* Scooters.
* Bicycles.

You can take inspiration from the design language of real automotive categories, including Ferrari-style supercars and Lamborghini-style performance cars, but do not use unlicensed logos, trademarks or direct unauthorised copies.

Use properly licensed assets or create original models. Check asset licences, quality, scale, optimisation and compatibility before integration.

No square-looking wheels, generic cubes pretending to be cars, awkward proportions or vehicles that look unrelated to the world.

Functional vehicle ownership

Buying a vehicle must create a complete gameplay experience.

The flow should include:

1. Browse vehicles.
2. Inspect vehicle details.
3. Preview the actual vehicle.
4. Compare price and specifications.
5. Purchase with a validated transaction.
6. Add the vehicle to the player’s ownership.
7. Locate it in the world.
8. Approach it.
9. Enter it.
10. Drive it.
11. Park it.
12. Exit it.
13. Store it in an appropriate parking location.
14. Retrieve it later.

The vehicle should have a persistent ownership state.

Bicycles and smaller vehicles

The bicycle issue in the current game is particularly important.

A player can purchase a bicycle, but the actual experience must not stop at owning a bicycle in a menu.

After purchase:

* The bicycle must exist in the world.
* The player must be able to find it.
* The player must approach it.
* A contextual interaction should offer a sensible option to ride it.
* The character should physically mount it.
* The character should visibly sit on it.
* The character should hold the handlebars.
* The bicycle should move with the player.
* The wheels should rotate.
* The character should animate naturally while riding.
* The player should be able to slow down, stop and dismount.
* The bicycle should have a sensible parking or storage flow.

If the player gets tired, they should be able to dismount and continue walking.

If the player wants to park it, provide a contextual parking action where a suitable parking location exists. If the character owns a secure storage location, allow that to be used too.

Do not show a generic “Drive” button while the bicycle remains visually separate from the character. The character must actually mount and use it.

Apply the same quality standard to motorcycles, scooters and cars, with controls appropriate to each vehicle.

⸻

8. SHOPPING, RESTAURANTS AND COMMERCIAL LOCATIONS

The city should contain places people genuinely want to visit.

Develop a richer commercial ecosystem:

* Supermarkets.
* Convenience stores.
* Fashion stores.
* Furniture shops.
* Electronics shops.
* Markets.
* Cafes.
* Restaurants.
* Fast-food restaurants.
* Food courts.
* Shopping malls.
* Nightlife venues.
* Clubs.
* Bars where appropriate to the game’s rating and audience.
* Cinemas.
* Entertainment venues.
* Salons.
* Gyms.
* Laundrettes.
* Repair shops.
* Service businesses.

Include familiar types of restaurants and fast-food destinations, such as KFC-style chicken restaurants, burger restaurants, pizza restaurants and local food places. These can be fictional original businesses unless licensed brand usage is available and appropriate.

Do not create empty shop shells.

A restaurant should have seating, counters, staff, food, customers, menus and interactions.

A shopping mall should have several recognisable stores, corridors, signage, people, seating, entrances, exits and reasons to explore.

A club should have an atmosphere, music, lighting, staff, visitors, social interactions and activities.

A supermarket should have shelves, products, baskets or carts, checkout and a functional purchase flow.

Every destination should have a distinct identity and actual activities.

⸻

9. MAKE EVERY DESTINATION WORTH VISITING

Audit the existing destinations and identify where they are empty, repetitive or lacking activities.

For every location, ask:

* What can the player do here?
* Who lives or works here?
* What makes this place unique?
* What can the player buy or use?
* What social interactions happen here?
* What events can occur?
* What rewards or progression exist?
* What changes based on time, weather or player behaviour?

Create a destination-content plan.

Include meaningful recreation and leisure activities such as:

* Parks.
* Sports pitches.
* Recreation centres.
* Gyms.
* Swimming pools.
* Beaches.
* Playgrounds.
* Cinemas.
* Social venues.
* Community events.
* Outdoor activities.
* Competitions.
* Festivals.
* Clubs and entertainment.

Police stations, train stations, transport hubs and other civic locations should be real parts of the city, not decorative buildings.

⸻

10. COMPLETE LIFE-SIMULATION SYSTEMS

Connect the world to actual gameplay.

Improve and expand:

* Jobs and work routines.
* Rent and bills.
* Household responsibilities.
* Cooking and eating.
* Cleaning and maintenance.
* Shopping and inventory.
* Furniture and home decoration.
* Friendships and relationships.
* Messaging and social interactions.
* Daily activities.
* Unexpected events.
* Travel.
* Vehicle ownership.
* Recreation.
* Housing and moving.
* Multiplayer.

Actions should produce real consequences in the world.

For example, buying furniture should update the player’s balance and inventory. If delivery is part of the experience, it should lead to a delivery process and eventually place the furniture in the home.

Do not implement disconnected screens that merely suggest these systems exist.

⸻

11. HUMOUR AND PERSONALITY

ROOMATE must remain funny, memorable and full of personality.

Humour should appear naturally across the game:

* Character conversations.
* Household situations.
* Group chats.
* Workplaces.
* Shopping.
* Restaurants.
* Unexpected visitors.
* Travel.
* Neighbourhood events.
* Character reactions.
* Loading tips.
* Social activities.

Use contextual humour and different character personalities. Avoid repetitive jokes, random internet slang and jokes that have nothing to do with what is happening.

The game should be funny without becoming childish or exhausting.

Keep the official ROOMATE philosophy visible in appropriate places:

Slow is smooth. Smooth is fast.

It should influence planning, organisation, household decisions and resource management without making the game boring.

⸻

12. ADMIN, SUPPORT AND PLAYER HELP

Improve the admin experience alongside the game.

The admin panel should be a proper operational tool, not a collection of basic tables.

Consider:

* Role-based access.
* Multiple moderator accounts.
* Separate permissions.
* Player management.
* Reports and moderation.
* Support requests.
* Bug reports.
* Economy monitoring.
* Transaction history.
* Inventory and item management.
* Content configuration.
* Destination management.
* Event management.
* Analytics.
* Session monitoring.
* Audit logs.
* Security controls.
* Account restrictions and appeals.
* Admin activity history.

Do not give every moderator unrestricted access.

Every sensitive action should be permission-checked and recorded.

Add an accessible in-game help and report feature. Players should be able to report a bug, ask a question or submit feedback without leaving the game.

Where appropriate and with privacy controls, capture useful context such as the current location, game version, device type, recent action and optional screenshot or diagnostic information.

Give players a clear submission confirmation and a way to see the status of their requests.

⸻

13. AI GAME COPILOT

Develop a native-feeling ROOMATE AI copilot.

It should help players understand the game and make better use of its systems.

It should be able to explain:

* Controls.
* Locations.
* Activities.
* Shopping.
* Jobs.
* Money.
* Travel.
* Vehicles.
* Housing.
* Character customisation.
* Social features.
* Phone features.
* Objectives.
* Game mechanics.

It should understand the player’s current context when permitted and provide relevant suggestions.

It should feel integrated into the world and interface, not like a generic chatbot pasted into a corner.

The copilot must be useful, discoverable, visually polished and unobtrusive.

It must not invent player balances, available destinations, owned items or world events. It must not spend currency or perform important actions without explicit player confirmation.

Build the system with privacy, clear permissions, reliable game-state access and sensible fallback behaviour.

⸻

14. TECHNICAL QUALITY AND PERFORMANCE

A beautiful game that performs badly is not a successful upgrade.

Review:

* 3D asset quality.
* Asset loading.
* Rendering performance.
* Texture sizes.
* Geometry complexity.
* Draw calls.
* Memory use.
* Animation performance.
* Mobile GPU limitations.
* Network requests.
* State synchronisation.
* Save persistence.
* Error handling.
* Loading transitions.
* Collision and physics.
* Touch responsiveness.

Use appropriate level-of-detail strategies, culling, batching and asset optimisation where supported.

Keep the world visually rich without making mobile gameplay unusable.

Do not solve performance problems by making the world empty.

⸻

15. IMPLEMENTATION PROCESS AND AGENT OWNERSHIP

Work in coordinated, testable stages.

Keep the existing two-agent structure unless the current orchestration has a clear reason to support a dedicated additional workstream.

Suggested ownership:

Agent 1 — World and Gameplay
Owns world design, environments, districts, buildings, characters, animations, interactions, vehicles, transport, NPC routines, recreation and life-simulation systems.

Agent 2 — Frontend and Experience
Owns the entire interface, menus, character creation, HUD, phone, navigation, map interface, shopping flows, social screens, settings, accessibility and responsive design.

Assign a clearly owned Story Mode workstream under the appropriate agent or a dedicated story lead if the existing orchestration supports it safely. Story Mode must integrate with the actual world and game systems.

Agree on shared data contracts and component ownership before parallel implementation. Avoid agents editing the same files without coordination.

Both agents must review the complete vision, acknowledge their responsibilities and record their acknowledgement in the actual project task/status documentation.

Use this acknowledgement:

ACKNOWLEDGED — I UNDERSTAND THAT ROOMATE MUST BE A COHERENT, IMMERSIVE, POPULATED AND FULLY INTERACTIVE 3D LIFE-SIMULATION WORLD. THE PLAYER’S ACTUAL GAMEPLAY EXPERIENCE, CHARACTER PRESENCE, CAMERA, WORLD CONSTRUCTION, ACCESSIBLE LOCATIONS, NPC POPULATION, VEHICLES, LIFE SYSTEMS AND FRONTEND INTEGRATION ARE THE PRIMARY REQUIREMENTS. I WILL FOLLOW THE CANONICAL ROOMATE GAME VISION DOCUMENT, INSPECT THE EXISTING IMPLEMENTATION, PRESERVE WHAT WORKS, CORRECT WHAT IS WRONG, IMPLEMENT MY ASSIGNED TASKS, TEST THEM IN THE ACTUAL GAME AND UPDATE THE PROJECT ROADMAP WITH EVIDENCE.

Continuous roadmap requirement

Keep the roadmap updated while building, not only at the end.

Use clear statuses:

* Not started.
* In progress.
* Blocked.
* Implemented.
* Tested.
* Needs improvement.

Record dependencies, blockers, ownership and evidence. When an issue is discovered through screenshots or gameplay, add it to the roadmap.

Self-review requirement

After implementing each meaningful area:

1. Run the game.
2. Test the actual player flow.
3. Capture screenshots and screen recordings.
4. Review your own recordings and screenshots critically.
5. Identify visual and functional problems.
6. Fix them.
7. Repeat the test.
8. Update the roadmap with the result.

The supplied screenshots and recordings are not merely references for me to judge your work. They are inspection tools for you and the agents to find and fix your own imperfections.

Do not claim something is finished because the code compiles. It must work and look right in the actual game.

Prioritisation

Do not attempt to create twenty empty systems simultaneously.

Prioritise the first complete, polished experience:

1. Opening and character creation.
2. Core character movement and camera.
3. A genuinely polished home and interior experience.
4. A populated, visually convincing district.
5. Meaningful shops, restaurants and activities.
6. Functional bicycle and vehicle ownership.
7. Intelligent map and travel.
8. Social and daily-life systems.
9. Further districts and destinations.
10. Advanced supporting systems.

Build each system with architecture that allows expansion.

Do not stop at a plan. Inspect, prioritise, implement, test, improve and continue.

FINAL STANDARD

When I open ROOMATE after this work, I should feel that I am entering a much more complete game.

The first screen should impress me. Character creation should feel professionally designed. The character should feel alive. The camera should be comfortable and controllable. The city should look intentional and populated. Buildings should have identity. Shops should feel like real places. Vehicles should look designed and actually work. Interactions should make sense. The interface should be clean and compact. The map should make the world easy to explore.

I want the little details to matter because those details are what make a world believable.

Do not settle for something that merely works.

Make it feel designed, considered, connected, alive and memorable.

MAKE ROOMATE FEEL LIKE A REAL WORLD PEOPLE WANT TO LIVE IN, EXPLORE, LAUGH IN AND RETURN TO.

ROOMATE — INTELLIGENT WORLD MAP, DISTRICT DISCOVERY, DESTINATION NAVIGATION AND COMPLETE TRAVEL EXPERIENCE

Claude, this is a major feature and a central part of the complete ROOMATE experience. Read the full instruction carefully. I want you to think beyond a normal map screen.

I have supplied Apple Maps screenshots in this conversation. Study them carefully for their useful ideas: the clean map presentation, location search, saved places, favourites, guides, current-location marker, map controls, location actions and accessible bottom search interface.

I am not asking you to copy Apple Maps. I want you to use the best ideas as inspiration and create an original ROOMATE world-navigation experience that belongs naturally inside our game.

The map should become one of the most useful and impressive features in ROOMATE.

It should help players understand the world, discover places, explore districts, find nearby activities, plan journeys and physically travel to destinations.

The map must be connected to the actual game world. It must never become a decorative map disconnected from gameplay.

⸻

1. THE MAP SHOULD FEEL LIKE A REAL NAVIGATION PRODUCT

Create a full-screen or near-full-screen interactive map experience that is easy to open from the player’s phone or game navigation.

It should be visually polished, clear, responsive and easy to use.

The map should include:

* Current player location.
* Current district.
* District boundaries or visually distinguishable regions.
* Streets and roads.
* Important landmarks.
* Shops and restaurants.
* Residential areas.
* Parks and recreation.
* Transport stations.
* Airports.
* Train stations.
* Bus terminals.
* Ferry terminals where supported.
* Hotels.
* Entertainment venues.
* Workplaces.
* Public services.
* Other useful destinations.

Use distinctive, consistent map icons. Do not use random generic icons or make every place look identical.

Create a visual hierarchy so the player can understand the city at a glance.

The map should feel like a real navigable world, not a flat list of location names.

2. MAP ZOOM LEVELS AND DISCOVERY

The map must support multiple levels of exploration.

City-level view

At the farthest zoom level, show the broader game world:

* Major districts.
* Main roads.
* Important transport connections.
* Major landmarks.
* Different urban and rural regions.
* Airports, train hubs and other major destinations.

Players should understand how the world fits together.

District-level view

When a player zooms into a district, reveal:

* District name.
* Neighbourhoods.
* Main roads.
* Streets.
* Local landmarks.
* Shops.
* Restaurants.
* Residential areas.
* Parks.
* Recreation.
* Transport stops.
* Nearby destinations.

Give every district a recognisable identity.

Neighbourhood and street-level view

When zooming further, reveal individual destinations, entrances and points of interest.

Players should be able to understand where a place is located in relation to other places.

Location detail

When a player selects a place, open a beautiful, compact information panel with:

* Place name.
* Place category.
* District and neighbourhood.
* Short description.
* Visual preview or destination image where available.
* Distance from the player.
* Estimated travel time where available.
* Available activities.
* Relevant opening or availability information where the game supports it.
* Whether the player has visited it.
* Whether it is saved as a favourite.
* Available transport options.
* A clear action to view details or begin travelling.

Do not invent distance or travel-time information. Calculate it from actual world positions and the available route system.

3. LOCATION SEARCH AND DISCOVERY

The map should have an intelligent search interface.

Players should be able to search for:

* A district.
* A street.
* A building.
* A restaurant.
* A specific shop.
* A hotel.
* A park.
* A workplace.
* A train station.
* An airport.
* A recreation centre.
* A friend’s location where privacy settings permit.
* A particular activity.

Search should return useful results with category, location and relevant context.

Include sensible search suggestions and recently searched places.

Avoid a search interface that only searches hardcoded text while the actual destination does not exist.

Search results must connect to real destination records in the game.

4. PLACES, FAVOURITES AND PERSONAL GUIDES

Take inspiration from the Apple Maps screenshot’s Places and Your Guides sections.

Create an original ROOMATE equivalent.

Possible sections:

Saved places

* Home.
* Work.
* Favourite places.
* Frequently visited destinations.
* Custom saved locations.

Your collections

* Restaurants to try.
* Favourite shops.
* Weekend activities.
* Places to visit with friends.
* Places near home.
* Nightlife.
* Outdoor activities.
* Personal collections created by the player.

Discover

* Popular in this district.
* Nearby restaurants.
* Nearby shops.
* Places with activities.
* New destinations.
* Recommended places.
* Community events.

Players should be able to save and remove places, organise collections and return to destinations easily.

The saved state must persist.

5. INTELLIGENT NEARBY DISCOVERY

This is especially important.

The game should understand where the player currently is and prioritise nearby destinations.

For example:

* If the player is in a residential neighbourhood, show nearby shops, food, parks, transport and services.
* If the player is in a shopping district, show shopping centres, restaurants, stores and entertainment.
* If the player is at the beach, show nearby food, water activities, changing facilities and recreation.
* If the player is at an airport, show terminals, gates, transport connections and useful services.
* If the player is at a train station, show platforms, routes, ticket options and nearby places.

The nearest useful destinations should appear first.

Use actual world coordinates, route distances and district relationships where available. Do not simply sort alphabetically or display the same destinations everywhere.

Allow filters such as:

* All.
* Food.
* Shopping.
* Entertainment.
* Recreation.
* Transport.
* Homes.
* Work.
* Services.
* Hotels.
* Social.

Keep the interface compact and easy to navigate.

6. DESTINATION SELECTION AND TRAVEL FLOW

This is the most important part of the map system.

When the player selects a destination, do not immediately teleport them.

Create a complete destination-to-travel flow.

Step 1: Select a place

The player taps a location on the map or selects it from search.

Open its information panel.

Step 2: Understand the destination

Show:

* Name.
* Description.
* District.
* Destination category.
* Distance.
* Estimated journey time.
* Available activities.
* Relevant destination information.

Step 3: Confirm intention

Provide a clear action such as:

Go here

When selected, ask the player to confirm that they want to travel to the destination.

The confirmation should clearly show where they are going.

Step 4: Offer suitable travel options

After confirmation, display the available ways to get there.

Options should depend on the distance, geography, transport availability and player’s current location.

Possible options:

* Walk.
* Run, where suitable.
* Bicycle.
* Scooter.
* Personal vehicle.
* Taxi or cab.
* Bus.
* Train.
* Flight.
* Ferry.
* Other supported transport.

Do not display impossible options.

For example, a flight should not be offered for a destination that is only a short walk away. A train should only be offered when a suitable station and route exist.

Show estimated journey time, fare or cost where applicable, and relevant details.

Step 5: Select and begin journey

Once the player selects a mode:

* Validate availability.
* Validate affordability where payment is required.
* Show the route.
* Show the departure point.
* Show any necessary steps.
* Ask for final confirmation before charging the player.
* Begin the actual journey.

Do not deduct money before the player has clearly confirmed a paid journey.

Step 6: Complete the journey

The journey should feel like part of the game.

Walking should move the character through the world.

A bicycle journey should mount the bicycle and use it properly.

A taxi journey should have an appropriate pickup, boarding and arrival flow.

A train journey should take the player through the station and train experience.

A flight should use the airport, check-in, boarding and arrival systems.

A ferry journey should use the relevant terminal and vessel.

Do not turn every journey into an instant teleport.

Fast travel may exist as a separate convenience option if the game supports it, but the player should understand when it is being used.

Step 7: Arrival

On arrival:

* Place the character at a sensible entrance or arrival point.
* Show the destination name.
* Update the player’s location.
* Make nearby activities available.
* Provide a sensible way to continue exploring.
* Record the visit where appropriate.

The entire journey should be connected to the actual world and player state.

7. ROUTES AND NAVIGATION

Create a useful route experience.

When a destination is selected, show a route from the player’s actual location.

Include:

* Route line.
* Starting point.
* Destination.
* Intermediate stops where needed.
* Distance.
* Estimated duration.
* Transport mode.
* Relevant directions.
* Alternative routes where appropriate.

The map should be able to follow the player’s location during travel.

If the player changes location or transport mode, update the route appropriately.

Avoid routes that cut through buildings, walls, inaccessible areas or impossible terrain.

For walking, use walkable paths. For vehicles, use roads. For trains, use actual rail connections. For flights, use the airport and flight system.

Use one coherent routing model across the map and travel interfaces.

8. THE DISTRICTS NEED TO FEEL LIKE A CONNECTED WORLD

Review all existing districts and build a clear geographic structure.

Each district should have:

* Its own name and identity.
* A recognisable map appearance.
* Neighbourhoods.
* Streets and roads.
* Landmarks.
* Commercial areas.
* Residential areas.
* Recreation.
* Transport connections.
* Unique activities.
* Local characters and stories.

The map should make it easy to understand how districts connect.

Players should be able to zoom out and see the broader world, then zoom in and explore individual neighbourhoods.

Do not create districts that exist only as labels in a menu. Their map positions must correspond to actual playable environments.

Improve the naming of generic or weak locations. Create memorable ROOMATE-world names that feel natural, distinctive and consistent with the game’s personality. Preserve established canonical names unless a deliberate naming revision is documented.

9. TRANSPORT NETWORK AND CONNECTIONS

Make travel a real part of the city.

Develop:

* Road networks.
* Taxi pickup points.
* Bus stops.
* Bus routes.
* Train stations.
* Rail routes.
* Airports.
* Airport terminals.
* Ferry terminals.
* Parking areas.
* Bicycle parking.
* Vehicle dealerships.
* Rental services where supported.

Train experience

A train station should contain more than a building and a destination button.

Include:

* Station entrances.
* Ticket purchase.
* Route information.
* Departure information.
* Platforms.
* Waiting areas.
* Trains.
* Boarding.
* Arrival.
* Exit and onward travel.

The train should physically connect to the world and destinations.

Airport and flights

Create a connected airport experience:

* Airport discovery on the map.
* Route to airport.
* Terminal navigation.
* Ticket purchase.
* Check-in.
* Baggage.
* Security.
* Departure gate.
* Boarding.
* Plane interior.
* Arrival at another destination.

Keep travel options consistent with the player’s actual world state and available routes.

Taxi and cab experience

A player should be able to select a nearby taxi, request a ride where supported, see the fare, confirm the trip, board and arrive.

Where appropriate, taxis should exist physically in the city rather than only in a menu.

10. MAP DESIGN AND INTERACTION QUALITY

The map must be beautiful and easy to use.

Use a refined interface with:

* A clear search bar.
* Current-location indicator.
* Zoom controls.
* Map layer or view controls where useful.
* Location categories.
* Saved places.
* Discovery cards.
* Destination detail panels.
* Travel confirmation.
* Route information.
* A clear close or return action.

Consider different map presentations:

* Standard street map.
* District overview.
* Satellite-inspired or stylised world view if technically appropriate.
* Transport network view.
* Activity and discovery view.

These should be meaningful views, not decorative buttons.

On mobile, make controls easy to reach without covering important map information. On desktop and tablet, use available screen space intelligently.

Keep typography compact but readable. Avoid oversized cards, excessive whitespace and unnecessary buttons.

11. CONNECT THE MAP TO THE GAME PHONE

The map should work naturally with the in-game phone.

The player should be able to:

* Open the map.
* Search for destinations.
* Save places.
* View nearby activities.
* Get directions.
* Start a journey.
* Review recent places.
* Share a destination with a friend where supported.
* Meet a friend at a selected location.
* Return to the game without losing their place.

The phone and map should share the same location and destination data.

Do not build separate, conflicting destination lists.

12. MAP AND DESTINATION AI COPILOT

Connect the ROOMATE AI copilot to the map experience.

The player should be able to ask questions such as:

* Where can I get food nearby?
* What can I do around here?
* Where is the nearest train station?
* How do I get to the beach?
* Where can I buy clothes?
* What places are good for meeting friends?
* What is happening in this district?
* What is the cheapest available way to travel there?

The copilot should use actual destination, route, availability and player-location data.

It should explain recommendations and let the player open a destination or route.

It must not invent locations, transport services, prices or journey times.

It must not spend the player’s money or initiate paid travel without confirmation.

13. EXAMPLE PLAYER EXPERIENCE

I want this complete flow to work:

A player is standing in their flat.

They open their phone and tap the map.

The map opens with their current location clearly indicated.

They zoom out and see their district, nearby districts, main roads, train connections and important destinations.

They tap a district. The map zooms in and reveals its neighbourhoods, restaurants, shops, parks and other destinations.

They tap a restaurant. A clean information panel appears showing its name, category, description, district, distance, activities and travel options.

They choose to go there.

The game confirms the destination.

It offers sensible options based on distance and availability. Walking, bicycle or taxi may be available. If a train connection is useful, show it. If the destination is far away and an airport route exists, show flight options.

They choose a taxi.

The game displays the fare and asks for confirmation.

After confirmation, the taxi journey begins.

The character gets picked up, enters the vehicle, travels through the world and arrives.

The player’s location updates, the destination becomes available for exploration and the map can show nearby places.

The player can then save the restaurant, share it with a friend or explore the surrounding area.

This is the level of connected thinking I want throughout the system.

14. DATA AND TECHNICAL ARCHITECTURE

Inspect the existing world, location, district, transport and navigation structures before implementation.

Create or improve a shared source of truth for:

* Districts.
* Neighbourhoods.
* Streets.
* Buildings.
* Destinations.
* Destination categories.
* Coordinates and world positions.
* Entrances.
* Activities.
* Transport stops.
* Transport routes.
* Travel modes.
* Route costs.
* Saved locations.
* Player location.
* Recent searches.
* Visit history.
* Availability and opening information where applicable.

The map must use actual world data.

A destination displayed on the map must correspond to a real destination or a clearly identified future location. Do not fabricate map pins for places that do not exist.

Keep location data consistent between the map, game world, destination menus and travel systems.

Use reliable route and distance calculations. Handle unavailable routes, locked destinations, insufficient funds, inaccessible locations and travel interruptions clearly.

Persist saved places and other player preferences.

15. TEST THE ENTIRE EXPERIENCE

Test the complete flow on mobile, tablet and desktop.

Use screenshots and screen recordings to review:

* Map readability.
* Zoom behaviour.
* Pan and movement.
* Location selection.
* District navigation.
* Search.
* Nearby discovery.
* Destination details.
* Travel choices.
* Payment confirmation.
* Route accuracy.
* Journey transitions.
* Arrival.
* Returning to the map.
* Saved places.
* Phone integration.

Inspect your own recordings. Find awkward transitions, confusing information, broken controls, incorrect pins, poor layouts and missing states. Fix them yourself.

Do not wait for me to point out every issue.

Update the roadmap continuously. Record what is implemented, what has been tested, what remains incomplete and what is blocked.

FINAL EXPECTATION

I want the ROOMATE map to become a central reason players enjoy exploring the world.

It should help players discover the city, understand the districts, find interesting places, plan journeys and move naturally between destinations.

The experience should feel intelligent, beautifully designed, connected to the game and genuinely useful.

Do not build a normal map screen and stop.

Build a complete world-discovery and navigation system that makes ROOMATE feel larger, more alive and more believable.

THE WORLD SHOULD BE EASY TO EXPLORE, FULL OF PLACES WORTH DISCOVERING AND CONNECTED BY JOURNEYS THAT FEEL LIKE REAL GAMEPLAY.