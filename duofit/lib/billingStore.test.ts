import test from 'node:test';
import assert from 'node:assert/strict';
import { billingKeyFor, billingStoreName, paywallLegalText } from './billingStore.ts';

const KEYS = { ios: 'appl_public', android: 'goog_public' };

test('billingKeyFor: each platform uses its own public RevenueCat key', () => {
  assert.equal(billingKeyFor('ios', KEYS), 'appl_public');
  assert.equal(billingKeyFor('android', KEYS), 'goog_public');
});

test('billingKeyFor: no key, an empty key or an unsupported platform means purchases are unavailable', () => {
  assert.equal(billingKeyFor('android', { ios: 'appl_public', android: '' }), null);
  assert.equal(billingKeyFor('ios', { ios: '', android: 'goog_public' }), null);
  assert.equal(billingKeyFor('web', KEYS), null);
  assert.equal(billingKeyFor('windows', KEYS), null);
});

test('billingKeyFor: a key of the wrong store is never used (an appl_ key on Android would fail silently)', () => {
  assert.equal(billingKeyFor('android', { ios: 'appl_public', android: 'appl_public' }), null);
  assert.equal(billingKeyFor('ios', { ios: 'goog_public', android: 'goog_public' }), null);
});

test('billingStoreName: names the store the member pays through', () => {
  assert.equal(billingStoreName('ios'), 'Apple');
  assert.equal(billingStoreName('android'), 'Google Play');
});

test('paywallLegalText: iOS text names the Apple account and the iPhone settings path', () => {
  const text = paywallLegalText('ios');
  assert.match(text, /Apple/);
  assert.match(text, /הגדרות ← שמך ← מנויים/);
  assert.doesNotMatch(text, /Google/);
});

test('paywallLegalText: Android text names Google Play and where to cancel, never Apple', () => {
  const text = paywallLegalText('android');
  assert.match(text, /Google Play/);
  assert.match(text, /מנויים/);
  assert.doesNotMatch(text, /Apple/);
  assert.doesNotMatch(text, /24 שעות/); // the 24-hour rule is Apple's, not stated for Google Play
});
