// Answering an invitation can be refused by the server. Build 45 passed the raw error OBJECT to the phone's alert as its text,
// and iOS aborts the app when an alert text is not a string. Everything shown in an alert goes through failureText.
export const OLD_INVITE_MESSAGE =
  'ההזמנה הזאת נשלחה לפני שהוספנו את הכלל על מקומות ציבוריים, ולכן אי אפשר לאשר אותה. בקש מהצד השני לשלוח הזמנה חדשה.';

const DEFAULT_FAILURE_TEXT = 'הפעולה לא הושלמה. בדוק את החיבור ונסה שוב';

// The database refuses to accept an invitation whose place is not an active public place (supabase/migrations/20261124_public_places_areas.sql).
export function inviteAnswerFailureMessage(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const message = (error as { message?: unknown }).message;
  if (typeof message === 'string' && message.includes('the meeting place must be chosen from the list of public places')) {
    return OLD_INVITE_MESSAGE;
  }
  return undefined;
}

// The text of a failure alert: a string, always.
export function failureText(message?: unknown): string {
  return typeof message === 'string' && message.length > 0 ? message : DEFAULT_FAILURE_TEXT;
}
