/**
 * Random events, written to the founder's rule: every event creates a choice,
 * a consequence and a possible reward.
 *
 * Each event is a title, a one-line setup, two or three choices, and an
 * outcome per choice. The numbers behind a choice live in `events.ts` at the
 * root of this package; only the words live here.
 */

export interface EventChoiceCopy {
  readonly key: string;
  readonly label: { readonly id: string; readonly text: string };
  readonly outcome: { readonly id: string; readonly text: string };
}

export interface EventCopy {
  readonly title: { readonly id: string; readonly text: string };
  readonly setup: { readonly id: string; readonly text: string };
  readonly choices: readonly [EventChoiceCopy, EventChoiceCopy, ...EventChoiceCopy[]];
}

export const EVENT_COPY = {
  landlordKnocks: {
    title: { id: 'event.landlord.title', text: 'The landlord knocks' },
    setup: { id: 'event.landlord.setup', text: 'A clipboard, a smile, and rent on his mind.' },
    choices: [
      {
        key: 'pay',
        label: { id: 'event.landlord.pay.label', text: 'Pay up now' },
        outcome: { id: 'event.landlord.pay.outcome', text: 'Paid. He looks almost disappointed.' },
      },
      {
        key: 'charm',
        label: { id: 'event.landlord.charm.label', text: 'Charm him' },
        outcome: {
          id: 'event.landlord.charm.outcome',
          text: 'Two more days, and a story about his cat.',
        },
      },
      {
        key: 'hide',
        label: { id: 'event.landlord.hide.label', text: 'Hide behind the sofa' },
        outcome: {
          id: 'event.landlord.hide.outcome',
          text: 'He waits. He can hear you breathing.',
        },
      },
    ],
  },
  leftoversEaten: {
    title: { id: 'event.leftovers.title', text: 'The leftovers are gone' },
    setup: { id: 'event.leftovers.setup', text: 'An empty box with your name still on it.' },
    choices: [
      {
        key: 'confront',
        label: { id: 'event.leftovers.confront.label', text: 'Confront the flat' },
        outcome: {
          id: 'event.leftovers.confront.outcome',
          text: 'Someone confesses. Someone pays you back.',
        },
      },
      {
        key: 'revenge',
        label: { id: 'event.leftovers.revenge.label', text: 'Take theirs tomorrow' },
        outcome: {
          id: 'event.leftovers.revenge.outcome',
          text: 'Justice, served cold and slightly stale.',
        },
      },
      {
        key: 'letgo',
        label: { id: 'event.leftovers.letgo.label', text: 'Let it go' },
        outcome: {
          id: 'event.leftovers.letgo.outcome',
          text: 'You rise above it. The flat notices.',
        },
      },
    ],
  },
  binsFull: {
    title: { id: 'event.bins.title', text: 'The bins have won' },
    setup: { id: 'event.bins.setup', text: 'The lid has not closed since Tuesday.' },
    choices: [
      {
        key: 'take',
        label: { id: 'event.bins.take.label', text: 'Take them out' },
        outcome: {
          id: 'event.bins.take.outcome',
          text: 'Done. The flat smells like a flat again.',
        },
      },
      {
        key: 'rota',
        label: { id: 'event.bins.rota.label', text: 'Call a flat meeting' },
        outcome: { id: 'event.bins.rota.outcome', text: 'A rota exists now. Nobody has read it.' },
      },
      {
        key: 'ignore',
        label: { id: 'event.bins.ignore.label', text: 'Walk past' },
        outcome: {
          id: 'event.bins.ignore.outcome',
          text: 'The bin grows. So does the resentment.',
        },
      },
    ],
  },
  parcelArrives: {
    title: { id: 'event.parcel.title', text: 'A parcel arrives' },
    setup: { id: 'event.parcel.setup', text: 'No name on it. Heavy. Faintly rattling.' },
    choices: [
      {
        key: 'open',
        label: { id: 'event.parcel.open.label', text: 'Open it' },
        outcome: { id: 'event.parcel.open.outcome', text: 'Snacks. Glorious, unclaimed snacks.' },
      },
      {
        key: 'ask',
        label: { id: 'event.parcel.ask.label', text: 'Ask the flat first' },
        outcome: {
          id: 'event.parcel.ask.outcome',
          text: 'It was theirs. They share, out of shock.',
        },
      },
      {
        key: 'shelf',
        label: { id: 'event.parcel.shelf.label', text: 'Leave it by the door' },
        outcome: {
          id: 'event.parcel.shelf.outcome',
          text: 'Still there two days later. Still rattling.',
        },
      },
    ],
  },
  powerCut: {
    title: { id: 'event.power.title', text: 'The lights go out' },
    setup: { id: 'event.power.setup', text: 'Dark flat, humming fridge, four nervous raccoons.' },
    choices: [
      {
        key: 'fuse',
        label: { id: 'event.power.fuse.label', text: 'Find the fuse box' },
        outcome: { id: 'event.power.fuse.outcome', text: 'One switch, and you are a hero.' },
      },
      {
        key: 'candles',
        label: { id: 'event.power.candles.label', text: 'Light the candles' },
        outcome: {
          id: 'event.power.candles.outcome',
          text: 'Cosy. Everyone talks for an hour.',
        },
      },
      {
        key: 'sleep',
        label: { id: 'event.power.sleep.label', text: 'Go to bed early' },
        outcome: {
          id: 'event.power.sleep.outcome',
          text: 'Rested, but the freezer has opinions tomorrow.',
        },
      },
    ],
  },
  waterOff: {
    title: { id: 'event.water.title', text: 'No water' },
    setup: { id: 'event.water.setup', text: 'The tap coughs twice and gives up.' },
    choices: [
      {
        key: 'report',
        label: { id: 'event.water.report.label', text: 'Report it' },
        outcome: {
          id: 'event.water.report.outcome',
          text: 'Back by evening. Someone thanks you, quietly.',
        },
      },
      {
        key: 'bottles',
        label: { id: 'event.water.bottles.label', text: 'Buy bottled water' },
        outcome: {
          id: 'event.water.bottles.outcome',
          text: 'Costly, but the kettle lives to boil again.',
        },
      },
      {
        key: 'wait',
        label: { id: 'event.water.wait.label', text: 'Wait it out' },
        outcome: {
          id: 'event.water.wait.outcome',
          text: 'It returns. Everyone is a little grimmer.',
        },
      },
    ],
  },
  applianceBroken: {
    title: { id: 'event.appliance.title', text: 'Something has broken' },
    setup: { id: 'event.appliance.setup', text: 'The machine made a noise. Then no noise at all.' },
    choices: [
      {
        key: 'fix',
        label: { id: 'event.appliance.fix.label', text: 'Try to fix it' },
        outcome: {
          id: 'event.appliance.fix.outcome',
          text: 'It works. You will not explain how.',
        },
      },
      {
        key: 'pay',
        label: { id: 'event.appliance.pay.label', text: 'Pay for a repair' },
        outcome: {
          id: 'event.appliance.pay.outcome',
          text: 'Fixed properly, and your coins are lighter.',
        },
      },
      {
        key: 'blame',
        label: { id: 'event.appliance.blame.label', text: 'Blame a flatmate' },
        outcome: {
          id: 'event.appliance.blame.outcome',
          text: 'They pay. They also remember this.',
        },
      },
    ],
  },
  unexpectedVisitor: {
    title: { id: 'event.visitor.title', text: 'Someone at the door' },
    setup: { id: 'event.visitor.setup', text: 'Nobody invited them. They brought crisps.' },
    choices: [
      {
        key: 'welcome',
        label: { id: 'event.visitor.welcome.label', text: 'Let them in' },
        outcome: {
          id: 'event.visitor.welcome.outcome',
          text: 'A good evening, and the crisps were excellent.',
        },
      },
      {
        key: 'quick',
        label: { id: 'event.visitor.quick.label', text: 'Keep it short' },
        outcome: {
          id: 'event.visitor.quick.outcome',
          text: 'Ten minutes, no mess, everyone fine.',
        },
      },
      {
        key: 'pretend',
        label: { id: 'event.visitor.pretend.label', text: 'Pretend to be out' },
        outcome: {
          id: 'event.visitor.pretend.outcome',
          text: 'They leave. You think about it all night.',
        },
      },
    ],
  },
  roommateDispute: {
    title: { id: 'event.dispute.title', text: 'An argument in the hallway' },
    setup: { id: 'event.dispute.setup', text: 'Two raccoons, one mug, strong feelings.' },
    choices: [
      {
        key: 'mediate',
        label: { id: 'event.dispute.mediate.label', text: 'Talk them down' },
        outcome: {
          id: 'event.dispute.mediate.outcome',
          text: 'Peace, and a mug returned to its owner.',
        },
      },
      {
        key: 'sides',
        label: { id: 'event.dispute.sides.label', text: 'Pick a side' },
        outcome: {
          id: 'event.dispute.sides.outcome',
          text: 'One friend gained, one grudge earned.',
        },
      },
      {
        key: 'leave',
        label: { id: 'event.dispute.leave.label', text: 'Go to your room' },
        outcome: {
          id: 'event.dispute.leave.outcome',
          text: 'It sorts itself out. Loudly, for an hour.',
        },
      },
    ],
  },
} as const satisfies Readonly<Record<string, EventCopy>>;

export type EventCopyKey = keyof typeof EVENT_COPY;
