/**
 * Every word the work screens say.
 *
 * It is its own table rather than more lines in `copy.ts` for one reason:
 * work is a whole system arriving at once, and a screen's words belong beside
 * the data they describe, so a tuning change and the sentence that explains
 * it move together. The mechanism is the same as the shell's — an id, a line,
 * and `{placeholders}` filled from values — so the two tables can be merged
 * into one translation file the day the game is translated, with no screen
 * changing.
 *
 * Rules the lines keep: twelve words or fewer, no currency symbol, no emoji,
 * no country, nothing that reads as a real employer, and never a sentence
 * assembled in a screen out of two ids and a number.
 */

export const WORK_COPY = {
  /* -------------------------------------------------------------- the board */
  'work.title': 'Work',
  'work.sub': 'What pays this week',
  'work.open': 'Taking people on',
  'work.door': 'Work',
  'work.summary.now': 'The time',
  'work.summary.open': '{count} taking people on now',
  'work.summary.none': 'Nothing open this minute',

  'work.shifts.heading': 'Shifts',
  'work.odd.heading': 'Odd jobs',
  'work.roster.heading': 'The Roster',

  'work.hours': 'Opens {from}, last start {to}',
  'work.takes': 'Takes {minutes} minutes',
  'work.pays': 'Pays',
  'work.at': 'At {place}',

  'work.status.open': 'Open now',
  'work.status.opens': 'Opens {time}',
  'work.start.there': 'Start it there',
  'work.summary.there': 'A shift starts where it happens. Walk there, then start.',
  'work.summary.next': 'Next to open: {name} at {time}',
  'work.summary.done': 'Jobs done today',
  'work.status.soon': 'Opens later today',
  'work.status.late': 'Late, pays less',
  'work.status.gone': 'Gone for today',
  'work.status.shut': 'Shut now',
  'work.status.done': 'Done today',

  'work.start': 'Start the shift',
  'work.start.odd': 'Take it on',
  'work.go': 'Go there first',
  'work.working': 'Working',

  /* ------------------------------------------------------------- refusals */
  'work.no.paper': 'You need a work permit. Papers sells one.',
  'work.no.level': 'They want somebody who has done this before.',
  'work.no.here': 'Not here. It happens at {place}.',
  'work.no.hours': 'Not at this hour. Come back when it opens.',
  'work.no.gone': 'Gone. Somebody turned up before you did.',
  'work.no.done': 'You did this one today. Try tomorrow.',
  'work.left.shifts': 'Paid shifts left today: {count}',
  'work.left.odd': 'Paid odd jobs left today: {count}',
  'work.left.practice': 'Practice left today: shifts {shifts}, odd jobs {odd}',
  'work.left.none': 'No paid work left today. Practice teaches you half as much.',
  'work.left.nothing': 'No pay or experience left today. Work for your best score.',
  'work.left.unknown.nothing': 'No word on pay yet, and no experience left today.',
  'work.left.unknown': 'No word on pay yet, so this is practice.',
  'work.practice': 'Practice',
  'work.start.practice': 'Practice, no pay',
  'work.scoreonly': 'Score only',
  'work.start.scoreonly': 'For the score only',
  'work.scoreonly.odd': 'As a favour',
  'work.start.scoreonly.odd': 'Do it as a favour',
  'work.no.full': 'That is enough shifts for one day.',
  'work.no.oddfull': 'No odd jobs left on the Row today.',
  'work.papers': 'Get the permit',

  /* ------------------------------------------------------- the job itself */
  'work.job.open': 'What the job is',
  'work.job.employer': 'Who you work for',
  'work.job.terms': 'The terms',
  'work.job.asks': 'What it asks of you',
  'work.job.doing': 'What you actually do',
  'work.job.leads': 'Where it leads',
  'work.job.pay': 'Pays a shift, before how it goes',
  'work.job.xp': 'Teaches you {xp} experience a paid shift',
  'work.job.permit.have': 'A work permit, and yours is in order.',
  'work.job.permit.need': 'A work permit. Papers on the Row sells one.',
  'work.job.level.none': 'Nothing you have not got. Turn up and work.',
  'work.job.level.have': 'Level {needs}. You are level {level}.',
  'work.job.level.need': 'Level {needs}. You are level {level}, so not yet.',
  'work.job.books': 'They keep your name on the books here.',
  'work.job.booksfree': 'You can sign on here for daily pay.',
  'work.job.standing': 'How they know you',
  'work.job.standing.new': 'First shift here. Nobody at {place} knows you yet.',
  'work.job.standing.at': '{name} at {place}: {worked} shifts worked there.',
  'work.job.standing.rise': 'They pay you {pct} per cent over a first day.',
  'work.job.standing.next': '{shifts} more shifts here and you are {name}.',
  'work.job.standing.top': 'Nobody there is paid better for turning up.',
  'work.job.next': 'Next rung: {name} at {place}.',
  'work.job.nextlevel': 'It asks level {level} and pays {pay} a shift.',
  'work.job.nextopen': 'It pays {pay} a shift and asks nothing extra.',
  'work.job.top': 'Nothing above this one on the Row yet.',

  /* ------------------------------------------------------------- the shift */
  'work.beat': 'Beat {n} of {count}',
  'work.beat.next': 'Carry on',
  'work.leave': 'Walk out',
  'work.left': 'You walked out. No pay, and they noticed.',

  /* -------------------------------------------------------------- the pay */
  'work.paid.title': 'Shift done',
  'work.paid.late': 'Turned up {minutes} minutes late',
  'work.paid.ontime': 'On time, start to finish',
  'work.paid.quality.good': 'Good work. They said so.',
  'work.paid.quality.fine': 'Fine. Nobody complained.',
  'work.paid.quality.poor': 'Rough shift. It shows in the pay.',
  'work.paid.base': 'The shift',
  'work.paid.lateline': 'Late',
  'work.paid.qualityline': 'How it went',
  'work.paid.rosterline': 'On the books here',
  /* The pay rise a rung carries. The slip shows every share that moved the
     wage, and a rise that is paid silently is as wrong as a silent cut. */
  'work.paid.riseline': '{name} here',
  'work.paid.rise.next': '{shifts} more shifts here and you are {name}.',
  'work.paid.rise.top': 'Nobody there is paid better for turning up.',
  'work.paid.total': 'Into the Jar',
  'work.paid.xp': 'Learned something',
  'work.paid.done': 'Done',
  'work.paid.waiting': 'The wage is on its way. It comes by itself.',
  'work.paid.practice': 'Practice. No pay, and half the experience.',
  'work.paid.scoreonly': 'For the score only. No pay, and no experience.',
  'work.paid.scoreonly.odd': 'A favour. No pay, no experience, some thanks.',
  'work.paid.quality.poor.unpaid': 'Rough shift. Good thing nobody was paying.',
  'work.paid.best': 'Your best here: {pct} per cent',
  'work.paid.best.new': 'A new best here: {pct} per cent',
  'work.paid.refused': 'No pay for this one. The day has paid its shifts.',
  'work.paid.level': 'A level up. The work is telling.',
  'work.paid.note': '{job} at {place}',
  'work.paid.oddnote': '{job}, cash in hand',

  /* ------------------------------------------------------------ the roster */
  'work.roster.none.title': 'Nobody is expecting you',
  'work.roster.none.line': 'Sign on and the coins come every day.',
  'work.roster.daily': 'Pays every day',
  'work.roster.expects': 'Expects you on {shift}',
  'work.roster.signon': 'Sign on',
  'work.roster.signoff': 'Hand the keys back',
  'work.roster.signed': 'Signed on at {place}',
  'work.roster.misses': 'Missed {misses} of {allowed} allowed',
  'work.roster.docked': 'Docked for a missed shift',
  'work.roster.ended': 'The Roster let you go. Three misses.',
  'work.roster.paid': 'The Roster paid',
  'work.roster.one': 'One Roster at a time. Hand the keys back first.',

  /* ------------------------------------------------------------- the trail */
  'work.trail.roster': 'The Roster, {place}',
} as const;

export type WorkCopyId = keyof typeof WORK_COPY;

/** What a line's `{placeholders}` are filled with. */
export type WorkCopyVars = Readonly<Record<string, string | number>>;

/**
 * Look up a work line by its id. The only way a work screen gets words.
 *
 * A placeholder with nothing to fill it is left standing, so a missing
 * value shows up in review rather than reading as a finished sentence.
 */
export function tw(id: WorkCopyId, vars?: WorkCopyVars): string {
  const line = WORK_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
