/**
 * The same moment, a different room (`docs/design/COMEDY.md` §3.3).
 *
 * Each personality meets each moment its own way, picked from who is really
 * in the room, so four flatmates and a passer-by make a different scene each
 * time without anybody writing people times bits. The founder's own table is
 * the spine: when food is stolen the Boss Lady calls a meeting, the Freeloader
 * denies it mouth full, the Gym Bro demands protein, the Influencer films it,
 * and the sensible one locks the fridge.
 *
 * `self` is the one reacting; `culprit` is whoever the bit cast as culprit.
 * Every line is twelve words or fewer, with no figure, no placeholder and no
 * currency mark: `comedy.test.ts` checks.
 */

import type { CharacterId } from '../characters.js';
import { does, look, mark, place, say, shout, at, withPrev, face, leave } from './beats.js';
import type { ReactionDef, ReactionTable } from './types.js';

const r = (...beats: ReactionDef['beats']): ReactionDef => ({ beats });

const BOSS_LADY: ReactionTable = {
  'food-stolen': {
    base: {
      beats: [
        does('self', 'blow-whistle'),
        shout('self', 'Emergency house meeting. Living room. Now.'),
        withPrev(mark('self', 'exclaim')),
      ],
      ripple: { scar: 'rota-on-wall', bonds: [{ who: 'self', toward: 'culprit', trust: -6 }] },
    },
    byChoice: {
      'own-it': r(does('self', 'clipboard'), say('self', 'Honesty. Noted. Still on the rota.')),
      amends: {
        beats: [say('self', 'Breakfast is not a bribe. Pass the toast.')],
        ripple: { bonds: [{ who: 'self', toward: 'culprit', warmth: 5 }] },
      },
    },
  },
  mess: {
    base: {
      beats: [
        does('self', 'clipboard'),
        say('self', 'One stain. One. Meeting at six.'),
        withPrev(mark('self', 'stress')),
      ],
      ripple: { scar: 'rota-on-wall' },
    },
  },
  noise: {
    base: r(does('self', 'tap-foot'), say('self', 'Quiet hours. I wrote them. On the wall.')),
  },
  caught: {
    base: r(does('self', 'cross-arms'), say('self', 'I run this flat. I saw everything.')),
  },
  lie: {
    base: {
      beats: [face('self', 'cross'), say('self', 'Excuse me. I can see the evidence.')],
      ripple: { bonds: [{ who: 'self', toward: 'culprit', trust: -8 }] },
    },
  },
  argument: {
    base: r(
      does('self', 'blow-whistle'),
      shout('self', 'Excuse me. Who appointed you?'),
      withPrev(look('self', 'culprit')),
    ),
  },
  occupation: {
    base: r(does('self', 'tap-foot'), say('self', 'There is a timetable. You are not on it.')),
  },
  mystery: {
    base: r(does('self', 'clipboard'), say('self', 'Nobody leaves until this is solved.')),
  },
  meeting: {
    base: r(does('self', 'clipboard'), say('self', 'Item one. Respect. Item two. Also respect.')),
  },
  gossip: {
    base: r(mark('self', 'exclaim'), say('self', 'I did not hear this. Tell me everything.')),
  },
  bill: {
    base: r(does('self', 'cross-arms'), say('self', 'Whoever ordered it pays. I am watching.')),
  },
};

const BOSS: ReactionTable = {
  'food-stolen': {
    base: r(
      does('self', 'point', 'culprit'),
      say('self', 'I saw this coming. I am the judge now.'),
    ),
    byChoice: {
      blame: r(say('self', 'Interesting. Very interesting. Guilty, both of you.')),
    },
  },
  mess: { base: r(does('self', 'shrug'), say('self', 'Not my mess. I am management.')) },
  noise: { base: r(mark('self', 'anger'), shout('self', 'Some of us have business tomorrow.')) },
  caught: { base: r(does('self', 'slow-clap'), say('self', 'Amateur. I would never get caught.')) },
  lie: { base: r(look('self', 'culprit'), say('self', 'Nice try. I invented that excuse.')) },
  argument: {
    base: r(
      does('self', 'argue', 'culprit'),
      say('self', 'You appointed yourself!'),
      withPrev(mark('self', 'anger')),
    ),
  },
  occupation: {
    base: r(does('self', 'tap-foot'), say('self', 'The boss does not queue. Open up.')),
  },
  mystery: { base: r(does('self', 'point', 'culprit'), say('self', 'It was him. Case closed.')) },
  meeting: { base: r(does('self', 'cross-arms'), say('self', 'This meeting is not official.')) },
  gossip: { base: r(face('self', 'smug'), say('self', 'I knew first. I always know first.')) },
  bill: { base: r(does('self', 'shrug'), say('self', 'I approve the order. I do not pay.')) },
};

const BILL_PAYER: ReactionTable = {
  'food-stolen': {
    base: {
      beats: [
        does('self', 'facepalm'),
        say('self', 'Right. I am buying a lock.', 'whisper'),
        place('fridge-lock', at.object('fridge')),
      ],
      ripple: { buy: { who: 'self', buyableId: 'fridge-lock' }, scar: 'fridge-lock' },
    },
    byChoice: {
      'own-it': {
        beats: [say('self', 'Thank you for saying so. Replace it.')],
        ripple: { bonds: [{ who: 'self', toward: 'culprit', trust: 4 }] },
      },
    },
  },
  mess: { base: r(does('self', 'sniff'), say('self', 'I will do it. Again. Quietly.')) },
  noise: { base: r(mark('self', 'zzz'), say('self', 'Some of us work at seven.')) },
  caught: { base: r(face('self', 'wide'), say('self', 'I have the receipts for that.')) },
  lie: {
    base: {
      beats: [does('self', 'cross-arms'), say('self', 'That is not what the receipt says.')],
      ripple: { bonds: [{ who: 'self', toward: 'culprit', trust: -6 }] },
    },
  },
  argument: { base: r(does('self', 'shrug'), say('self', 'I will just do it myself.')) },
  occupation: { base: r(does('self', 'tap-foot'), say('self', 'I have a train to catch.')) },
  mystery: { base: r(does('self', 'sniff'), say('self', 'I checked my room. Twice.')) },
  meeting: { base: r(does('self', 'clipboard'), say('self', 'Can I propose a budget item?')) },
  gossip: { base: r(face('self', 'shock'), say('self', 'I told one person. One.')) },
  bill: { base: r(does('self', 'facepalm'), say('self', 'It is always me, is it not.')) },
};

const FREELOADER: ReactionTable = {
  'food-stolen': {
    base: r(
      face('self', 'chewing'),
      say('self', 'Mmf. Was not me. Mmf.'),
      withPrev(mark('self', 'sweat')),
    ),
  },
  mess: { base: r(does('self', 'shrug'), say('self', 'Looks lived in. Cosy, even.')) },
  noise: { base: r(mark('self', 'zzz'), say('self', 'Five more minutes. Or hours.')) },
  caught: { base: r(does('self', 'slow-clap'), say('self', 'Rookie. Always check the hallway.')) },
  lie: { base: r(face('self', 'smug'), say('self', 'I would have believed you, honestly.')) },
  argument: { base: r(eatSnack(), say('self', 'Keep going. This is good television.')) },
  occupation: {
    base: r(does('self', 'shrug'), say('self', 'I have been in there longer.')),
  },
  mystery: { base: r(mark('self', 'sweat'), say('self', 'Why is everyone looking at me?')) },
  meeting: { base: r(mark('self', 'zzz'), say('self', 'Is there food at this meeting?')) },
  gossip: { base: r(face('self', 'wide'), say('self', 'I only told the group chat.')) },
  bill: {
    base: r(
      leave('self', at.room('bedroom-b'), true),
      say('self', 'My wallet is in my other trousers.'),
    ),
  },
};

/** The Freeloader always has something in his paw. */
function eatSnack(): ReactionDef['beats'][number] {
  return { beat: 'eat', who: 'self', item: 'last-slice' };
}

const GYM_BRO: ReactionTable = {
  'food-stolen': {
    base: {
      beats: [does('self', 'cross-arms'), say('self', 'Compensation. In protein. Today.')],
      ripple: { bonds: [{ who: 'self', toward: 'culprit', warmth: -5 }] },
    },
  },
  mess: { base: r(does('self', 'stretch'), say('self', 'Cleaning is cardio. Who is in?')) },
  noise: { base: r(does('self', 'stretch'), say('self', 'Perfect. I was up for leg day.')) },
  caught: { base: r(does('self', 'point', 'culprit'), say('self', 'Bro. How much do you bench?')) },
  lie: { base: r(face('self', 'shock'), say('self', 'Wait, that is not true?')) },
  argument: { base: r(does('self', 'stretch'), say('self', 'Settle it with push-ups.')) },
  occupation: { base: r(does('self', 'tap-foot'), say('self', 'My pre-workout is wearing off.')) },
  mystery: { base: r(does('self', 'sniff'), say('self', 'That is not my gym bag. Probably.')) },
  meeting: { base: r(does('self', 'stretch'), say('self', 'Can we do this standing? Calves.')) },
  gossip: { base: r(mark('self', 'exclaim'), say('self', 'No way. Tell me in the gym.')) },
  bill: { base: r(does('self', 'shrug'), say('self', 'I only eat chicken. Not my order.')) },
};

const INFLUENCER: ReactionTable = {
  'food-stolen': { base: r(does('self', 'film'), say('self', 'Hold that face. This is content.')) },
  mess: { base: r(does('self', 'film'), say('self', 'Day in my life. The real one.')) },
  noise: { base: r(does('self', 'film'), say('self', 'Going live. Say hello, everyone.')) },
  caught: { base: r(does('self', 'film'), say('self', 'Can you do that again, but slower?')) },
  lie: { base: r(does('self', 'film'), say('self', 'The comments are going to love this.')) },
  argument: { base: r(does('self', 'film'), say('self', 'Louder. The mic is over here.')) },
  occupation: { base: r(does('self', 'film'), say('self', 'The queue is part of the vlog.')) },
  mystery: { base: r(does('self', 'film'), say('self', 'Part one. The mystery begins.')) },
  meeting: { base: r(does('self', 'film'), say('self', 'Like and follow for the verdict.')) },
  gossip: { base: r(does('self', 'film'), say('self', 'Posting it. Kidding. Mostly.')) },
  bill: { base: r(does('self', 'film'), say('self', 'This unboxing is sponsored by nobody.')) },
};

const CRYPTO_DEGEN: ReactionTable = {
  'food-stolen': {
    base: r(
      does('self', 'phone-call'),
      say('self', 'Bullish on the fridge. Early investors only.'),
    ),
  },
  mess: { base: r(does('self', 'shrug'), say('self', 'Mess is just volatility. Hold.')) },
  noise: { base: r(does('self', 'phone-call'), say('self', 'Shh. The market is talking.')) },
  caught: { base: r(face('self', 'smug'), say('self', 'Should have hedged. Classic mistake.')) },
  lie: { base: r(does('self', 'shrug'), say('self', 'Narratives move markets. Respect.')) },
  argument: { base: r(does('self', 'phone-call'), say('self', 'Can we tokenise this argument?')) },
  occupation: {
    base: r(does('self', 'phone-call'), say('self', 'I will trade you for the slot.')),
  },
  mystery: { base: r(mark('self', 'question'), say('self', 'Follow the money. Or the smell.')) },
  meeting: { base: r(does('self', 'phone-call'), say('self', 'Motion to put the rota on chain.')) },
  gossip: { base: r(face('self', 'wide'), say('self', 'Insider information. Love it.')) },
  bill: { base: r(does('self', 'shrug'), say('self', 'Pay with vibes? No? Fair.')) },
};

const NIGHT_OWL: ReactionTable = {
  'food-stolen': {
    base: r(mark('self', 'question'), say('self', 'I was up anyway. Saw nothing.')),
  },
  mess: { base: r(does('self', 'yawn'), say('self', 'I will clean it at four.')) },
  noise: { base: r(face('self', 'smug'), say('self', 'Finally. Someone else is awake.')) },
  caught: { base: r(does('self', 'shrug'), say('self', 'Happens every night. You just sleep.')) },
  lie: { base: r(does('self', 'yawn'), say('self', 'Too tired to argue. Sure.')) },
  argument: { base: r(does('self', 'yawn'), say('self', 'Can you argue quieter? I am thinking.')) },
  occupation: { base: r(does('self', 'shrug'), say('self', 'I will use it at three.')) },
  mystery: { base: r(mark('self', 'idea'), say('self', 'I moved the sofa. Is that related?')) },
  meeting: { base: r(mark('self', 'zzz'), say('self', 'Wake me for the vote.')) },
  gossip: { base: r(face('self', 'smug'), say('self', 'I heard it at three. Old news.')) },
  bill: {
    base: r(does('self', 'yawn'), say('self', 'I ordered nothing. I was asleep. Allegedly.')),
  },
};

/** Anybody without a table of their own: a look and a sound, never a line. */
export const DEFAULT_REACTION: ReactionDef = {
  beats: [look('self', 'culprit'), mark('self', 'question')],
};

export const REACTIONS: Readonly<Partial<Record<CharacterId, ReactionTable>>> = {
  bosslady: BOSS_LADY,
  boss: BOSS,
  billpayer: BILL_PAYER,
  freeloader: FREELOADER,
  gymbro: GYM_BRO,
  influencer: INFLUENCER,
  cryptodegen: CRYPTO_DEGEN,
  nightowl: NIGHT_OWL,
};
