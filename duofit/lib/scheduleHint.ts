export interface ScheduleHint {
  text: string;
  warn: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function monthsWord(months: number): string {
  if (months === 1) return 'חודש';
  if (months === 2) return 'חודשיים';
  return `${months} חודשים`;
}

// Calendar days from today to the workout day (negative: already passed).
export function daysAhead(scheduledAt: Date, now: Date): number {
  return Math.round((startOfDay(scheduledAt) - startOfDay(now)) / DAY_MS);
}

const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

// The full date in Hebrew, with the weekday and the month name ("יום שלישי, 22 בדצמבר"), so the month cannot be missed.
// Built by hand instead of toLocaleDateString: the phone's Intl data differs between devices.
export function fullHebrewDate(date: Date): string {
  return `יום ${WEEKDAYS[date.getDay()]}, ${date.getDate()} ב${MONTHS[date.getMonth()]}`;
}

// A workout more than 30 days ahead is confirmed before it is sent ("התכוונת ל...?").
export function needsDateConfirm(scheduledAt: Date, now: Date): boolean {
  return daysAhead(scheduledAt, now) > 30;
}

export function dateConfirmQuestion(scheduledAt: Date): string {
  return `התכוונת ל${fullHebrewDate(scheduledAt)}?`;
}

// One short line under the date and time of a workout: how far away it is. Made after the device pass, where a workout was sent for
// 22 December instead of 22 October because the month is easy to miss in the picker. A date more than a month away shows a warning.
export function scheduleHint(scheduledAt: Date, now: Date): ScheduleHint {
  const days = daysAhead(scheduledAt, now);
  if (days < 0) return { text: 'התאריך כבר עבר', warn: true };
  if (days === 0) return { text: 'היום', warn: false };
  if (days === 1) return { text: 'מחר', warn: false };
  if (days === 2) return { text: 'מחרתיים', warn: false };
  if (days <= 30) return { text: `בעוד ${days} ימים`, warn: false };
  return {
    text: `בעוד ${days} ימים (כ-${monthsWord(Math.round(days / 30))}). כדאי לבדוק שבחרת את החודש הנכון`,
    warn: true,
  };
}
