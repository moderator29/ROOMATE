/**
 * The words on the box office: the "Tonight in Lampside" panel and the
 * night's sheet. Twelve words or fewer a line; the refusal sentences
 * themselves are the door's and the box office's (`NIGHT_LINES`).
 */

export const NIGHT_COPY = {
  'tonight.title': 'Tonight in Lampside',
  'tonight.empty': 'Nothing on tonight. The bars are still open.',
  'tonight.see': 'See the night',
  'tonight.when.tonight': 'Tonight',
  'tonight.when.tomorrow': 'Tomorrow',
  'tonight.time': '{from} to {to}',
  'tonight.door': 'Door {price}',
  'tonight.free': 'Free entry',
  'tonight.ticket': 'Ticket {price}',
  'tonight.soldOut': 'Sold out',
  'tonight.held': 'Ticket held',
  'tonight.left': '{count} left',
  'sheet.act.tonight': 'On tonight',
  'sheet.act.tomorrow': 'On tomorrow night',
  'sheet.entry': 'Getting in',
  'sheet.dress.any': 'Come as you are.',
  'sheet.dress.no-sleepwear': 'No sleepwear. Bare paws are fine.',
  'sheet.dress.smart': 'Smart only: a jacket, a shirt, something sharp.',
  'sheet.group': 'Groups of up to {count}.',
  'sheet.hours': 'Open {from} to {to}. Last entry {last}.',
  'sheet.hoursNoLast': 'Open {from} to {to}.',
  'sheet.busy': 'About {percent} full right now.',
  'sheet.menu': 'At the bar',
  'sheet.buy': 'Get ticket',
  'sheet.waiting': 'Asking the box office',
  'sheet.bought': 'Ticket bought. Paid {paid}, {left} left.',
  'sheet.short': 'You are {short} short.',
  'sheet.payAtDoor': 'No ticket needed. Pay at the door.',
  'sheet.holding': 'Your ticket is in your Papers.',
  'papers.title': 'Tickets',
  'papers.none': 'No tickets yet. Tonight is on the Events page.',
  'papers.when': '{day}, {time}',
  'papers.paid': 'Paid {paid}',
  'papers.upcoming': 'Coming up',
  'papers.on': 'On now',
  'papers.gone': 'Been and gone',
  'door.queue': '{count} in the queue · about {minutes} min',
  'door.noQueue': 'No queue. Straight to the door.',
  'door.full': 'Full. One out, one in.',
  'door.join': 'Join the queue',
  'door.inQueue': 'You are in the queue.',
  'door.stepUp': 'Step up to the door',
  'door.host': 'The door host',
  'door.paid': 'Paid {paid} at the door.',
  'door.free': 'No charge tonight.',
  'door.back': 'Change and come back',
  'door.short': 'You are {short} short.',
  'bar.title': 'At the bar',
  'bar.order': 'Order',
  'bar.inHand': '{name} in hand. {left} left.',
} as const;

export type NightCopyId = keyof typeof NIGHT_COPY;

export function nightCopy(
  id: NightCopyId,
  vars?: Readonly<Record<string, string | number>>,
): string {
  const line: string = NIGHT_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
