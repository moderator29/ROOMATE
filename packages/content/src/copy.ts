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

export const SHELL_COPY = {
  // Boot and title
  'boot.label.fonts': 'Warming up the flat',
  'boot.label.assets': 'Unpacking the raccoons',
  'boot.label.nearly': 'Nearly there',
  'boot.label.ready': 'Ready',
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
  'home.lastnight.action': 'See the week',
  'home.lastnight.fix.chores': 'Chores. The sink is winning.',
  'home.lastnight.fix.clean': 'A proper clean, before it turns.',
  'home.lastnight.fix.need': 'Look after yourself first.',
  'home.lastnight.fix.rent': 'Earn. The rent does not wait.',
  'home.lastnight.fix.none': 'Nothing. Go and do it again.',
  'home.banner.line': 'Flat 3B is still standing.',
  'home.banner.sub': 'Four raccoons, one kitchen, rent on Friday.',
  'home.player.unnamed': 'New roommate',

  // Tabs
  'tab.home': 'Home',
  'tab.friends': 'Friends',
  'tab.stats': 'Stats',
  'tab.shop': 'Shop',
  'tab.inventory': 'Inventory',
  'tab.map': 'Map',
  'tab.leaderboard': 'Leaderboard',
  'tab.events': 'Events',
  'tab.more': 'More',

  // Character creation
  'create.title': 'Create your raccoon',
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
  'settings.sound.effects': 'Sound',
  'settings.sound.music': 'Music',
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
  'leaderboard.title': 'Leaderboard',
  'leaderboard.season': 'Season 1',
  'leaderboard.empty.title': 'No scores yet',
  'leaderboard.empty.line':
    'Season 1 starts when the flat opens. Rent paid, chores done and snacks stolen all count.',
  'friends.title': 'Friends',
  'friends.heading': 'Your flat',
  'friends.empty.title': 'Nobody here yet',
  'friends.empty.line':
    'Send an invite and the flat gets louder. Friends show up here with whatever they owe you.',
  'friends.empty.action': 'Invite a roommate',
  'friends.invite.toast': 'Invites open when the flat does.',
  'shop.title': 'Shop',
  'shop.heading': 'Stock',
  'shop.empty.title': 'The shelves are bare',
  'shop.empty.line':
    'Furniture, outfits and snacks arrive with Season 1. Your coins keep until then.',
  'inventory.title': 'Inventory',
  'inventory.heading': 'Carried',
  'inventory.empty.title': 'Your pockets are empty',
  'inventory.empty.line':
    'Cook, buy or borrow something and it lands here. Snacks count, even stolen ones.',
  'events.title': 'Events',
  'events.heading': 'This week',
  'events.empty.title': 'A quiet day in the flat',
  'events.empty.line':
    'Enjoy it. Rent day, power cuts and surprise visitors all land here, and the landlord keeps a calendar.',

  // Destinations
  'destinations.title': 'Destinations',
  'destinations.heading': 'Where to',
  'destinations.beyond.heading': 'Beyond the block',
  'destinations.beyond.note':
    'More places open as the flat grows. Nothing here is a promise of a date.',
  'destinations.locked.toast': 'That one opens later.',

  // Stats and profile
  'stats.title': 'Stats',
  'stats.daysSurvived': 'Days survived',
  'stats.choresDone': 'Chores done',
  'stats.rentPaid': 'Rent paid',
  'stats.snacksStolen': 'Snacks stolen',
  'stats.week.heading': 'Your week',
  'stats.week.best': 'Best day so far, out of 100:',
  'stats.note.heading': 'How this fills up',
  'stats.note.body':
    'Every day you finish in the flat, every chore you clear and every rent you cover lands here. So does every snack you take that was not yours.',
  'profile.title': 'Profile',
  'profile.achievements.heading': 'Achievements',
  'profile.achievement.won': 'Earned',
  'profile.achievement.locked': 'Locked',
  'profile.achievement.firstNight.name': 'First night',
  'profile.achievement.firstNight.how': 'Survive one full day in Flat 3B.',
  'profile.achievement.rentDay.name': 'Rent day',
  'profile.achievement.rentDay.how': 'Pay the rent before the landlord knocks.',
  'profile.achievement.cleanSweep.name': 'Clean sweep',
  'profile.achievement.cleanSweep.how': 'Finish every chore in one day.',
  'profile.achievement.snackThief.name': 'Snack thief',
  'profile.achievement.snackThief.how': 'Take ten snacks that were not yours.',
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
  'flat.help.move': 'Drag the stick, bottom left, to walk.',
  'flat.help.interact': 'Stand close to something, then tap the action button.',
  'flat.help.needs': 'Watch the three bars, top right. Empty is bad.',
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
  'welcome.hello.line': 'Four raccoons, one kitchen, rent on Friday.',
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
  'welcome.move.line': 'Drag the stick, bottom left. Walk into another room.',

  'welcome.interact.title': 'Learn to interact',
  'welcome.interact.line': 'Stand close to something, then tap the action button.',

  'welcome.needs.title': 'Watch your needs',
  'welcome.needs.line': 'Top right. Let them empty and your raccoon gives up.',

  'welcome.quest.title': 'Your first job',
  'welcome.quest.line': 'This card tracks it. Finish it before the day turns.',

  'welcome.interface.title': 'The way out',
  'welcome.interface.line': 'Pause here for settings, or to step back home.',

  'welcome.freeplay.title': 'You are on your own',
  'welcome.freeplay.line': 'Rent lands Friday. Try not to be the problem.',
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
  'settings.audio.preview': 'Test sound',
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
  'settings.haptics.label': 'Vibration',
  'settings.haptics.hint': 'A short buzz on a press, where your phone allows it.',
  'settings.about.heading': 'About',
  'settings.about.version': 'Version',
  'settings.about.build': 'Gate 1 demo',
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

  // The day recap
  'recap.title': 'Day',
  'recap.subtitle': 'How it went',
  'recap.grade': 'Grade',
  'recap.rent.heading': 'Rent fund',
  'recap.rent.of': 'of',
  'recap.rent.days': 'days to rent',
  'recap.chores.heading': 'Chores',
  'recap.chores.done': 'Done today',
  'recap.needs.heading': 'How you held up',
  'recap.money.heading': 'The jar',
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
  'shop.balance': 'Your purse',
  'shop.owned': 'Owned',
  'shop.buy': 'Buy',
  'shop.short': 'Not enough coins',
  'shop.confirm.title': 'Buy this?',
  'shop.confirm.keep': 'Not now',
  'shop.confirm.go': 'Buy it',
  'shop.bought.toast': 'Bought. It is in your inventory.',
  'shop.short.toast': 'Short on coins. Finish a chore or two.',
  'shop.filter.all': 'All',

  // Inventory
  'inventory.count': 'Items',
  'inventory.keep': 'Keep',
  'inventory.use': 'Use up',
  'inventory.used.toast': 'Used. There is less of it now.',
  'inventory.empty.action': 'Go to the shop',
  'inventory.worth': 'Worth',

  // Events and quests
  'events.week.heading': 'The week ahead',
  'events.quests.heading': 'Your jobs',
  'events.log.heading': 'What happened',
  'events.log.empty': 'Nothing yet. Play a day and it fills up.',
  'events.rent.title': 'Rent day',
  'events.rent.line': 'The landlord does not forget, and does not knock twice.',
  'events.day': 'Day',
  'events.today': 'Today',
  'events.quest.due': 'Due day',
  'events.quest.done': 'Done',
  'events.quest.missed': 'Missed',
  'events.quest.open': 'Open',
  'events.start.action': 'Into the flat',

  // Leaderboard
  'leaderboard.you.heading': 'Your standing',
  'leaderboard.you.note': 'Only your own numbers so far. Flats join the table in Season 1.',
  'leaderboard.score': 'Score',
  'leaderboard.average': 'Season average',
  'leaderboard.rank': 'Rank',
  'leaderboard.unranked': 'Unranked',
} as const;

export type CopyId = keyof typeof SHELL_COPY;

/** Look up a line by its id. The only way a screen gets player-facing text. */
export function t(id: CopyId): string {
  return SHELL_COPY[id];
}
