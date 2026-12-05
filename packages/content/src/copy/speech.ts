/**
 * What the raccoons say out loud, keyed by what set them off.
 *
 * This is the system that makes the flat feel lived in, so these are written
 * one at a time and never generated. Twelve words or fewer, always, because
 * they sit in a bubble over a head on a 390 px screen. No emoji, no slang
 * tied to one country, nothing cruel and nothing about anyone's body.
 *
 * Keep at least three per trigger so nobody hears a repeat in a row.
 */

import { type CopyList } from './types.js';

export type SpeechCopyTrigger =
  | 'hungry'
  | 'tired'
  | 'filthy'
  | 'lonely'
  | 'happy'
  | 'foodStolen'
  | 'messMade'
  | 'choreDone'
  | 'rentNear'
  | 'rentPaid'
  | 'someoneJoined'
  | 'someoneLeft'
  | 'strangerInFlat';

export const SPEECH_COPY = {
  hungry: [
    { id: 'speech.hungry.1', text: 'I would eat the label off a tin.' },
    { id: 'speech.hungry.2', text: 'Is anyone cooking, or is it every raccoon for themselves?' },
    { id: 'speech.hungry.3', text: 'My stomach has started making threats.' },
    { id: 'speech.hungry.4', text: 'Name one thing better than food. You cannot.' },
  ],
  tired: [
    { id: 'speech.tired.1', text: 'I could sleep standing up. I may already be.' },
    { id: 'speech.tired.2', text: 'My legs have clocked off without me.' },
    { id: 'speech.tired.3', text: 'Wake me when the rent is somebody else’s problem.' },
    { id: 'speech.tired.4', text: 'One more yawn and I am going down.' },
  ],
  filthy: [
    { id: 'speech.filthy.1', text: 'I can smell myself. That is never good.' },
    { id: 'speech.filthy.2', text: 'The plant leaned away from me. Fair enough.' },
    { id: 'speech.filthy.3', text: 'Is the shower free, or is this my personality now?' },
    { id: 'speech.filthy.4', text: 'I have been outside a bin. Twice.' },
  ],
  lonely: [
    { id: 'speech.lonely.1', text: 'I have started explaining my day to the fridge.' },
    { id: 'speech.lonely.2', text: 'Anyone about? Anyone? The kettle does not count.' },
    { id: 'speech.lonely.3', text: 'I named the houseplant. We are close now.' },
    { id: 'speech.lonely.4', text: 'Talk to me about anything. I mean anything.' },
  ],
  happy: [
    { id: 'speech.happy.1', text: 'Fed, clean and nobody shouting. A perfect day.' },
    { id: 'speech.happy.2', text: 'This flat is almost functional. Do not jinx it.' },
    { id: 'speech.happy.3', text: 'Good vibes only. Until the bins need doing.' },
    { id: 'speech.happy.4', text: 'I love this stupid flat.' },
  ],
  foodStolen: [
    { id: 'speech.foodstolen.1', text: 'Hey! That was my food.' },
    { id: 'speech.foodstolen.2', text: 'It had my name on it. In pen.' },
    { id: 'speech.foodstolen.3', text: 'I will remember this on rent day.' },
    { id: 'speech.foodstolen.4', text: 'Chewing loudly does not make it yours.' },
    { id: 'speech.foodstolen.5', text: 'Right. Nothing in this fridge is safe.' },
  ],
  messMade: [
    { id: 'speech.mess.1', text: 'Who did this, and why are they smiling?' },
    { id: 'speech.mess.2', text: 'That is not a sink. That is a project.' },
    { id: 'speech.mess.3', text: 'We live here. Allegedly.' },
    { id: 'speech.mess.4', text: 'I am not cleaning that. I say, cleaning it.' },
  ],
  choreDone: [
    { id: 'speech.chore.1', text: 'Done. Someone write it down.' },
    { id: 'speech.chore.2', text: 'I cleaned. Expect me to mention it all week.' },
    { id: 'speech.chore.3', text: 'The flat is tidy. Briefly. Enjoy it.' },
    { id: 'speech.chore.4', text: 'Chore done, dignity intact.' },
  ],
  rentNear: [
    { id: 'speech.rentnear.1', text: 'Rent is coming. It always is.' },
    { id: 'speech.rentnear.2', text: 'Check your coins. Then check them again.' },
    { id: 'speech.rentnear.3', text: 'Two days. Nobody panic. Everybody panic.' },
    { id: 'speech.rentnear.4', text: 'The landlord has been sharpening a clipboard.' },
  ],
  rentPaid: [
    { id: 'speech.rentpaid.1', text: 'Rent paid. We are legends.' },
    { id: 'speech.rentpaid.2', text: 'Another month in the trenches. Survived.' },
    { id: 'speech.rentpaid.3', text: 'Nobody is being evicted today. Small wins.' },
    { id: 'speech.rentpaid.4', text: 'Paid, and I am never letting you forget it.' },
  ],
  someoneJoined: [
    { id: 'speech.joined.1', text: 'New flatmate. Hide the good snacks.' },
    { id: 'speech.joined.2', text: 'Welcome in. Your mug is the chipped one.' },
    { id: 'speech.joined.3', text: 'Someone else to blame. Excellent.' },
    { id: 'speech.joined.4', text: 'Make yourself at home. Not that at home.' },
  ],
  someoneLeft: [
    { id: 'speech.left.1', text: 'They have gone. Their washing has not.' },
    { id: 'speech.left.2', text: 'One fewer raccoon, one more slice of pizza.' },
    { id: 'speech.left.3', text: 'Bye. Your turn on the bins stands.' },
    { id: 'speech.left.4', text: 'Quiet now. Almost too quiet.' },
  ],
  strangerInFlat: [
    { id: 'speech.stranger.1', text: 'Who is that, and why are they comfortable?' },
    { id: 'speech.stranger.2', text: 'Did anyone actually invite this one?' },
    { id: 'speech.stranger.3', text: 'They know where the mugs are. That is worrying.' },
    { id: 'speech.stranger.4', text: 'Be nice. They might be paying rent.' },
  ],
} as const satisfies Readonly<Record<SpeechCopyTrigger, CopyList>>;
