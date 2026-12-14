/**
 * Every line the Tailway shows: boards, machines, gates, announcements.
 *
 * Twelve words or fewer on a line, no currency symbol, no emoji, and never a
 * joke about a fare amount: the amount is always plain. Amounts arrive
 * already formatted. `{name}` and friends are filled in by the screen.
 */

export const RAIL_COPY = {
  // The board
  'board.status.onTime': 'On time',
  'board.status.boarding': 'Boarding',
  'board.status.departed': 'Departed',
  'board.status.last': 'Last train',
  'board.status.lastBus': 'Last bus',
  'board.status.lastBoat': 'Last boat',
  'board.platform': 'Platform {platform}',
  'board.bay': 'Bay {platform}',
  'board.berth': 'Berth {platform}',
  'board.callingAt': 'Calling at {stops}',
  'board.inMinutes': '{minutes} min',
  'board.due': 'Due',
  'board.none': 'No more departures tonight.',
  'board.resumes': '{line} resumes at {clock}.',
  'board.joke': 'Copper Line: on time. We were surprised too.',

  // The machine and the office window
  'machine.idle': 'Touch the screen. It is clean. Probably.',
  'machine.choose': 'Where are you going?',
  'machine.header': 'Tickets',
  'machine.price': '{fare} coins',
  'machine.capReached': 'Day cap reached. This one is free.',
  'machine.buy': 'Buy',
  'machine.printing': 'Printing your ticket.',
  'machine.done': 'Ticket in Papers. Valid until {clock}.',
  'office.first': 'First class. The seat is wider. So is the bill.',

  // Refusals, as sentences
  'refuse.short': 'Not enough coins in the jar.',
  'refuse.sameStop': 'You are already here.',
  'refuse.noRoute': 'Nothing runs between these two today.',
  'refuse.listed': 'That station is not open yet.',
  'refuse.firstNotSold': 'First class is sold on the Express only.',

  // The gates
  'gate.open': 'Through you go.',
  'gate.wrongStation': 'This ticket is for {stop}. You are, sadly, here.',
  'gate.expired': 'This ticket ran out at {clock}.',
  'gate.notYet': 'This ticket starts at {clock}.',

  // On board and on the platform
  'announce.next': 'Next stop: {stop}.',
  'announce.arriving': '{stop}. Doors open on this side.',
  'announce.terminus': '{stop}. This train ends here.',
  'announce.airport': 'Airport Terminal. This train ends here. Departures upstairs.',
  'announce.gap': 'Please mind the gap. It has been minding you.',
  'announce.doors': 'Doors closing. Stand clear, please.',
  'bus.nightLine': 'N to Larkhill. Shoes optional. Dignity also.',
  'ferry.coastLine': 'The Saltmere Ferry. Lifejackets under the seats. Snacks above them.',
} as const;

export type RailCopyKey = keyof typeof RAIL_COPY;
