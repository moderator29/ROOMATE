/**
 * Every title, subtitle, helper line and button label in the shell.
 *
 * Screen titles are display caps in the interface, so they are written here in
 * sentence case with no shouting: the type does the shouting. The Home menu
 * subtitles are the founder's, read off the app board, and are locked.
 */

import { type ScreenCopy } from './types.js';

export const SCREEN_COPY = {
  boot: {
    title: { id: 'screen.boot.title', text: 'ROOMATE' },
    subtitle: { id: 'screen.boot.subtitle', text: 'Life in the Trenches' },
    helper: { id: 'screen.boot.helper', text: 'Unlocking the front door' },
  },
  title: {
    title: { id: 'screen.title.title', text: 'ROOMATE' },
    subtitle: { id: 'screen.title.subtitle', text: 'SURVIVE. DECIDE. REPEAT.' },
    helper: { id: 'screen.title.helper', text: 'Tap play to take the spare room.' },
    actions: {
      play: { id: 'screen.title.action.play', text: 'Play' },
      createCharacter: { id: 'screen.title.action.create', text: 'Create character' },
      settings: { id: 'screen.title.action.settings', text: 'Settings' },
      leaderboard: { id: 'screen.title.action.leaderboard', text: 'Leaderboard' },
    },
  },
  home: {
    title: { id: 'screen.home.title', text: 'Home' },
    subtitle: { id: 'screen.home.subtitle', text: 'Flat 3B is waiting.' },
    actions: {
      play: { id: 'screen.home.action.play', text: 'Play' },
      playSubtitle: { id: 'screen.home.action.play.sub', text: 'Jump into the chaos!' },
      create: { id: 'screen.home.action.create', text: 'Create character' },
      createSubtitle: { id: 'screen.home.action.create.sub', text: 'Be who you want!' },
      settings: { id: 'screen.home.action.settings', text: 'Settings' },
      settingsSubtitle: { id: 'screen.home.action.settings.sub', text: 'Adjust your game' },
      leaderboard: { id: 'screen.home.action.leaderboard', text: 'Leaderboard' },
      leaderboardSubtitle: {
        id: 'screen.home.action.leaderboard.sub',
        text: "See who's the best!",
      },
      addCoins: { id: 'screen.home.action.coins', text: 'Add coins' },
    },
  },
  createCharacter: {
    title: { id: 'screen.create.title', text: 'Create character' },
    subtitle: { id: 'screen.create.subtitle', text: 'Pick a raccoon. Pick a problem.' },
    helper: { id: 'screen.create.helper', text: 'Swipe to turn. Tap to choose.' },
    actions: {
      nameLabel: { id: 'screen.create.name.label', text: 'Name' },
      namePlaceholder: { id: 'screen.create.name.placeholder', text: 'Three letters or more' },
      personalityLabel: { id: 'screen.create.personality.label', text: 'Personality' },
      personalityHelper: {
        id: 'screen.create.personality.helper',
        text: 'This decides how badly you behave.',
      },
      randomise: { id: 'screen.create.action.random', text: 'Surprise me' },
      confirm: { id: 'screen.create.action.confirm', text: 'Move in' },
      back: { id: 'screen.create.action.back', text: 'Back' },
    },
  },
  settings: {
    title: { id: 'screen.settings.title', text: 'Settings' },
    subtitle: { id: 'screen.settings.subtitle', text: 'Adjust your game' },
    actions: {
      sound: { id: 'screen.settings.sound', text: 'Sound effects' },
      music: { id: 'screen.settings.music', text: 'Music' },
      haptics: { id: 'screen.settings.haptics', text: 'Vibration' },
      quality: { id: 'screen.settings.quality', text: 'Graphics quality' },
      qualityHelper: {
        id: 'screen.settings.quality.helper',
        text: 'Lower this if the flat runs slowly.',
      },
      reducedMotion: { id: 'screen.settings.motion', text: 'Reduced motion' },
      language: { id: 'screen.settings.language', text: 'Language' },
      credits: { id: 'screen.settings.credits', text: 'Credits' },
      privacy: { id: 'screen.settings.privacy', text: 'Privacy' },
      resetProgress: { id: 'screen.settings.reset', text: 'Reset progress' },
      resetConfirm: {
        id: 'screen.settings.reset.confirm',
        text: 'This clears your raccoon and your coins. Sure?',
      },
      saved: { id: 'screen.settings.saved', text: 'Saved' },
      done: { id: 'screen.settings.done', text: 'Done' },
    },
  },
  leaderboard: {
    title: { id: 'screen.leaderboard.title', text: 'Leaderboard' },
    subtitle: { id: 'screen.leaderboard.subtitle', text: "See who's the best!" },
    actions: {
      tabGlobal: { id: 'screen.leaderboard.tab.global', text: 'Everyone' },
      tabFriends: { id: 'screen.leaderboard.tab.friends', text: 'Friends' },
      tabFlat: { id: 'screen.leaderboard.tab.flat', text: 'This flat' },
      rank: { id: 'screen.leaderboard.col.rank', text: 'Rank' },
      player: { id: 'screen.leaderboard.col.player', text: 'Player' },
      score: { id: 'screen.leaderboard.col.score', text: 'Score' },
      yourRank: { id: 'screen.leaderboard.you', text: 'You' },
    },
  },
  friends: {
    title: { id: 'screen.friends.title', text: 'Friends' },
    subtitle: { id: 'screen.friends.subtitle', text: 'The ones who answer the door.' },
    actions: {
      invite: { id: 'screen.friends.action.invite', text: 'Invite' },
      add: { id: 'screen.friends.action.add', text: 'Add friend' },
      online: { id: 'screen.friends.status.online', text: 'In the flat' },
      offline: { id: 'screen.friends.status.offline', text: 'Out' },
      joinFlat: { id: 'screen.friends.action.join', text: 'Join their flat' },
      copyLink: { id: 'screen.friends.action.copy', text: 'Copy invite link' },
    },
  },
  shop: {
    title: { id: 'screen.shop.title', text: 'Shop' },
    subtitle: { id: 'screen.shop.subtitle', text: 'Spend it before someone borrows it.' },
    actions: {
      tabOutfits: { id: 'screen.shop.tab.outfits', text: 'Outfits' },
      tabFurniture: { id: 'screen.shop.tab.furniture', text: 'Furniture' },
      tabFood: { id: 'screen.shop.tab.food', text: 'Food' },
      buy: { id: 'screen.shop.action.buy', text: 'Buy' },
      owned: { id: 'screen.shop.state.owned', text: 'Owned' },
      equip: { id: 'screen.shop.action.equip', text: 'Wear' },
      cannotAfford: { id: 'screen.shop.state.poor', text: 'Not enough coins yet.' },
      purchased: { id: 'screen.shop.state.bought', text: 'Bought. It is in your inventory.' },
    },
  },
  stats: {
    title: { id: 'screen.stats.title', text: 'Stats' },
    subtitle: { id: 'screen.stats.subtitle', text: 'The receipts on your flat life.' },
    actions: {
      daysSurvived: { id: 'screen.stats.days', text: 'Days survived' },
      rentPaid: { id: 'screen.stats.rent', text: 'Rent paid' },
      mealsCooked: { id: 'screen.stats.meals', text: 'Meals cooked' },
      choresDone: { id: 'screen.stats.chores', text: 'Chores done' },
      snacksStolen: { id: 'screen.stats.snacks', text: 'Snacks taken' },
      hoursSlept: { id: 'screen.stats.sleep', text: 'Hours slept' },
      roommatesMet: { id: 'screen.stats.roommates', text: 'Roomates met' },
    },
  },
  inventory: {
    title: { id: 'screen.inventory.title', text: 'Inventory' },
    subtitle: { id: 'screen.inventory.subtitle', text: 'Everything you own, and some you do not.' },
    actions: {
      use: { id: 'screen.inventory.action.use', text: 'Use' },
      wear: { id: 'screen.inventory.action.wear', text: 'Wear' },
      drop: { id: 'screen.inventory.action.drop', text: 'Drop' },
      capacity: { id: 'screen.inventory.capacity', text: 'Pockets {used} of {total}' },
    },
  },
  map: {
    title: { id: 'screen.map.title', text: 'Map' },
    subtitle: { id: 'screen.map.subtitle', text: 'The flat today. The city later.' },
    actions: {
      go: { id: 'screen.map.action.go', text: 'Go' },
      here: { id: 'screen.map.state.here', text: 'You are here' },
      locked: { id: 'screen.map.state.locked', text: 'Opens in Season 1' },
    },
  },
  events: {
    title: { id: 'screen.events.title', text: 'Events' },
    subtitle: { id: 'screen.events.subtitle', text: 'What the flat threw at you today.' },
    actions: {
      view: { id: 'screen.events.action.view', text: 'View' },
      dismiss: { id: 'screen.events.action.dismiss', text: 'Later' },
      history: { id: 'screen.events.action.history', text: 'Past events' },
    },
  },
  profile: {
    title: { id: 'screen.profile.title', text: 'Profile' },
    subtitle: { id: 'screen.profile.subtitle', text: 'Who the flat thinks you are.' },
    actions: {
      level: { id: 'screen.profile.level', text: 'Lv. {level}' },
      xp: { id: 'screen.profile.xp', text: '{current} of {next} XP' },
      editName: { id: 'screen.profile.action.rename', text: 'Change name' },
      editLook: { id: 'screen.profile.action.look', text: 'Change look' },
      joined: { id: 'screen.profile.joined', text: 'Moved in on day {day}' },
    },
  },
  hud: {
    title: { id: 'screen.hud.title', text: 'Flat 3B' },
    actions: {
      roommates: { id: 'screen.hud.roommates', text: 'Roomates ({count}/{max})' },
      day: { id: 'screen.hud.day', text: 'Day {day}' },
      currentQuest: { id: 'screen.hud.quest', text: 'Current quest' },
      wheelHome: { id: 'screen.hud.wheel.home', text: 'Actions' },
      wheelCook: { id: 'screen.hud.wheel.cook', text: 'Cook' },
      wheelChores: { id: 'screen.hud.wheel.chores', text: 'Chores' },
      wheelPrank: { id: 'screen.hud.wheel.prank', text: 'Prank' },
      wheelChat: { id: 'screen.hud.wheel.chat', text: 'Chat' },
      wheelInvite: { id: 'screen.hud.wheel.invite', text: 'Invite' },
      leave: { id: 'screen.hud.action.leave', text: 'Leave the flat' },
      leaveConfirm: { id: 'screen.hud.action.leave.confirm', text: 'Head out and end the day?' },
    },
  },
} as const satisfies Readonly<Record<string, ScreenCopy>>;

export type ScreenKey = keyof typeof SCREEN_COPY;
