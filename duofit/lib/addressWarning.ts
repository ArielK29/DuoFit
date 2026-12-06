// Safety: members meet only in public places. The server cannot read chat messages, so the app warns when a message looks like
// a street address or an invitation to somebody's home. This is a soft warning (the terms say it cannot be fully blocked);
// the member can still send, and every message can be reported.

// Street words: a number within the next two words makes it an address ("רחוב הרצל 5", "Herzl Street 12").
// ("דרך" is left out on purpose: "בדרך, תגיע בעוד 5 דקות" is normal chat.) A one-letter prefix such as "בשדרות" is allowed.
const STREET_HEBREW = /(^|[\s,.(])[בהלמוש]?(רחוב|רח'|רח׳|שדרות|שד'|שד׳|סמטת|סמטה|כיכר|שכונת)(?=$|[\s,.)])/;
const STREET_ENGLISH = /\b(street|st\.|avenue|ave\.?|road|rd\.?|boulevard|blvd)\b/i;
// A flat, a floor or an entrance followed by a number.
const UNIT_HEBREW = /(דירה|דירת|קומה|כניסה|בניין|בית)\s*[א-ת׳']?\s*\d{1,3}/;
const UNIT_ENGLISH = /\b(apartment|apt\.?|flat|floor|entrance|building|bldg\.?)\s*#?\s*\d{1,3}\b/i;
// "Come to my place", "at my home", "אליי הביתה", "אצלי".
const HOME_HEBREW = /(אליי|אלי|אליך|אלייך|אצלי|אצלך|אצלנו)\s*(הביתה|בבית|לבית)|הביתה|(^|[\s,.])אצלי($|[\s,.?!])|(^|[\s,.])אצלך($|[\s,.?!])|בבית שלי|בבית שלך|לבית שלי|לבית שלך/;
const HOME_ENGLISH = /\b(my (place|home|house|apartment|flat)|your (place|home|house)|come over)\b/i;

function hasNumberNear(text: string, match: RegExpMatchArray): boolean {
  const start = (match.index ?? 0) + match[0].length;
  const after = text.slice(start, start + 40);
  const before = text.slice(Math.max(0, (match.index ?? 0) - 12), match.index ?? 0);
  // "רחוב הרצל 5" or "Herzl Street 12" (number after) or "12 Herzl street" (number before).
  return /^\s*(\S+\s+){0,2}\d{1,3}\b/.test(after) || /\d{1,3}\s+(\S+\s+)?$/.test(before);
}

export function looksLikeAddress(text: string): boolean {
  const value = text.trim();
  if (!value) return false;

  const streetHe = value.match(STREET_HEBREW);
  if (streetHe && hasNumberNear(value, streetHe)) return true;
  const streetEn = value.match(STREET_ENGLISH);
  if (streetEn && hasNumberNear(value, streetEn)) return true;
  if (UNIT_HEBREW.test(value) || UNIT_ENGLISH.test(value)) return true;
  if (HOME_HEBREW.test(value) || HOME_ENGLISH.test(value)) return true;
  return false;
}

export const ADDRESS_WARNING_TEXT =
  'נראה שזו כתובת או הזמנה לבית. מטעמי בטיחות נפגשים רק במקום ציבורי (פארק, חוף, מגרש או חדר כושר). אפשר לדווח על כל הודעה.';
