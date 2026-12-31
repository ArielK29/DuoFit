# Android + Google Play subscriptions (checklist)

Status 2026-12-31: app code ready on branch `feature/android-billing` (not merged, no build). Nothing is set up in Google Play or RevenueCat yet.

## What the code now does
- `lib/billingStore.ts`: picks the RevenueCat public key per store (`appl_` on iPhone, `goog_` on Android) and the store-specific auto-renewal text.
- `lib/purchases.ts`: configures RevenueCat on Android with `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`. Without that key Android shows "purchases not available yet" (safe default).
- `lib/entitlements.ts` + `supabase/functions/revenuecat-webhook/mapEvent.ts`: Google Play ids come as `<subscription id>:<base plan id>`; the part before the colon is the same four product ids as on iOS.
- Needs the webhook function to be **redeployed** after merge (owner's yes first).

## Owner does (never paste passwords, codes or payment details in chat)
1. Decide the account type with the advisor (personal vs organization/D-U-N-S, and what address Google shows publicly). Fixed at creation.
2. Create the Google Play developer account (25 USD once) and pass identity verification.
3. Connect bank + tax details in the Google payments profile.
4. Recruit 12 testers for 14 consecutive days (personal accounts only).
5. Test a purchase on a real Android phone (license tester account).

## Claude does, after the account exists
1. Google Play Console: create the app `com.arielk29.fitfriend`, create 4 subscriptions with ids EXACTLY:
   `com.arielk29.fitfriend.plus.monthly` (base plan id `monthly`), `...plus.yearly` (`yearly`), `...pro.monthly` (`monthly`), `...pro.yearly` (`yearly`).
   Prices: Plus 9.90 / 79.90, Pro 19.90 / 149.90 (same as the App Store; the owner approved them).
2. RevenueCat: add the Android app, a Google service-account key (owner creates it in Google Cloud; Claude never sees it), add the 4 Play products to the same offering and the same entitlements.
3. RevenueCat webhook: same URL and secret as iOS (one webhook covers both stores).
4. EAS: set `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (public key, owner provides it) in the production environment. Never `EXPO_PUBLIC_DEMO_DATA`.
5. Build Android (`eas build -p android --profile production`, only after the owner says "תבנה"), upload to the internal test track.
6. Store listing, content rating, data safety, Child Safety Standards (social app), Health Connect declaration (or remove the Health Connect permissions from the first Android release), privacy policy.

## Not decided / needs the owner's approval
- Terms of use lines 77-79 (`lib/termsText.ts`) still say purchases go through Apple. They must mention Google Play too (public text: owner approves the wording).
- No lawyer yet: legal forms and the terms change are a risk to accept knowingly.
- Google's commission on subscriptions: verify the exact rate before selling.
