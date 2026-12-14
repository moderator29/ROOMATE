/**
 * Every player-facing line the shell shows, with a stable id.
 *
 * ROOMATE launches globally, so no screen hard-codes a sentence. The id is
 * the key a localisation layer will use later; the English is the value and
 * the only translation we ship today. No machinery, no dependency: one
 * record and one lookup.
 *
 * Rules for anything added here: twelve words or fewer on a line in game,
 * no currency symbols (use `formatMoney`), no "coming soon", no emoji.
 */

import { SUPPORT_COPY } from './support/copy.js';
import { SPIN_COPY } from './spin/copy.js';
import { CLOUD_COPY } from './cloud/copy.js';

export const SHELL_COPY = {
  // Boot and title
  'boot.label.fonts': 'Warming up the flat',
  'boot.label.assets': 'Unpacking the raccoons',
  'boot.label.nearly': 'Nearly there',
  'boot.label.ready': 'Ready',
  'boot.aria.loading': 'Loading',
  'nav.back': 'Go back',

  // When the game cannot remember
  'save.blocked': 'This browser is blocking saves. Tonight will not be kept.',
  'save.unreadable': 'Your old save could not be read. This one starts fresh.',
  'save.partial': 'Some days of your week could not be read, so they went.',
  // Flavour under the bar, rotated so a slow connection never repeats.
  'boot.line.1': 'Hiding the good snacks',
  'boot.line.2': 'Counting whose turn it is',
  'boot.line.3': 'Washing one mug, badly',
  'boot.line.4': 'Losing the spare key again',
  'boot.line.5': 'Arguing about the thermostat',
  'boot.line.6': 'Pushing the bins behind the door',
  'boot.line.7': 'Checking the rent calendar twice',
  'boot.line.8': 'Waking the one on the sofa',
  'title.tagline.survive': 'SURVIVE.',
  'title.tagline.decide': 'DECIDE.',
  'title.tagline.repeat': 'REPEAT.',
  'title.action.play': 'Play',
  'title.action.create': 'Create character',
  'title.action.settings': 'Settings',
  'title.action.leaderboard': 'Leaderboard',
  // The live strip under the tagline. Only drawn when the numbers are real.
  'title.pulse.inflat': 'in the flat',
  'title.pulse.day': 'Day',
  'title.pulse.line': 'Day {day}, {phase}',

  // Home
  'home.row.play.title': 'Play',
  'home.row.play.subtitle': 'Jump into the chaos',
  'home.row.create.title': 'Create character',
  'home.row.create.subtitle': 'Be who you want',
  'home.row.settings.title': 'Settings',
  'home.row.settings.subtitle': 'Adjust your game',
  'home.row.leaderboard.title': 'Leaderboard',
  'home.row.leaderboard.subtitle': "See who's the best",
  'home.lastnight.heading': 'Last night',
  'home.lastnight.today': 'Today',
  'home.lastnight.title': 'Last night · Day {day}',
  'home.lastnight.advice': 'Today: {advice}',
  'home.lastnight.advice.need': 'Today: {need} is low. {advice}',
  'home.lastnight.action': 'See the week',
  'home.lastnight.fix.chores': 'Chores. The sink is winning.',
  'home.lastnight.fix.clean': 'A proper clean, before it turns.',
  'home.lastnight.fix.need': 'Look after yourself first.',
  'home.lastnight.fix.rent': 'Earn. The rent does not wait.',
  'home.lastnight.fix.none': 'Nothing. Go and do it again.',
  /*
   * The game's own line, from the founder's identity boards of 10 December.
   * `docs/refs/identity/README.md`: "The slogan on these boards — Slow is
   * smooth. Smooth is fast. — is now the game's own." It is brand, so it is
   * printed under the wordmark and nowhere else; it used to also be one of
   * forty humour lines a roommate could say in the street, and a slogan
   * delivered as a passing quip is a slogan worth less than it cost.
   */
  'home.slogan': 'Slow is smooth. Smooth is fast.',
  'home.banner.line': 'Flat 3B is still standing.',
  'home.banner.sub': 'Four raccoons, one kitchen, rent every week.',
  'home.xp': '{into} / {span} XP',
  'home.row.look.title': 'Change your look',
  'home.row.look.subtitle': 'Fur, face and what you wear',
  'spin.title': 'Your room',
  'spin.advert.kicker': 'Room going',
  'spin.advert.title': 'A room is free in Flat 3B',
  'spin.advert.line': 'Take the keys and find out who you are in there.',
  'spin.advert.free': 'Free. One spin per account.',
  'spin.action.keys': 'Take the keys',
  'spin.action.odds': 'The odds',
  'spin.turning': 'Turning the key',
  'spin.reveal.kicker': 'It is you',
  'spin.reveal.harder': 'Harder',
  'spin.reveal.easier': 'Easier',
  'spin.reveal.start': 'You start with',
  'spin.reveal.checked': 'Checked on this phone: the draw is fair.',
  'spin.reveal.unchecked': 'This draw did not check out. Tell us in Help.',
  'spin.action.movein': 'Move in',
  'spin.action.cast': 'Meet the cast',
  'spin.action.respin': 'Re-spin',
  'spin.respin.title': 'Start again as someone else?',
  'spin.respin.body': 'Your standing with this flat stays with this raccoon.',
  'spin.respin.go': 'Re-spin',
  'spin.closed.title': 'The key office is shut',
  'spin.closed.line': 'We could not reach the spin. Nothing was drawn.',
  'spin.odds.title': 'The odds, in plain words',
  'spin.odds.line': '{label}: {each} each. {note}',
  'cast.title': 'The cast',
  'cast.yours': 'Yours',
  'cast.chance': '{chance} chance',
  'cast.pick': 'Pick this one',
  'cast.pick.later': 'Not available yet',
  'cast.turn': 'Drag to turn',
  'home.player.unnamed': 'New roommate',

  // Tabs
  'tab.home': 'Home',
  'tab.friends': 'Friends',
  'tab.stats': 'Stats',
  'tab.shop': 'Shop',
  // One name per feature, 8 Dec: the Bag is the Bag in the tab bar, on the
  // pause map and at the top of its own screen. It used to be two.
  'tab.inventory': 'Bag',
  'tab.map': 'Map',
  'tab.leaderboard': 'Ranks',
  'tab.events': 'Events',
  'tab.more': 'More',

  // Character creation
  'create.title': 'Create your raccoon',
  'create.aria.steps': 'Steps',
  'create.heading.top': 'Choose your',
  'create.heading.bottom': 'Character',
  'create.house.line': 'Different personalities. One chaotic house.',
  'create.action.select': 'Select',
  'create.turn.hint': 'Drag the raccoon to turn it.',
  'create.step.raccoon': 'Raccoon',
  'create.step.personality': 'Personality',
  'create.step.build': 'Build',
  'create.step.name': 'Name',
  'create.personality.heading': 'Pick a personality',
  'create.build.heading': 'Height and build',
  'create.build.height': 'Height',
  'create.build.girth': 'Build',
  'create.build.note': 'Nudge your raccoon taller or wider. Change it any time.',
  'create.build.category': 'Build',
  'create.build.height.min': 'Shorter',
  'create.build.height.max': 'Taller',
  'create.build.girth.min': 'Lean',
  'create.build.girth.max': 'Heavy',
  'create.build.reset.height': 'Reset height',
  'create.build.reset.girth': 'Reset build',
  'create.action.undo': 'Undo last change',
  'create.action.randomise': 'Surprise me',
  'create.randomise.toast': 'Rolled you a new raccoon.',
  'create.name.heading': 'Name your raccoon',
  'create.name.label': 'Name',
  'create.name.placeholder': 'Raccoon OG',
  'create.name.hint': 'Two to fourteen characters.',
  'create.name.error.empty': 'Your raccoon needs a name.',
  'create.name.error.short': 'A bit longer, at least two letters.',
  'create.name.error.long': 'Fourteen characters is the limit.',
  'create.name.error.characters': 'Letters, numbers and spaces only.',
  'create.done.toast': 'Your raccoon is ready.',

  // Settings
  'settings.title': 'Settings',
  'settings.sound.heading': 'Sound',
  'settings.sound.effects': 'Effects',
  'settings.sound.music': 'Music',
  'settings.sound.ambience': 'Ambience',
  'settings.sound.voice': 'Voices',
  'settings.sound.mute': 'Mute everything',
  'settings.sound.mute.hint': 'Silence the flat without losing your levels.',
  'settings.picture.heading': 'Picture',
  'settings.picture.note': 'Auto watches the frame rate and drops detail when your phone needs it.',
  'settings.quality.auto': 'Auto',
  'settings.quality.high': 'High',
  'settings.quality.low': 'Low',
  'settings.motion.label': 'Reduced motion',
  'settings.motion.hint': 'Stops the bouncing and sliding across the whole game.',
  'settings.reset.heading': 'Your raccoon',
  'settings.reset.note':
    'This clears your name, your look and your coins. The flat stays where it is.',
  'settings.reset.action': 'Reset my raccoon',
  'settings.reset.confirm.title': 'Start again?',
  'settings.reset.confirm.body': 'Your name, your look and your coins go. There is no undo.',
  'settings.reset.confirm.keep': 'Keep it',
  'settings.reset.confirm.go': 'Reset',
  'settings.reset.toast': 'Your raccoon has moved out.',

  // Leaderboard, friends, shop, inventory, events
  'leaderboard.title': 'Ranks',
  'leaderboard.season': 'Season 1',
  'leaderboard.empty.title': 'No scores yet',
  'leaderboard.empty.action': 'Play a day',
  'leaderboard.empty.line': 'Finish a day in the flat and it lands here, graded.',
  'friends.title': 'Friends',
  'friends.heading': 'Your flat',
  'friends.about.heading': 'Who is about',
  'friends.about.loading': 'Counting raccoons.',
  'friends.about.flats': 'Flats open',
  'friends.about.players': 'Raccoons about',
  'friends.about.alone': 'Nobody else is in a flat right now. Yours can be the first.',
  'friends.about.some': 'The lights are on somewhere. Walk in and say hello.',
  'friends.failed.title': 'Could not reach the flats',
  'friends.failed.line': 'The game server did not answer. Your own flat still works.',
  'friends.failed.retry': 'Try again',
  'friends.empty.title': 'Nobody here yet',
  'friends.empty.line':
    'Friends land here once the flats are linked. Until then, yours is waiting.',
  'friends.empty.action': 'Into the flat',
  'shop.title': 'Shop',
  'shop.heading': 'Stock',
  'shop.empty.title': 'The shelves are bare',
  'shop.empty.line':
    'Furniture, outfits and snacks arrive with Season 1. Your coins keep until then.',
  'inventory.title': 'Bag',
  'inventory.heading': 'Carried',
  'inventory.empty.title': 'Your pockets are empty',
  'inventory.empty.line': 'Buy something at the corner shop and it lands here, ready to use.',
  'events.title': 'Events',
  'events.heading': 'This week',
  'events.empty.title': 'A quiet day in the flat',
  'events.empty.line':
    'Enjoy it. Rent day, power cuts and surprise visitors all land here, and the landlord keeps a calendar.',

  // Destinations
  'destinations.title': 'Map',

  // Stats and profile
  'stats.title': 'Stats',
  'stats.daysSurvived': 'Days survived',
  'stats.daysSurvived.n': 'Days survived: {days}',
  'stats.choresDone': 'Chores done',
  'stats.rentPaid': 'Rent paid',
  'stats.earned': 'Coins earned',
  'stats.week.heading': 'Your week',
  'stats.week.best': 'Best day so far, out of 100: {score}',
  'stats.note.heading': 'How this fills up',
  'stats.note.body':
    'Every day you finish in the flat, every chore you clear and every coin you earn lands here. Play a day and watch it move.',
  'profile.title': 'Badges',
  'profile.achievements.heading': 'Achievements',
  'profile.achievements.count': '{won} of {total}',
  'profile.achievement.won': 'Earned',
  'profile.achievement.locked': 'Locked',
  'profile.achievement.firstNight.name': 'First night',
  'profile.achievement.firstNight.how': 'Survive one full day in Flat 3B.',
  'profile.achievement.rentDay.name': 'Rent day',
  'profile.achievement.rentDay.how': 'Pay the rent before the landlord knocks.',
  'profile.achievement.cleanSweep.name': 'Clean sweep',
  'profile.achievement.cleanSweep.how': 'Finish every chore in one day.',
  'profile.achievement.homeMaker.name': 'Home maker',
  'profile.achievement.homeMaker.how': 'Own five things from the corner shop at once.',
  'profile.achievement.topGrade.name': 'Model roomate',
  'profile.achievement.topGrade.how': 'Finish a day graded A or better.',
  'profile.change.heading': 'Change your raccoon',
  'profile.change.note':
    'Swap your look, your personality or your name. Your coins and levels stay.',
  'profile.change.action': 'Open character creation',

  // The character test: the founder's raccoon check
  'test.title': 'Character test',
  'test.open': 'Open the character test',
  'test.heading': 'Meet the cast',
  'test.hint': 'Drag to turn. Pick a move to watch it run.',
  'test.group.move': 'Move',
  'test.group.angle': 'Angle',
  'test.clip.idle': 'Idle',
  'test.clip.walk': 'Walk',
  'test.clip.run': 'Run',
  'test.clip.lean': 'Lean',
  'test.clip.stand-use': 'Serve',
  'test.angle.front': 'Front',
  'test.angle.quarter': 'Three-quarter',
  'test.angle.side': 'Side',
  'test.angle.back': 'Back',
  'test.stats.heading': 'Model',
  'test.stats.triangles': 'Triangles',
  'test.stats.clips': 'Clips',
  'test.stats.budget': 'Budget is twelve thousand per raccoon.',

  // The flat's pause menu, owned by the shell
  'flat.pause.open': 'Pause',
  'flat.pause.title': 'Paused',
  'flat.pause.resume': 'Back to it',
  'flat.pause.settings': 'Settings',
  'flat.pause.help': 'How to play',
  'flat.pause.leave': 'Leave the flat',
  'flat.help.title': 'How to play',
  'destinations.inflat.heading': 'What is in the flat',
  'destinations.inflat.note': 'Everything here is a thing you can walk up to and use.',
  'destinations.inflat.chore': 'Chore',
  'destinations.inflat.minutes': 'min',
  'flat.leave.title': 'Leave the flat?',
  'flat.leave.line': 'Today stops here. The day starts again when you come back.',
  'flat.leave.stay': 'Stay',
  'flat.leave.go': 'Leave',
  'flat.tip.move': 'Drag to walk.',
  'flat.tip.act': 'Walk up to something and tap.',
  'settings.coach.heading': 'Controls',
  'settings.coach.note': 'Show the two control tips in the flat again.',
  'settings.coach.action': 'Show the tips again',
  'settings.coach.toast': 'The tips are back in the flat.',
  'flat.help.move': 'Drag the stick to walk. Lean it further to run.',
  'flat.help.interact': 'Stand close to something, then tap the action button.',
  'flat.help.needs': 'Health, Hunger and Sanity sit top left. Keep them off empty.',
  'flat.help.rent': 'Rent is due on Day 7. Chores and work pay for it.',
  'flat.help.back': 'Back to the menu',
  'flat.pause.note': 'The flat keeps running while you are away. So does the rent.',

  // The welcome journey: the founder's eleven steps, first run only
  'welcome.progress': 'Welcome journey progress',
  'welcome.skip': 'Skip the tour',
  'welcome.skip.toast': 'Tour skipped. It all lives in the pause menu.',
  'welcome.done.toast': 'Tour done. Flat 3B is yours now.',
  'settings.tour.heading': 'Welcome tour',
  'settings.tour.note': 'Run the first-run walkthrough again, from the top.',
  'welcome.replay': 'Replay the welcome tour',
  'welcome.replay.toast': 'Tour reset. It starts the next time you play.',
  'welcome.got': 'Got it',

  'welcome.hello.title': 'Welcome to Flat 3B',
  'welcome.hello.line': 'Four raccoons, one kitchen, rent every week.',
  'welcome.hello.action': 'Show me around',

  'welcome.account.title': 'Save your progress?',
  'welcome.account.line': 'Play as a guest now. Claim the flat whenever you like.',
  'welcome.account.action': 'Play as guest',
  'welcome.account.later': 'Ask me later',
  'welcome.account.toast': 'Noted. We will ask again before rent day.',

  'welcome.character.title': 'Pick your raccoon',
  'welcome.character.line': 'Name, look and personality. Change any of it later.',
  'welcome.character.action': 'Choose your character',

  'welcome.world.title': 'Your starting world',
  'welcome.world.line': 'Flat 3B. Top floor, thin walls, loud neighbours.',
  'welcome.world.action': 'Move in',

  'welcome.household.title': 'Meet the household',
  'welcome.household.line': 'Your roommates. Learn their habits before they learn yours.',
  'welcome.household.action': 'Enter the flat',

  'welcome.move.title': 'Learn to move',
  'welcome.move.line': 'Drag the stick and walk into another room.',

  'welcome.interact.title': 'Learn to interact',
  'welcome.interact.line': 'Stand close to something, then tap the action button.',

  'welcome.needs.title': 'Watch your needs',
  'welcome.needs.line': 'Top left. Let them empty and your raccoon gives up.',

  'welcome.quest.title': 'Your first job',
  'welcome.quest.line': 'This card tracks it. Finish it before the day turns.',

  'welcome.interface.title': 'The way out',
  'welcome.interface.line': 'Pause here for settings, or to step back home.',

  'welcome.freeplay.title': 'You are on your own',
  'welcome.freeplay.line': 'Rent lands on day seven. Try not to be the problem.',
  'welcome.freeplay.action': 'Play',

  // Failure
  'error.roomNotFound.title': 'No flat at that code',
  'error.roomNotFound.line':
    'Check the four letters with whoever sent them, then try the door again.',
  'error.roomFull.title': 'The flat is full',
  'error.roomFull.line':
    'Four raccoons is the legal limit. Wait for someone to leave, or start your own.',
  'error.offline.title': "Can't reach the flat",
  'error.offline.line': 'The connection dropped. Your raccoon is fine; the wire is not.',
  'error.action.retry': 'Try again',
  'error.action.reconnect': 'Reconnect',
  'error.action.back': 'Back',

  // Shared controls
  'action.back': 'Back',
  'action.next': 'Next',
  'action.start': 'Start',
  'action.close': 'Close',
  'action.open': 'Open',
  'action.here': 'You are here',

  // Settings, the long form
  'settings.audio.master': 'Master volume',
  'settings.audio.note': 'Sound starts after your first tap. That is a phone rule, not ours.',
  'settings.display.heading': 'Display',
  'settings.quality.medium': 'Mid',
  'settings.quality.label': 'Graphics quality',
  'settings.text.heading': 'Text size',
  'settings.text.regular': 'Regular',
  'settings.text.large': 'Large',
  'settings.text.larger': 'Larger',
  'settings.text.note': 'Scales every word in the game, menus and all.',
  'settings.contrast.label': 'High contrast',
  'settings.contrast.hint': 'Stronger borders and brighter text on every panel.',
  'settings.feel.heading': 'Feel',
  'settings.stick.heading': 'Thumb stick',
  'settings.stick.left': 'Left',
  'settings.stick.right': 'Right',
  'settings.stick.note': 'Pick the thumb that steers. Buttons stay on the other side.',
  'settings.haptics.label': 'Vibration',
  'settings.haptics.hint': 'A short buzz on a press, where your phone allows it.',
  'settings.about.heading': 'About',
  'settings.about.version': 'Version',
  // Not "demo": the flat, the money and the raccoons are the real game,
  // built in stages. A player reading this should see which stage they have,
  // not be told the thing in their hands is a mock-up.
  'settings.about.build': 'Early build',
  'settings.about.studio': 'Made by EBEN STUDIO',
  'settings.about.credits': 'Credits and thanks',
  'settings.about.row.title': 'About ROOMATE',
  'settings.about.row.subtitle': 'Version, studio and credits',
  'settings.about.body':
    'ROOMATE is a life sim about four raccoons, one flat and the rent. Built by EBEN STUDIO.',
  'settings.about.assets': 'Sounds and fonts are used under their own licences.',
  'settings.about.credits.fonts':
    'Type: Baloo 2 by Ek Type, Nunito by Vernon Adams, Cyreal and Jacques Le Bailly, under the SIL Open Font License.',
  'settings.about.credits.sound': 'Sound: made for ROOMATE and owned by the studio.',
  'settings.about.credits.art': 'Raccoons: modelled for ROOMATE. No ripped art, no brands.',
  'settings.haptics.unsupported': 'This device does not offer vibration.',

  // Turning the phone. Landscape is the default; upright is a choice.
  'rotate.title': 'Turn your phone',
  'rotate.line': 'ROOMATE is played sideways.',
  'rotate.hint': 'Change your mind any time, in Settings.',
  'rotate.action.upright': 'Play upright instead',
  'rotate.art': 'A phone turning on its side',

  // Settings: how you hold it, and what the camera does
  'settings.view.heading': 'View',
  'settings.screen.heading': 'Screen',
  'settings.orientation.label': 'How you hold it',
  'settings.orientation.sideways': 'Sideways',
  'settings.orientation.upright': 'Upright',
  'settings.orientation.note': 'Sideways is how the game is built. Upright works too.',
  'settings.camera.heading': 'Camera',
  'settings.camera.label': 'View',
  'settings.camera.note': 'Changes the moment you pick it. Pinch to zoom either way.',
  'settings.camera.overRoom': 'Room',
  'settings.camera.overRoom.hint': 'The house camera. The room in frame, walls cut low.',
  'settings.camera.overShoulder': 'Shoulder',
  'settings.camera.overShoulder.hint': 'Shallower and closer. Outdoors it swings round behind you.',
  'settings.camera.upHigh': 'High',
  'settings.camera.upHigh.hint': 'The whole flat at once, roof off.',
  'settings.camera.closeIn': 'Close',
  'settings.camera.closeIn.hint': 'Near enough to read a face.',

  // The day recap
  'recap.title': 'Day',
  'recap.title.n': 'Day {day}',
  'recap.subtitle': 'How it went',
  'recap.grade': 'Grade',
  'recap.rent.heading': 'Rent fund',
  'recap.rent.of': 'of',
  'recap.chores.value': '{done} of {target}',
  'recap.rent.line': '{have} of {need}',
  'recap.rent.days': 'days to rent',
  'recap.chores.heading': 'Chores',
  'recap.chores.done': 'Done today',
  'recap.needs.heading': 'How you held up',
  'recap.money.heading': 'The jar',
  'recap.receipts.open': 'Receipts',
  'recap.receipts.close': 'Hide receipts',
  'recap.receipts.empty': 'The jar did not move today.',
  'recap.money.earned': 'In',
  'recap.money.spent': 'Out',
  'recap.purse.earned': 'Your cut',
  'recap.flat.heading': 'The day',
  'recap.flat.clean': 'Clean',
  'recap.mates.heading': 'The others',
  'recap.mates.none': 'Nobody did anything worth reporting.',
  'recap.continue': 'Next day',
  'recap.leave': 'Stop for now',
  'recap.wage.toast': 'Day done. Your cut is in your pocket.',

  // The week's report card, at rent day
  'week.title': 'The week',
  'week.title.n': 'The week to day {day}',
  'week.sub': 'Rent day',
  'week.rent.paid': 'Rent paid. The flat is yours another week.',
  'week.rent.missed': 'Rent missed. The late fee is already counting.',
  'week.grade': 'Week grade',
  'week.days': 'Days finished',
  'week.chores': 'Chores done',
  'week.earned': 'Your cut, all week',
  'week.best': 'Best day',
  'week.days.heading': 'Day by day',
  'week.continue': 'Next week',

  // Shop
  /*
   * The trailing button on the coin chip. It used to be a plus labelled
   * "Get more coins", which was a lie twice over: it leads to the shop, and
   * the shop only spends coins. Coins are earned by chores and finished days,
   * work shifts, story missions, first visits to a place and selling things,
   * so the chip now says where it actually goes.
   */
  'coins.shop.open': 'Open the shop',
  /*
   * What a need bar says once it is in trouble. One word each: the HUD card
   * is 138px wide on a phone, so these are read out rather than drawn, and
   * the bar carries a warning mark for the eye.
   */
  'need.low': 'low',
  'need.empty': 'empty',
  'coins.earn.where': 'Coins come from chores, work shifts, missions and selling things.',
  'shop.balance': 'Your purse',
  'shop.owned': 'Owned',
  'shop.buy': 'Buy',
  'shop.short': 'Not enough coins',
  'shop.confirm.title': 'Buy this?',
  'shop.confirm.keep': 'Not now',
  'shop.confirm.go': 'Buy it',
  'shop.bought.toast': 'Bought. It is in your inventory.',
  'shop.short.toast': 'Short on coins. Finish a chore or two.',
  'shop.held.n': '{count} in your inventory',
  'shop.held.badge': '{count} owned',
  'flat.pockets.title': 'In your pockets',
  'flat.pockets.use': 'Use',
  'flat.pockets.empty': 'Nothing to use. The shop is on the home screen.',
  'shop.filter.all': 'All',
  'shop.receipt.title': 'Receipt',
  'shop.receipt.line': 'Bought and in your pockets.',
  'shop.receipt.paid': 'Paid',
  'shop.receipt.left': 'Left in your purse',
  'shop.receipt.keep': 'Keep shopping',
  'shop.receipt.bag': 'See your things',
  'shop.count.n': '{count} things on the shelves',

  // Inventory
  'inventory.count': 'Items',
  'inventory.carried.n': '{count} carried',
  'inventory.stack': '×{count}',
  'inventory.keep': 'Keep',
  'inventory.use': 'Used in the flat',
  'inventory.empty.action': 'Go to the shop',
  'inventory.worth': 'Worth',
  'inventory.shelf.all': 'Everything',
  'inventory.shelf.label': 'Which shelf',
  'inventory.worth.line': 'Worth {coins} new',
  'inventory.open.n': 'Look at {name}',
  'inventory.sheet.fills': 'Fills {needs}',
  'inventory.sheet.use': 'Use it in the flat',
  'inventory.sheet.keeponly': 'Nothing to use here. It just has to be yours.',
  'inventory.sheet.worth': 'Cost new',
  'inventory.sheet.wear': 'Put it on',
  'inventory.sheet.takeoff': 'Take it off',
  'inventory.wearing': 'Worn',
  'inventory.wardrobe': 'Open the wardrobe',

  // The bag: what you are carrying, what you are wearing, what the flat holds
  // and what is in the cupboard. One screen, four shelves.
  'inventory.shelf.carried': 'In your bag',
  'inventory.shelf.worn': 'On your raccoon',
  'inventory.shelf.flat': 'For the flat',
  'inventory.shelf.stored': 'Put away',
  'inventory.standing': 'Standing in the flat',
  'inventory.nowhere': 'Nowhere yet',
  'inventory.sheet.place': 'Put it in the flat',
  'inventory.sheet.move': 'Move it somewhere else',
  'inventory.sheet.lift': 'Pick it up again',
  'inventory.sheet.putaway': 'Put it away',
  'inventory.sheet.outofbag': 'Take it out of the cupboard',
  'inventory.sheet.sell': 'Sell it back',
  'inventory.sell.title': 'Sell it back?',
  'inventory.sell.line': 'Second-hand pays less than new. It always does.',
  'inventory.sell.gets': 'The shop pays {coins}',
  'inventory.sell.go': 'Sell it',
  'inventory.sell.keep': 'Keep it',
  'inventory.sold.toast': 'Sold. The coins are in the Jar.',
  'inventory.worn.toast': 'On it goes.',
  'inventory.stored.toast': 'In the cupboard.',
  'inventory.paid': 'You paid',

  // Put it down: choosing the corner a bought thing stands in
  'place.title': 'Put it down',
  'place.heading': 'Where it goes',
  'place.pick': 'What are you putting down?',
  'place.plan': 'Plan of the flat',
  'place.room': 'Which room',
  'place.turn': 'Turn it',
  'place.go': 'Put it here',
  'place.lift': 'Pick it up',
  'place.moved': 'Down it goes.',
  'place.lifted': 'Back in your hands.',
  'place.spot': 'Tap a free square, nudge it straight, then put it down.',
  'place.nospot': 'No room for this in here. Try another room.',
  'place.standing.n': '{count} standing in the flat',
  'place.waiting.n': '{count} waiting for a corner',
  'place.empty.title': 'Nothing to put down',
  'place.empty.line': 'Buy a lamp or a rug and it waits here until you find it a corner.',
  'place.empty.action': 'Go to the shop',
  'place.cell': 'Square at {x} across, {z} back',
  'place.nudge.left': 'Nudge it left',
  'place.nudge.right': 'Nudge it right',
  'place.nudge.up': 'Nudge it back',
  'place.nudge.down': 'Nudge it forward',
  'place.chosen': 'Square at {x} across, {z} back is picked.',

  /*
   * The wardrobe. One slot per row, what is in it, and the raccoon wearing
   * it, so a player can see the thing on the animal rather than in a list.
   */
  'wardrobe.title': 'Wardrobe',
  'wardrobe.heading': 'What you have on',
  'wardrobe.note': 'One thing per slot. Putting one on takes the last one off.',
  'wardrobe.empty.title': 'Nothing to wear yet',
  'wardrobe.empty.line': 'The shop sells caps, shades, gloves and slippers.',
  'wardrobe.empty.action': 'Go to the shop',
  'wardrobe.wearing.n': 'Wearing {count}',
  'wardrobe.owned.none': 'You own nothing for this slot yet.',
  'wardrobe.preview': 'You, right now',
  'shop.try.on': 'Goes on your {slot}',
  'shop.try.replaces': 'Takes off: {what}',
  'shop.try.free': 'That slot is empty.',
  'shop.noShow': "Won't show on your raccoon",
  'shop.receipt.wear': 'Put it on',

  // Events and quests
  'events.week.heading': 'The week ahead',
  'events.quests.heading': 'Your jobs',
  'events.log.heading': 'What happened',
  'events.log.empty': 'Nothing yet. Play a day and it fills up.',
  'events.rent.title': 'Rent day',
  'events.rent.line': 'The landlord does not forget, and does not knock twice.',
  'events.day': 'Day',
  'events.day.n': 'Rent week, day {day}',
  'events.today': 'Today',
  'events.quest.due': 'Due day',
  'events.quest.due.n': 'Due day {day}',
  'events.quest.reward': 'Reward',
  'events.quest.done': 'Done',
  'events.quest.missed': 'Missed',
  'events.quest.open': 'Open',
  'events.start.action': 'Into the flat',

  // Leaderboard

  /*
   * The interface kit, the HUD and the multiplayer gate.
   *
   * These were the last twenty-one player-facing strings written into
   * components rather than looked up here. Most are attributes — an
   * `aria-label`, a `placeholder`, a `title` — which are easy to miss
   * because they are not visible on the page, and which a screen reader
   * reads out in English to a player using the game in any other language.
   */
  'kit.wordmark.full': 'ROOMATE, Life in the Trenches',
  'kit.wordmark.tagline': 'Life in the Trenches',
  'kit.sheet.close': 'Close',
  'kit.toast.dismiss': 'Dismiss',
  'kit.tile.locked': 'Locked',
  'kit.tabs.main': 'Main',
  'kit.tabs.more': 'More',
  'kit.players.host': 'Host',
  'kit.players.empty': 'Nobody has moved in yet. The flat is all yours for now.',

  'hud.action.stop': 'Stop',
  // The contextual panel: how long a verb takes, and how much is behind More.
  // Both carry a number, which is why they are here and not in `PANEL_COPY`.
  'hud.panel.minutes': '{n} min',
  'hud.panel.more': '{n} more',
  // --- the phone ---------------------------------------------------------
  // The founder's brief of 8 December: the phone is a navigation centre, not
  // a button, and an app ships when the screen behind it is real. Every id
  // below belongs to something a player can open and use today.
  'phone.open': 'Phone',
  'phone.close': 'Put the phone away',
  'phone.unread': '{count} unread',
  'phone.home': 'Apps',
  'phone.back': 'Back',
  'phone.app.messages': 'Messages',
  'phone.app.wallet': 'Wallet',
  'phone.app.shop': 'Shop',
  'phone.app.map': 'Map',
  'phone.app.work': 'Work',
  'phone.app.bag': 'Bag',
  'phone.app.friends': 'Friends',
  'phone.app.events': 'Events',
  'phone.thread.flat': 'The Flat',
  'phone.thread.flat.line': 'You, and whoever is in.',
  'phone.thread.empty': 'Nothing from the flat yet. Quiet night.',
  'phone.wallet.balance': 'In the jar',
  'phone.wallet.rent': 'Rent due in {days} days',
  'phone.wallet.rent.today': 'Rent is due today',
  'phone.wallet.rent.one': 'Rent due tomorrow',
  'phone.wallet.ledger': 'Every coin that moved',
  'phone.wallet.open': 'Open the Jar',
  // The flat's thread. Every line is true of the flat right now: the rent
  // clock, the state of the place, the open job and the chores counter all
  // come off the simulation, and a line is only written when its condition
  // holds. Nothing here is flavour pretending to be a message.
  'phone.msg.welcome': 'Keys are yours. Rent is not a suggestion.',
  'phone.msg.rent.soon': 'Rent in {days} days. Start finding it.',
  'phone.msg.rent.tomorrow': 'Rent tomorrow. Do not make me ask twice.',
  'phone.msg.rent.today': 'Rent is due today. Right now, ideally.',
  'phone.msg.mess': 'This place is a state. Someone do something.',
  'phone.msg.quest': 'Still waiting on this: {condition}',
  'phone.msg.chores': 'That is {count} chores done. Noted.',
  // Messages you send. Every status here is something the server or the
  // running flat actually reported; nothing is shown to make it feel alive.
  'phone.msgs.new': 'New chat',
  'phone.msgs.group': 'New group',
  'phone.msgs.empty': 'No chats yet. Pick someone and say hello.',
  'phone.msgs.flat.preview': 'News from the flat',
  'phone.msgs.you': 'You: {text}',
  'phone.contacts.title': 'Who to message',
  'phone.contacts.cast': 'In the flat',
  'phone.contacts.players': 'Players here now',
  'phone.contacts.players.none': 'No other players here right now.',
  'phone.contacts.earlier': 'Talked to before',
  'phone.contacts.none': 'Nobody to message yet. The flat is empty.',
  'phone.presence.online': 'Online',
  'phone.presence.away': 'Connection dropped',
  'phone.presence.offline': 'Offline',
  'phone.presence.asleep': 'Asleep',
  'phone.presence.typing': 'Typing',
  'phone.presence.members': '{count} people',
  'phone.compose.field': 'Message {name}',
  'phone.compose.send': 'Send',
  'phone.compose.left': '{count} left',
  'phone.compose.closed': 'Messages need them online.',
  'phone.status.sending': 'Sending',
  'phone.status.sent': 'Sent',
  'phone.status.delivered': 'Delivered',
  'phone.status.read': 'Read',
  'phone.fail.retry': 'Not sent. Tap to try again.',
  'phone.fail.offline': 'Not connected. Tap to try again.',
  'phone.fail.timeout': 'No answer. Tap to try again.',
  'phone.fail.gone': 'They left before it landed.',
  'phone.fail.closed': 'They are not taking messages.',
  'phone.fail.link': 'No links, emails or numbers.',
  'phone.fail.unkind': 'Keep it kind. That did not send.',
  'phone.fail.soon': 'Easy. A second between messages.',
  'phone.thread.mute': 'Mute this chat',
  'phone.thread.unmute': 'Unmute this chat',
  'phone.thread.start': 'Say something. It stays on your phone.',
  'phone.thread.asleep': '{name} is asleep. They read it on waking.',
  'phone.thread.offline': '{name} is offline right now.',
  'phone.group.name': 'Group name',
  'phone.group.pick': 'Pick two or more people',
  'phone.group.make': 'Start group',
  'phone.group.refused.name': 'Give the group a name.',
  'phone.group.refused.few': 'Pick at least two people.',
  'phone.group.refused.many': 'Too many. Eight at most, you included.',
  'phone.day.yesterday': 'Yesterday',
  'phone.app.nosy': 'Nosy',
  'phone.app.notices': 'Notices',
  'phone.notices.empty': 'Nothing new. It is quiet. Suspiciously quiet.',
  'phone.notices.unseen': '{count} new notices',
  'phone.nosy.field': 'Ask about places, money, work',
  'phone.nosy.send': 'Ask Nosy',
  'phone.nosy.hello': 'Ask me where things are, or how rent works.',
  'phone.nosy.private': 'Answers come from the game. Nothing leaves your phone.',
  'phone.nosy.clear': 'Clear chat',
  'phone.nosy.place.open': 'Open',
  'phone.nosy.place.closed': 'Shut now',
  'phone.nosy.place.listed': 'Not open yet',
  'phone.nosy.place.here': 'You are here',
  'phone.nosy.job.now': 'On now',
  'phone.nosy.job.later': 'Later today',
  'phone.nosy.job.shut': 'Done for today',
  'phone.nosy.job.unknown': 'Hours on the board',
  'phone.nosy.job.yes': 'You can take it',
  'phone.nosy.job.no': 'Not for you yet',
  'phone.nosy.money.balance': 'You have',
  'phone.nosy.money.rent': 'Rent',
  'phone.nosy.money.due': 'Due day {day}',
  'phone.nosy.money.short': 'Short by',
  'phone.nosy.go.title': 'The map plans the trip.',
  'phone.nosy.go.line': 'Nothing moves until you confirm it there.',
  'phone.nosy.go.open': 'Open map',
  'phone.nosy.go.not': 'Not now',
  'phone.tonight.title': 'Tonight',
  'phone.tonight.next': 'Next big night',
  'phone.tonight.door': 'Door {amount}',
  'phone.tonight.free': 'Free in',
  'phone.tonight.buy': 'Ticket {amount}',
  'phone.tonight.with': '{act} at {venue}',
  'phone.tonight.buying': 'Asking the box office',
  'phone.tonight.held': 'Ticket in your name',
  'phone.tonight.paid': 'Paid {amount} Coins',
  'phone.tonight.when': '{day}, {from} to {to}',
  'streak.label': 'Streak: {count} days',
  'streak.kept': 'Today is kept',
  'streak.atRisk': 'Today is not kept yet',
  'streak.unsynced': 'Not synced yet',
  'streak.remind': 'Finish a day tonight to keep your {count}-day streak.',
  'streak.rested': 'Rest day used. Your streak carried over.',
  'streak.broke': 'Streak reset. Day one starts now.',
  'streak.milestone.title': 'Streak milestone',
  'streak.milestone.days': '{count} days in a row',
  'streak.milestone.reward': '{amount} Coins in your wallet',
  'streak.milestone.done': 'Nice',
  'streak.best': 'Best streak: {count} days',
  'streak.reward': '{count}-day streak: {amount} Coins in your wallet',
  'settings.streak.label': 'Streak reminder',
  'settings.streak.hint': 'One evening nudge when today is not kept yet.',
  'phone.ago.now': 'now',
  'phone.ago.minutes': '{count} min',
  'phone.notice': '{name}: {text}',
  'phone.notice.invite': '{name} invited you to {group}',
  'phone.invite.card': '{name} invited you',
  'phone.invite.join': 'Join',
  'phone.invite.decline': 'Not now',
  'phone.invite.title': 'Invite to the group',
  'phone.invite.add': 'Invite',
  'phone.invite.sent': 'Invited',
  'phone.invite.none': 'Everyone here is already in.',
  'phone.group.leave': 'Leave group',
  'phone.group.waiting': 'Invites sent. Waiting for them.',
  'phone.group.left': 'You are not in this group any more.',
  'phone.group.players': 'Players here now',
  'phone.group.mixed': 'Roommates or players, not both in one group.',
  'phone.group.starting': 'Starting the group',
  'phone.group.failed': 'The group did not start. Try again.',
  'hud.tabs.menu': 'Menu',
  'hud.tabs.where': 'Where to',
  'hud.settings': 'Settings',
  // The folded status chip and the key that clears the screen (D-001).
  'hud.status.open': 'How you are',
  'hud.status.close': 'Fold it away',
  'hud.hide': 'Hide buttons',
  'hud.show': 'Show buttons',
  'hud.emote': 'Emote',
  'hud.emote.close': 'Close emotes',
  // The wheel over the right thumb. Five verbs, and every one of them sends
  // the raccoon to a real thing in the flat and starts a real interaction.
  'hud.wheel.label': 'Actions',
  'hud.wheel.cook': 'Cook',
  'hud.wheel.chores': 'Chores',
  'hud.wheel.rest': 'Rest',
  'hud.wheel.wash': 'Freshen up',
  'hud.wheel.unwind': 'Unwind',
  // Go: the key at the end of the action bar and the sheet behind it.
  'wayout.aria': 'Ways out of here',
  'go.key': 'Go',
  'go.title': 'Go somewhere',
  'go.out': 'Ways out',
  'go.town': 'Around town',
  'hud.event.heading': 'And so',
  'hud.event.dismiss': 'Get on with it',
  'hud.roommates.alone': 'Nobody else is home. Enjoy the quiet while it lasts.',
  'hud.roommates.where': '{doing} · {room}',
  'hud.roommates.title': 'Roomates ({here}/{capacity})',
  /* The roster's one mark each: what it means, for a screen reader and for
     anyone who taps and holds it. See `castMark`. */
  'hud.roommates.mark.heart': '{name} thinks well of you.',
  'hud.roommates.mark.alert': '{name} is annoyed with you.',
  'hud.roommates.mark.zzz': '{name} is out cold.',
  'hud.roommates.mark.question': 'You barely know {name} yet.',
  'hud.clock.day': 'Day {day}',
  /* The hour and the sky, beside the clock and under its icon. */
  'hud.clock.sky': '{phase} · {weather}',
  /*
   * The player's own coins, named wherever a balance shows (Lane 9's R-19):
   * what the HUD's coin chip shows and a desk charges. The household's
   * shared jar is named on the rent card (`pause.rent.jar`).
   */
  'money.purse.yours': 'Your coins',
  'money.purse.yours.label': 'Yours',
  'money.purse.yours.balance': 'Your coins: {coins} coins',
  'money.paidFrom.yours': 'Paid from your coins',
  /** The odds under an event choice, and the name of a timed action's ring. */
  'hud.event.chance': '{chance} it goes your way.',
  'hud.action.progress': 'Progress',

  'join.name.label': 'Your name',
  'join.name.placeholder': 'Raccoon',
  'join.code.label': 'Flat code (leave empty to open a new one)',
  'join.code.placeholder': 'BCDF',
  'join.line.new': 'Open a flat and invite a friend.',
  'join.line.code': 'Joining flat {code}',
  'join.cast.label': 'Your raccoon',
  'join.action.play': 'Play',
  'net.status.connecting': 'Finding the flat',
  'net.status.reconnecting': 'Reconnecting',
  'net.action.retry': 'Try again',
  'net.action.fresh': 'Start a new flat',

  /*
   * What each emote mark is, in words. The screen reader used to be handed
   * the protocol's own enum — "Emote: zzz" — which is a wire value, not a
   * sentence, and §6 bars debug text from anything a player can reach.
   */

  /*
   * Ranks. A tier is earned by the four things the flat counts, and the
   * table has four raccoons in it, so every line here is a label on a
   * number rather than a sentence about one.
   */
  'ranks.you.heading': 'Where you stand',
  'ranks.place.n': 'Place {place} of {total}',
  'ranks.next.n': '{points} points to {tier}',
  'ranks.next.top': 'Top of the ladder. Nothing above this.',
  'ranks.criteria.heading': 'What earns it',
  'ranks.criteria.note': 'Four counts, one score. A full lease week is one hundred.',
  'ranks.flat.heading': 'The flat',
  'ranks.flat.note': 'Scored from the days the flat saw. Four raccoons, one sink.',
  'ranks.ladder.heading': 'The ladder',
  'ranks.ladder.note': 'Six tiers. You climb by living here properly.',
  'ranks.week.heading': 'Your days',
  'ranks.you': 'You',
  'ranks.of.n': '{value} of {target}',
  'ranks.tier': 'Tier',
  'ranks.score': 'Score',

  /*
   * Friends. The three who live here, what they make of you, and what moves
   * it. Driven by the days already played, never by a guess.
   */
  'friends.flat.heading': 'Who you live with',
  'friends.flat.note': 'What they make of you, from the days you have shared.',
  'friends.days.n': '{days} days shared',
  'friends.days.none': 'First impressions only',
  'friends.standing': 'Standing',
  'friends.moves.up': 'Wins you over',
  'friends.moves.down': 'Costs you',
  'friends.open.n': 'More about {name}',
  'friends.sheet.leans': 'Spends his days: {goals}',
  'friends.sheet.bed.n': 'Sleeps in the {room}',
  'friends.moves.heading': 'What moves them',

  /*
   * The map. One flat, drawn from above. Nothing here names a city, because
   * there is not one.
   */
  /* One instruction across the top of the map, as
     `docs/refs/city/26-world-map-pick-a-home.jpg` has it: the player is told
     what to do once, in a line, before anything else on the screen. */
  'map.lead': 'Tap a place to see the fare.',
  'map.plan.heading': 'Flat 3B, from above',
  'map.plan.note': 'Nine rooms, four raccoons and one sink.',
  'map.you': 'You',
  'map.live.on': 'Live from the flat.',
  'map.live.off': 'Nobody moves while you are out here. Walk in and they will.',
  'map.where.heading': 'Who is where',
  'map.room.in': 'In the {room}',
  'map.room.unknown': 'Somewhere in the flat',
  'map.room.bed': 'Sleeps in the {room}',
  'map.action.play': 'Walk in',
  /*
   * The map's four levels. Not the camera's five stops: the map answers
   * "where could I go", and choosing a place starts a journey.
   * `docs/world/WORLD-DIRECTIVE.md` section 2 keeps the two apart, and so
   * does this wording — nothing here talks about looking closer.
   */
  'map.level.label': 'Which level',
  'map.none': 'Nothing to show at this level yet.',
  'map.up': 'Out one level',
  'map.here': 'You are here',
  'map.shut': 'Shut',
  'map.listed': 'Not open yet',
  'map.inside': 'Look inside',
  'map.go': 'Go here',
  /*
   * The head-count, and the price of getting there. Both are the city
   * references' one good idea: a place says how busy it is and what the
   * fare is before you commit, rather than after.
   */
  'map.count.label': '{count} here now',
  'map.way.free': '{mode}, {minutes} min, free',
  'map.way.fare': '{mode}, {minutes} min, {coins}',
  'map.way.none': 'No way there from here yet',
  'map.go.free': 'Go, free',
  'map.go.fare': 'Go, {coins}',
  'map.stack.note': 'Every floor of this building, from the top down.',
  'map.open.heading': 'Where you can go',
  'map.open.none': 'Everything here is somewhere you already are.',
  /*
   * What a place is for, said before the fare is paid. The founder's
   * complaint about the location selector, in a line per place: the chip
   * names the kind of place, the line says what you can do there, and the
   * filter lets a player read the city by what they need rather than by the
   * order the world happens to list it in.
   */
  'map.filter.label': 'What kind of place',
  'map.filter.all': 'All',
  /*
   * The map as a navigation product (Lane 15, `docs/design/MAP.md`). Every
   * number these lines carry comes from the destination registry; a
   * straight-line distance always says "about".
   */
  'nav.search': 'Search places',
  'nav.search.clear': 'Clear the search',
  'nav.nearby': 'Nearby',
  'nav.saved': 'Saved',
  'nav.results': 'Found',
  'nav.none.search': 'Nothing by that name here. Try another word.',
  'nav.none.saved': 'Nothing saved yet. Tap the bookmark on a place.',
  'nav.metres': '{metres} m',
  'nav.km': '{km} km',
  'nav.about': 'about {distance}',
  'nav.min.under': 'under 1 min',
  'nav.min': '{minutes} min',
  'nav.hours': '{hours} h {minutes} min',
  'nav.walk': '{time} walk',
  'nav.locked': 'Locked',
  'nav.built': 'No way in yet',
  'nav.open.always': 'Open now',
  'nav.word.open': 'Open',
  'nav.word.shut': 'Shut',
  'nav.open.until': 'Open until {time}',
  'nav.shut.until': 'Shut, opens {time}',
  'nav.back.game': 'Back to the game',
  'nav.back.list': 'Back to the list',
  'nav.back.place': 'Back to the place',
  'nav.save': 'Save this place',
  'nav.unsave': 'Remove from saved',
  'nav.stat.distance': 'Distance',
  'nav.stat.walk': 'On foot',
  'nav.stat.status': 'Now',
  'nav.do': 'What you can do',
  'nav.ways': 'Ways there',
  'nav.reach.walk': 'Walk',
  'nav.reach.taxi': 'Taxi',
  'nav.reach.loop': 'The Loop',
  'nav.reach.bus': 'Bus',
  'nav.reach.metro': 'Metro',
  'nav.reach.glide': 'The Glide',
  'nav.reach.intercity': 'Train',
  'nav.reach.ferry': 'Ferry',
  'nav.near': 'Near it',
  'nav.open.area': 'Open the district',
  'nav.confirm': 'Confirm the trip',
  'nav.confirm.go': 'Confirm and go',
  'nav.trip': 'The trip',
  'nav.how': 'How to get there',
  'nav.on.way': 'On the way',
  'nav.from': 'From {place}',
  'nav.arrived': 'Arrived',
  'nav.took': 'Took',
  'nav.paid': 'Paid',
  'nav.now': 'Now',
  'nav.day': 'Day {day}, {time}',
  'nav.level.city': 'City',
  'nav.level.district': 'District',
  'nav.level.street': 'Street',
  'nav.sheet.hide': 'Hide the list',
  'nav.sheet.show': 'Show the list',
  'nav.zoom.in': 'Zoom in',
  'nav.zoom.out': 'Zoom out',
  'nav.locate': 'Show where you are',
  'nav.taxi.near': 'Too close for a taxi. It is a short walk.',
  'nav.taxi.hours': 'No taxis at this hour.',
  'nav.taxi.here': 'You are already here.',
  'nav.taxi.nowhere': 'No taxi goes there.',
  'nav.way.taxi': '{wait} min wait',
  'nav.way.ride': '{lines}, leaves {time}',
  'nav.way.best': 'Best',
  'nav.paid.note': '{way} to {place}',
  'nav.group': '{name} and {count} more here. Tap to look closer.',
  'map.none.here': 'Nothing of that kind here. Try another filter.',

  /*
   * Finding somewhere new. The reward is real money or it is not mentioned:
   * `map.discovery.pays` is a promise about a place not yet visited, and
   * `discovery.paid` is only ever drawn with a Trail entry behind it.
   */
  'map.discovery.seen': 'Been here',
  'map.discovery.pays': 'First visit pays {coins} Coins',
  'discovery.note': 'Found {place}',
  'discovery.paid': 'First visit here. {coins} Coins into your purse.',

  /*
   * Travel. One fare table, one clock, one purse: the lines below say what
   * a journey costs before it starts and what it cost after it ended.
   */
  'travel.title': 'Getting there',
  'travel.ways': 'Ways to {place}',
  'travel.distance': '{metres} m away',
  'travel.minutes': '{minutes} min',
  'travel.wait': 'includes {minutes} min waiting',
  'travel.free': 'Free',
  'travel.fare': 'Fare {coins}',
  'travel.depart': 'Set off',
  'travel.cancel': 'Not now',
  'travel.cancel.note': 'Nothing is charged until you set off.',
  'travel.none': 'Nothing runs from here to there yet.',
  'travel.going': 'On the way to {place}',
  'travel.left': '{minutes} min left',
  'travel.nocancel': 'No getting out halfway. Sit tight.',
  'travel.riding': 'Riding',
  'travel.walking': 'Walking',
  'travel.arrived': 'You are at {place}',
  'travel.arrived.door': 'You are at the door of {place}',
  'travel.arrived.took': 'Took {minutes} min',
  'travel.arrived.free': 'Cost you nothing but time',
  'travel.arrived.time': 'Day {day}, {time}',
  'travel.arrived.walkin': 'Walk in',
  'travel.arrived.stay': 'Stay on the map',
  'travel.refuse.here': 'You are already here.',
  'travel.refuse.shut': 'Not open to visitors yet.',
  'travel.refuse.mode': 'That way does not run from here.',
  'travel.refuse.coins': 'Not enough coins for that fare.',
  'travel.refuse.retry': 'Pick another way',

  /*
   * Events. The house events the director can roll, read off the same table
   * the simulation rolls from.
   */
  'events.house.heading': 'What the flat can throw at you',
  'events.house.note': 'Every one is a choice with a price. These can land now.',
  'events.house.now': 'Could land now',
  'events.house.anytime': 'Any hour',
  'events.house.choices.n': '{count} ways out',
  'events.phase.now': 'It is {phase} in the flat',
  'events.phase.next': 'Day {day} has not started yet',

  /*
   * The Jar: the money screens. One lexicon, from docs/world/NAMING.md —
   * the Jar, Send, Ask, the Stash, the Trail, Papers. Never a currency
   * symbol, and nothing anywhere that sells coins for real money.
   */
  'jar.title': 'The Jar',
  'jar.balance.label': 'In the jar',
  'jar.action.send': 'Send',
  'jar.action.ask': 'Ask',
  'jar.action.stash': 'The Stash',
  'jar.action.trail': 'The Trail',
  'jar.stash.held': 'Put by',
  'jar.runway.days': 'Lasts about {days} days at this rate',
  'jar.runway.none': 'Nothing going out yet',
  'jar.goal.heading': 'Saving for',
  'jar.goal.short': 'Still to find',
  'jar.goal.reached': 'Reached. Take it out when you like.',
  'jar.goal.none.title': 'Nothing saved for yet',
  'jar.goal.none.line': 'Name a thing you want. The Stash counts towards it.',
  'jar.goal.none.action': 'Open a goal',
  'jar.owe.heading': 'What you owe',
  'jar.owe.none': 'You owe nobody. Rare.',
  'jar.waiting.heading': 'Waiting on',
  'jar.waiting.none': 'Nothing out with anyone.',
  'jar.papers.heading': 'Papers',
  'jar.papers.ok': '{count} in order',
  'jar.papers.soon': '{name} lapses in {days} days',
  'jar.papers.lapsed': '{name} has lapsed',
  'jar.papers.none': 'Nothing on file yet',
  'jar.note.opening': 'Opening balance',
  'jar.note.earned': 'Earned in the flat',
  'jar.note.spent': 'Spent in the flat',

  // Send: pick a player, name an amount, and pass the guard first.
  'send.title': 'Send',
  'send.who.label': 'Who gets it',
  'send.who.hint': 'Three to twenty letters, numbers, dash or underscore.',
  'send.who.placeholder': 'their handle',
  'send.recent.heading': 'Who you deal with',
  'send.recent.none': 'Nobody yet. Type a handle.',
  'send.amount.label': 'How much',
  'send.amount.placeholder': '0',
  'send.note.label': 'What it is for',
  'send.note.placeholder': 'the pizza',
  'send.action': 'Send it',
  'send.preview.label': 'You send',
  'send.preview.to': 'to {name}',
  'send.preview.nobody': 'Pick who gets it',
  'send.preview.after': 'Left after',
  'send.working': 'Sending',
  'send.guard.confirm': 'I have read it. Send.',
  'send.guard.back': 'Not now',
  'send.guard.title': 'Before it goes',
  'send.didyoumean': 'Did you mean {name}?',
  'send.didyoumean.use': 'Use {name} instead',
  'send.receipt.title': 'Gone',
  'send.receipt.line': 'to {name}',
  'send.receipt.left': 'Left in the jar',
  'send.receipt.done': 'Back to the Jar',
  'send.receipt.again': 'Send another',
  'send.failed': 'That did not go through.',
  'send.retry': 'Try it again',

  // Ask: a request out, and the two lists it lands in.
  'ask.title': 'Ask',
  'ask.form.heading': 'Ask someone',
  'ask.who.label': 'Who owes you',
  'ask.amount.label': 'How much',
  'ask.note.label': 'What it is for',
  'ask.action': 'Ask for it',
  'ask.working': 'Asking',
  'ask.sent': 'Asked {name} for {amount}.',
  'ask.owe.heading': 'They asked you',
  'ask.owe.none.title': 'Nobody is waiting on you',
  'ask.owe.none.line': 'When a roommate asks, it lands here.',
  'ask.waiting.heading': 'You asked them',
  'ask.waiting.none.title': 'You have asked nobody',
  'ask.waiting.none.line': 'Ask for a share of something and watch it here.',
  'ask.row.for': 'for {note}',
  'ask.row.nonote': 'no reason given',
  'ask.pay': 'Pay',
  'ask.paying': 'Paying',
  'ask.decline': 'Decline',
  'ask.cancel': 'Take it back',
  'ask.paid': 'Paid {name}.',
  'ask.declined': 'Turned it down.',
  'ask.cancelled': 'Taken back.',

  // The Trail: every movement, by day.
  'trail.title': 'The Trail',
  'trail.tabs': 'Which way the coins went',
  'trail.tab.all': 'All',
  'trail.tab.in': 'In',
  'trail.tab.out': 'Out',
  'trail.search.label': 'Find a line',
  'trail.search.placeholder': 'a name or a note',
  'trail.totals.in': 'In',
  'trail.totals.out': 'Out',
  'trail.totals.net': 'Net',
  'trail.day': 'Day {day}',
  'trail.none.title': 'Nothing has moved yet',
  'trail.none.line': 'Earn something, spend something, and it shows up here.',
  'trail.search.none.title': 'No line says that',
  'trail.search.none.line': 'Try a shorter word, or a roommate.',
  'trail.line.title': 'What this was',
  'trail.line.with': 'With {name}',
  'trail.line.when': 'Day {day}, {time}',
  'trail.line.after': 'Left in the jar',
  'trail.line.nonote': 'Nobody wrote down what it was for.',
  'trail.kind.earn': 'Earned',
  'trail.kind.spend': 'Spent',
  'trail.kind.transfer-out': 'Sent',
  'trail.kind.transfer-in': 'Came in',
  'trail.kind.refund': 'Given back',
  'trail.kind.rent': 'Rent',
  'trail.kind.bill': 'Bill',

  // The Stash: money out of reach, and what it is for.
  'stash.title': 'The Stash',
  'stash.pot.label': 'Put by',
  'stash.amount.label': 'How much',
  'stash.in': 'Put by',
  'stash.out': 'Take out',
  'stash.working': 'Moving it',
  'stash.moved.in': 'Put {amount} by.',
  'stash.moved.out': 'Took {amount} out.',
  'stash.goals.heading': 'Saving for',
  'stash.goal.new.heading': 'Something to save for',
  'stash.goal.label': 'What it is',
  'stash.goal.label.placeholder': 'a better chair',
  'stash.goal.target': 'What it costs',
  'stash.goal.open': 'Open it',
  'stash.goal.opened': 'Saving for {name}.',
  'stash.goal.days': '{days} days at this rate',
  'stash.goal.days.never': 'Put something by and this says how long.',
  'stash.goal.reached': 'Reached',
  /* On a goal the pot has covered. Pressing it closes the goal, not the pot. */
  'stash.goal.take': 'Mark it reached',
  'stash.goal.took': 'Reached. The coins stay put.',
  'stash.goal.reached.day': 'Reached on day {day}',
  'stash.goal.short': 'Still to find',
  'stash.goals.none.title': 'No goal yet',
  'stash.goals.none.line': 'A pot with a name on it is easier to fill.',

  // Papers: the documents a life needs, and what each one unlocks.
  'papers.title': 'Papers',
  'papers.held.heading': 'What you hold',
  'papers.summary.label': 'On file',
  'papers.summary.lapsed': '{count} lapsed. The office can renew it.',
  'papers.summary.soon': '{count} lapsing soon',
  'papers.summary.ok': 'Everything is in order',
  'papers.summary.missing': '{count} more you could get',
  'papers.missing.heading': 'What you could get',
  'papers.office': 'From the {office}',
  'papers.unlocks': 'Lets you {what}',
  'papers.days': '{days} days left',
  'papers.forever': 'Never lapses',
  'papers.soon': 'Lapses soon',
  'papers.lapsed': 'Lapsed',
  'papers.free': 'No fee',
  'papers.needs': 'Needs your {name} first',
  'papers.none.title': 'Nothing on file',
  'papers.none.line': 'Every office wants a resident card before anything else.',
  'papers.permission.rent-a-flat': 'rent a flat',
  'papers.permission.take-a-job': 'take paid work',
  'papers.permission.open-savings': 'open the Stash',
  'papers.permission.drive': 'drive',
  'papers.permission.board-a-flight': 'board a flight',
  'papers.permission.ride-transit': 'ride the transit',
  'papers.permission.see-a-doctor': 'see a doctor',
  'papers.permission.study': 'study',
  'papers.permission.trade': 'sell from a stall',
  'papers.permission.keep-a-pet': 'keep a pet',

  'emote.alert': 'Something is up',
  'emote.question': 'Asking a question',
  'emote.heart': 'Very happy',
  'emote.zzz': 'Sleepy',

  /*
   * The Den: who this raccoon is, and everything they can change. The
   * settings rows themselves are not here — their words live in `DEN` in
   * `profile/den.ts`, because the tree is data and the screen renders it.
   * What is here is everything around those rows.
   */
  'den.title': 'The Den',
  'den.open': 'The Den',
  'den.unnamed': 'No handle yet',
  'den.level': 'Level {level}',
  'den.level.ring': 'Level {level}, {into} of {span} to the next',
  'den.level.toNext': '{into} of {span} to the next',
  'den.nights.n': '{days} nights in',
  'den.nights.one': 'First night in',
  'den.nights.none': 'No nights in yet',
  'den.nights.lapsed': 'The run ended. Tonight starts a new one.',
  'den.blurb.none': 'Nothing said about themselves yet.',
  'den.next.heading': 'Next Milepost',
  'den.next.none': 'Every Milepost passed. All of them.',
  'den.next.at': '{have} of {at}',
  'den.mileposts.open': 'The road so far',
  'den.settings.heading': 'Settings',
  'den.ask.keep': 'Leave it',
  'den.ask.go': 'Do it',
  'den.wipe.title': 'Start again?',
  'den.wipe.body': 'This deletes this raccoon, their coins and everything they own.',
  'den.wipe.again.title': 'Really? There is no undo.',
  'den.wipe.again.body': 'Press once more and the flat forgets you.',
  'den.wipe.again.go': 'Delete everything',
  'den.wipe.done': 'Gone. A new raccoon, then.',
  'den.hints.done': 'The hints will teach you again in the flat.',
  'den.read.version': 'Build {build}',
  'den.read.handle': 'Known as {handle}',
  'den.read.daysPlayed': '{days} days lived here',
  'den.read.level': 'Level {level}',
  'den.read.unset': 'Not set yet',

  // Your handle: changing it, and the one refusal it can give.
  'den.handle.title': 'Your handle',
  'den.handle.label': 'Handle',
  'den.handle.hint': 'Three to twenty: letters, numbers, dash or underscore.',
  'den.handle.placeholder': 'tinroof',
  'den.handle.save': 'Keep it',
  'den.handle.cancel': 'Leave it',
  'den.handle.bad': 'That is not a handle this game can reach.',
  'den.handle.same': 'That is already your handle.',
  'den.handle.saved': 'Handle kept.',
  'den.handle.failed': 'That did not save. Try once more.',

  // A line about you.
  'den.blurb.title': 'A line about you',
  'den.blurb.label': 'Your line',
  'den.blurb.hint': 'Twelve words. Everyone in the block sees it.',
  'den.blurb.placeholder': 'Pays rent late, washes up early',
  'den.blurb.save': 'Keep it',
  'den.blurb.saved': 'That is your line now.',

  // Keeping your coins: the four things worth knowing before you send any.
  'den.safety.title': 'Keeping your coins',
  'den.safety.one': 'Coins you send are gone. Nobody can pull them back.',
  'den.safety.two': 'Check every letter of a handle. One is a trap.',
  'den.safety.three': 'Nobody here will ever ask for your handle to pay you.',
  'den.safety.four': 'A deal that has to happen now is not a deal.',
  'den.safety.note': 'Nothing in this game can be bought with real money.',

  // Who made this.
  'den.credits.title': 'Who made this',

  /*
   * Mileposts: the road already walked. Each line is written in
   * `profile/mileposts.ts`, so what is here is the frame around them.
   */
  'mileposts.title': 'Mileposts',
  'mileposts.note': 'What you have done here, in the order you did it.',
  'mileposts.walked': '{done} of {total} passed',
  'mileposts.done.heading': 'Behind you',
  'mileposts.ahead.heading': 'Ahead',
  'mileposts.passed': 'Passed',
  'mileposts.progress': '{have} of {at}',
  'mileposts.empty.title': 'Nothing behind you yet',
  'mileposts.empty.line': 'Live a day in the flat. The first one is cheap.',

  /*
   * Lights Out: the card at the end of a sim day. The lines on it come from
   * `lightsOutLine` in content and the sim decides which ones appear; these
   * are the words around them.
   */
  'lightsout.day': 'Day {day}',
  'lightsout.close': 'Goodnight',
  'lightsout.off': 'Stop showing this',
  'lightsout.off.done': 'No more cards. The Den can bring them back.',
  'lightsout.quiet': 'Nothing much happened. That is a kind of win.',
  /*
   * The account: sign up, sign in, sign out, forgotten password.
   *
   * Two rules hold here. The humour stays in the empty states and the
   * waiting lines; anything about money, a password or a refusal is plain
   * and exact. And every refusal a player can read is one of these lines,
   * never a server's own sentence, except the three money refusals the
   * database writes in words a player can act on.
   */
  'account.panel.heading': 'Account',
  'account.guest.title': 'Playing as a guest',
  'account.guest.line': 'Your flat lives in this browser. An account keeps it.',
  'account.guest.action': 'Sign in or sign up',
  'account.restoring': 'Finding your flat',
  'account.signedin.as': 'Signed in as {email}',
  'account.signin.title': 'Welcome back',
  'account.signin.line': 'Your flat, your Coin, your mess. All still here.',
  'account.signup.title': 'Make an account',
  'account.signup.line': 'One email, one password. Your wallet opens with 500 Coin.',
  'account.forgot.title': 'Forgotten password',
  'account.forgot.line': 'Give us the email. We send a link to set a new one.',
  'account.forgot.sent': 'Link sent. Set a new password, then sign in.',
  'account.name.label': 'Name in the flat',
  'account.email.label': 'Email',
  'account.email.hint': 'The one you can read today.',
  'account.password.label': 'Password',
  'account.password.hint': 'Eight characters or more.',
  'account.password.show': 'Show password',
  'account.password.hide': 'Hide password',
  'account.action.signin': 'Sign in',
  'account.action.signup': 'Sign up',
  'account.action.signout': 'Sign out',
  'account.action.forgot': 'Forgotten your password?',
  'account.action.send': 'Send the link',
  'account.action.close': 'Not now',
  'account.switch.signup': 'No account yet? Sign up',
  'account.switch.signin': 'Got one already? Sign in',
  'account.busy.signin': 'Signing in',
  'account.busy.signup': 'Opening your flat',
  'account.busy.send': 'Sending',
  'account.busy.signout': 'Signing out',
  'account.error.email': 'That email does not look right.',
  'account.error.password': 'Eight characters or more, please.',
  'account.error.name': 'Two to fourteen letters, please.',
  'account.error.credentials': 'Email or password is wrong.',
  'account.error.exists': 'That email already has an account. Sign in instead.',
  'account.error.confirm': 'Confirm the email we sent, then sign in.',
  'account.error.rate': 'Too many tries. Wait a minute and go again.',
  'account.error.network': 'No answer from the server. Check your connection.',
  'account.error.generic': 'That did not work. Try again.',
  'account.error.unconfigured': 'Accounts are not set up in this build.',
  'account.confirm.title': 'Check your email',
  'account.confirm.line': 'Confirm the address, then sign in and the Coin is yours.',
  'account.retry': 'Try again',

  /*
   * The wallet, as the server keeps it. Nothing on this list is a joke: a
   * balance, a price and a line of the ledger are exact or they are wrong.
   */
  'wallet.heading': 'Your wallet',
  'wallet.balance.label': 'Balance',
  'wallet.loading': 'Reading your wallet',
  'wallet.failed': 'Could not read your wallet.',
  'wallet.ledger.heading': 'Coin in and out',
  'wallet.ledger.empty.title': 'Nothing has moved yet',
  'wallet.ledger.empty.line': 'Buy a coffee. The line below will say so.',
  'wallet.ledger.order': 'Newest first',
  'wallet.ledger.in': '+{amount}',
  'wallet.ledger.out': '-{amount}',
  'wallet.ledger.reason.bonus': 'Starting Coin',
  'wallet.ledger.reason.purchase': 'Bought something',
  'wallet.ledger.reason.sale': 'Sold something',
  'wallet.ledger.reason.gift_sent': 'Sent to a roommate',
  'wallet.ledger.reason.gift_received': 'From a roommate',
  'wallet.ledger.reason.other': 'Adjustment',
  'wallet.post.heading': 'Post',
  'wallet.post.empty.title': 'No post today',
  'wallet.post.empty.line': 'Quiet is good. It means nobody has borrowed anything.',
  'wallet.things.heading': 'What you own',
  'wallet.things.empty.title': 'Nothing of your own yet',
  'wallet.things.empty.line': 'The shop has a cap for pocket change.',
  'wallet.things.count': '{count} of them',

  /*
   * The shop, once it is the real one: stock, prices and stock counts come
   * off the server, and so does the balance the receipt prints.
   */
  'shop.live.heading': 'Stock',
  'shop.live.loading': 'Opening the shop',
  'shop.live.failed': 'The shop would not open.',
  'shop.paying': 'Paying',
  'shop.sell': 'Sell',
  'shop.selling': 'Selling',
  'shop.sell.for': 'Sells back for {amount}',
  'shop.sell.none': 'No trade-in on this one',
  'shop.cat.wearable': 'Wearable',
  'shop.cat.furniture': 'Furniture',
  'shop.cat.food': 'Food',
  'shop.cat.decor': 'Decor',
  'shop.cat.gift': 'Gifts',
  'shop.cat.ticket': 'Tickets',
  'shop.cat.other': 'Odds and ends',
  'shop.signedout.title': 'The till needs a name',
  'shop.signedout.line': 'Sign in and your Coin follows you between devices.',

  // Help, Report and the staff screens
  ...SUPPORT_COPY,
  ...SPIN_COPY,
  ...CLOUD_COPY,
} as const;

export type CopyId = keyof typeof SHELL_COPY;

/** What a line's `{placeholders}` are filled with. */
export type CopyVars = Readonly<Record<string, string | number>>;

/**
 * Look up a line by its id. The only way a screen gets player-facing text.
 *
 * A line may carry `{placeholders}`, filled from `vars`. That exists so a
 * sentence is never assembled in a screen out of two ids and a number:
 * English puts the day after the word and the percent sign after the
 * figure, and plenty of languages do neither. A placeholder with nothing to
 * fill it is left as it is, so a missing value shows up in review rather
 * than silently reading as a finished sentence.
 */
export function t(id: CopyId, vars?: CopyVars): string {
  const line = SHELL_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
