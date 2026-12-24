// The calendar of the endless game. It opens on 1 January of year 52, after Madame Praline's fifty-one years.

const MONTHS = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30],
  ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
const STARTS = MONTHS.map((_, i) => MONTHS.slice(0, i).reduce((n, m) => n + m[1], 0));
const YEAR = 365;

/** What the calendar says on a day in business. `month` counts on from the first January, which is 0. */
export function dateOf(day) {
  const i = (day - 1) % YEAR, years = Math.floor((day - 1) / YEAR), m = STARTS.findLastIndex(start => start <= i);
  return { year: 52 + years, month: 12 * years + m, name: MONTHS[m][0], date: i - STARTS[m] + 1, days: MONTHS[m][1] };
}
/** The day in business on which a month ends. */
export const endOf = month => Math.floor(month / 12) * YEAR + STARTS[month % 12] + MONTHS[month % 12][1];
export const monthEnd = day => endOf(dateOf(day).month);
export const stamp = day => { const { date, name } = dateOf(day); return `${date} ${name}`; };
export const brief = day => { const { date, name } = dateOf(day); return `${date} ${name.slice(0, 3)}`; };
/** 'tomorrow', or 'in 4 days'. */
export const until = days => days < 1 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
