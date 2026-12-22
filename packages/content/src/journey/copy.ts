/**
 * Every word the Your Journey card and the confrontation layer show.
 *
 * Same contract as `SHELL_COPY`: a screen never types a sentence, and a line
 * with a number in it carries a `{placeholder}` rather than being assembled
 * out of two strings and a figure. It lives here and not in `copy.ts`
 * because this lane owns these screens, and one table per lane is cheaper to
 * review than one table everybody edits.
 */

export const JOURNEY_COPY = {
  'journey.title': 'Your Journey',
  'journey.open': 'Open your journey',
  'journey.day': 'Day {day} / {total}',
  'journey.day.aria': 'Day {day} of {total}',
  'journey.lease': 'Lease',
  'journey.needs': 'How you are doing',
  'journey.how': '{hunger}, {health}, {sanity}.',
  'journey.how.hunger.good': 'Fed',
  'journey.how.hunger.fair': 'Peckish',
  'journey.how.hunger.poor': 'Starving',
  'journey.how.health.good': 'in one piece',
  'journey.how.health.fair': 'worn out',
  'journey.how.health.poor': 'falling apart',
  'journey.how.sanity.good': 'mostly sane',
  'journey.how.sanity.fair': 'a bit frayed',
  'journey.how.sanity.poor': 'losing the plot',
  'journey.aspiration': 'Aspiration',
  'journey.aspiration.next': 'Next: {step}',
  'journey.aspiration.complete': 'Done. Pick the next one.',
  'journey.achievements': 'Achievements',
  'journey.achievements.count': '{done} / {total}',
  'journey.achievements.latest': 'Latest: {label}',
  'journey.achievements.none': 'Nothing yet. Day one counts.',
  'journey.rent.due': 'Rent in {days} days',
  'journey.rent.today': 'Rent is due today',
  'journey.rent.owed': 'Owed: {amount}',
  'journey.stage.clear': 'Landlord: no complaints',
  'journey.stage.warned': 'Landlord: watching you',
  'journey.stage.notice': 'Landlord: notice served',
  'journey.stage.final': 'Landlord: one more and you are out',

  'journey.go.aria': 'On the way to {place}',
  'journey.go.beat': 'Stretch {done} of {total}',
  'journey.go.skip': 'Skip ahead',
  'journey.go.skipped': 'Skipped ahead',
  'journey.go.arrive': 'You are here',

  'confront.heading': 'Someone wants a word',
  'confront.choices': 'Your answer',
  'confront.notice': 'Eviction notice',
  'confront.notice.amount': 'Outstanding: {amount}',
  'confront.short': 'You are {amount} short.',
  'confront.pays': 'Pays {amount} from the jar.',
  'confront.odds.good': 'He might go for it.',
  'confront.odds.even': 'Could go either way.',
  'confront.odds.long': 'A long shot.',
  'confront.settled': 'Paid in full: {amount}',
  'confront.charged': 'Late fee: {amount}',
  'confront.grace': 'Grace: {days} days',
  'confront.done': 'Right then',
} as const;

export type JourneyCopyId = keyof typeof JOURNEY_COPY;

export type JourneyCopyVars = Readonly<Record<string, string | number>>;

/** Look up a line by its id, filling any `{placeholders}` it carries. */
export function j(id: JourneyCopyId, vars?: JourneyCopyVars): string {
  const line = JOURNEY_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
