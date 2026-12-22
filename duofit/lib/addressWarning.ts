// Safety: members meet only in public places. The server cannot read chat messages, so the app warns when a message looks like
// a street address or an invitation to somebody's home. This is a soft warning (the terms say it cannot be fully blocked);
// the member can still send, and every message can be reported. It is kept narrow on purpose: a warning that fires on normal
// scheduling talk ("אצלי זה מצוין", "קומה 2 של המכון") teaches members to ignore it.

// Street words: a number within the next two words makes it an address ("רחוב הרצל 5", "Herzl Street 12").
// ("דרך" is left out on purpose: "בדרך, תגיע בעוד 5 דקות" is normal chat.) A one-letter prefix such as "בשדרות" is allowed.
const STREET_HEBREW = /(^|[\s,.(])[בהלמוש]?(רחוב|רח'|רח׳|שדרות|שד'|שד׳|סמטת|סמטה|כיכר|שכונת)(?=$|[\s,.)])/;
const STREET_ENGLISH = /\b(street|st\.|avenue|ave\.?|road|rd\.?|boulevard|blvd)\b/i;
// A flat or a building followed by a number. (Floors and entrances alone are normal: "בקומה 2 של המכון", "בכניסה 2 של הפארק".)
const UNIT_HEBREW = /(דירה|דירת|בניין)\s*[א-ת׳']?\s*\d{1,3}/;
const UNIT_ENGLISH = /\b(apartment|apt\.?|flat)\s*#?\s*\d{1,3}\b/i;
// Clear invitations to a home: "come to my place / to my home", "in my flat". A bare "אצלי" or "הביתה" is NOT flagged.
const HOME_HEBREW = /(אליי|אלי|אליך|אלייך|אלינו)\s+(הביתה|לבית|לדירה|בבית)|(בבית|לבית|בדירה|לדירה)\s+שלי|(בבית|לבית|בדירה|לדירה)\s+שלך/;
const HOME_ENGLISH = /\b(my (place|home|house|apartment|flat)|your (place|home|house)|come over)\b/i;

function hasNumberNear(text: string, match: RegExpMatchArray): boolean {
  const start = (match.index ?? 0) + match[0].length;
  const after = text.slice(start, start + 40);
  const before = text.slice(Math.max(0, (match.index ?? 0) - 12), match.index ?? 0);
  // "רחוב הרצל 5" or "Herzl Street 12" (number after) or "12 Herzl street" (number before).
  return /^\s*(\S+\s+){0,2}\d{1,3}\b/.test(after) || /\d{1,3}\s+(\S+\s+)?$/.test(before);
}

// Members often send a bare address: "לוע הארי 6" or "הרצל 5 תל אביב", with no "רחוב" in front. That is flagged only when the message
// is JUST a short name plus one house number (and maybe a city), and nothing in it is a unit, a time, a floor or a plain pleasantry,
// so "5 קילומטר", "קומה 2" and "מחר ב-6" stay quiet. A word that starts like one of these (with a one-letter prefix) also counts.
const NOT_AN_ADDRESS_WORD = new RegExp(
  '^[בהלמוש]?(' +
    [
      'קומה', 'כניסה', 'שער', 'שורה', 'מסלול', 'חדר', 'מגרש', 'תחנה', 'קבוצה', 'סט', 'סטים', 'סבב', 'יום', 'ימים', 'שבוע', 'שבועות',
      'חודש', 'חודשים', 'גיל', 'בן', 'בת', 'לילה', 'פעם', 'פעמים', 'אחוז', 'דקה', 'דקות', 'שעה', 'שעות', 'שניות', 'קילומטר', 'קילו',
      'ק"מ', 'ק"ג', 'גרם', 'מטר', 'מטרים', 'חזרות', 'חזרה', 'צעדים', 'קלוריות', 'אנשים', 'בבוקר', 'בערב', 'בצהריים', 'מחר', 'היום',
      'מחרתיים', 'אתמול', 'שקל', 'שקלים', '₪', 'אחרי', 'לפני', 'עד', 'בערך', 'של', 'את', 'עם', 'גם', 'או', 'אם', 'כי', 'אנחנו',
      'אתה', 'הוא', 'היא', 'לא', 'כן', 'תודה', 'סבבה', 'אוקיי', 'אוקי', 'יופי', 'שלום', 'היי', 'ok', 'okay',
    ].join('|') +
    ')$',
  'i'
);
const BARE_WORD = /^[֐-׿A-Za-z'"׳״.-]+$/;
const HOUSE_NUMBER = /^\d{1,3}[א-ת]?$/;

function hasNotAnAddressWord(tokens: string[]): boolean {
  return tokens.some((token) => NOT_AN_ADDRESS_WORD.test(token));
}

function splitWords(value: string): string[] {
  return value.split(/[\s,]+/).filter(Boolean);
}

function looksLikeBareAddress(value: string): boolean {
  if (value.length > 45 || /[?:/@]/.test(value)) return false;
  const tokens = splitWords(value);
  const withDigits = tokens.filter((token) => /\d/.test(token));
  if (withDigits.length !== 1 || !HOUSE_NUMBER.test(withDigits[0])) return false;
  const at = tokens.indexOf(withDigits[0]);
  const before = tokens.slice(0, at);
  const after = tokens.slice(at + 1);
  if (before.length < 1 || before.length > 3 || after.length > 2) return false;
  if (![...before, ...after].every((word) => BARE_WORD.test(word))) return false;
  return !hasNotAnAddressWord(tokens);
}

// "הכתובת שלי", "אני גר ברוטשילד 12", "I live at Herzl 5": the member says it is an address or where they live (a number must follow
// "גר", so "אני גר בתל אביב" is fine, and "אני גר 5 דקות מהפארק" is not an address).
const ADDRESS_MENTION = /(הכתובת|כתובת)\s+(שלי|שלנו)|\b(my|our) address\b/i;
const LIVE_AT_HEBREW = /(^|\s)(גר|גרה|גרים|גרות)\s+(\S+\s+){0,2}\d{1,3}\b/;
const LIVE_AT_ENGLISH = /\bI live (at|on)\s+(\S+\s+){0,2}\d{1,3}\b/i;

export function looksLikeAddress(text: string): boolean {
  const value = text.trim();
  if (!value) return false;

  const streetHe = value.match(STREET_HEBREW);
  if (streetHe && hasNumberNear(value, streetHe)) return true;
  const streetEn = value.match(STREET_ENGLISH);
  if (streetEn && hasNumberNear(value, streetEn)) return true;
  if (UNIT_HEBREW.test(value) || UNIT_ENGLISH.test(value)) return true;
  if (HOME_HEBREW.test(value) || HOME_ENGLISH.test(value)) return true;
  if (ADDRESS_MENTION.test(value)) return true;
  if ((LIVE_AT_HEBREW.test(value) || LIVE_AT_ENGLISH.test(value)) && !hasNotAnAddressWord(splitWords(value).filter((word) => word !== 'אני'))) return true;
  return looksLikeBareAddress(value);
}

export const ADDRESS_WARNING_TEXT =
  'נראה שזו כתובת או הזמנה לבית. מטעמי בטיחות נפגשים רק במקום ציבורי (פארק, חוף, מגרש או חדר כושר). אפשר לדווח על כל הודעה.';
