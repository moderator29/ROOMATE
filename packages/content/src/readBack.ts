/**
 * What there is to read, once he has read it.
 *
 * Looking at the post or the pinboard took five minutes and told him
 * nothing, and was offered again at once. Now the thing says what it says,
 * and has nothing new for a while after.
 */

export const READ_BACK: Readonly<Partial<Record<string, readonly string[]>>> = {
  'check-post': [
    'A bill. A bill. A flyer for bills.',
    'For the last tenant. He owes money too.',
    'We have won a prize. It costs forty.',
    '"To the raccoon who keeps ringing." No name.',
    'The Landlord sent a card. It is an invoice.',
  ],
  'pinboard-read': [
    '"Whose turn is it?" Four answers. All different.',
    '"I know who had my yoghurt." It is underlined.',
    'The bins rota. Somebody drew a moustache on it.',
    '"House meeting, eight sharp." It is from last month.',
    '"Lost: one sock. Reward: the other sock."',
  ],
};

/** Sim minutes before the same thing has anything new to say. */
export const READ_AGAIN_MINUTES = 360;
