// Which store a member pays through (App Store on iPhone, Google Play on Android): the right public RevenueCat key and the
// store-specific legal wording on the plans screen. Pure on purpose, so it is unit-tested.

export interface BillingKeys {
  ios: string;
  android: string;
}

// The PUBLIC RevenueCat SDK key of the store for this platform, or null when purchases are unavailable there
// (web, no key set, or a key that belongs to the other store: appl_ is iOS, goog_ is Android).
export function billingKeyFor(os: string, keys: BillingKeys): string | null {
  if (os === 'ios') return keys.ios.startsWith('appl_') ? keys.ios : null;
  if (os === 'android') return keys.android.startsWith('goog_') ? keys.android : null;
  return null;
}

export function billingStoreName(os: 'ios' | 'android'): 'Apple' | 'Google Play' {
  return os === 'ios' ? 'Apple' : 'Google Play';
}

// Auto-renewal disclosure shown under the plans. Each store has its own cancellation path.
export function paywallLegalText(os: 'ios' | 'android'): string {
  if (os === 'android') {
    return 'המנוי מתחדש אוטומטית בסוף כל תקופה (חודש או שנה, לפי מה שבחרת) באותו מחיר, ומחויב בחשבון Google Play שלך. אפשר לבטל בכל זמן, לפני מועד החיוב הבא, ב: Google Play ← תמונת הפרופיל ← תשלומים ומנויים ← מנויים. ביטול מפסיק את החידוש, והחבילה נשארת עד סוף התקופה ששולמה. תקופת ניסיון חינם, אם יש, מסתיימת בחיוב אוטומטי אלא אם בוטלה לפני סופה.';
  }
  return 'המנוי מתחדש אוטומטית בסוף כל תקופה (חודש או שנה, לפי מה שבחרת) באותו מחיר, ומחויב בחשבון ה-Apple שלך. אפשר לבטל בכל זמן, לפחות 24 שעות לפני סוף התקופה, ב: הגדרות ← שמך ← מנויים. ביטול מפסיק את החידוש, והחבילה נשארת עד סוף התקופה ששולמה. תקופת ניסיון חינם, אם יש, מסתיימת בחיוב אוטומטי אלא אם בוטלה לפחות 24 שעות לפני סופה.';
}
