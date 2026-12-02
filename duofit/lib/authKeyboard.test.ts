import test from 'node:test';
import assert from 'node:assert/strict';
import { authLogoWidth, keyboardEventsFor } from './authKeyboard.ts';

test('keyboardEventsFor: iOS reacts as the keyboard starts to open, Android when it is open', () => {
  assert.deepEqual(keyboardEventsFor('ios'), { show: 'keyboardWillShow', hide: 'keyboardWillHide' });
  assert.deepEqual(keyboardEventsFor('android'), { show: 'keyboardDidShow', hide: 'keyboardDidHide' });
  assert.deepEqual(keyboardEventsFor('web'), { show: 'keyboardDidShow', hide: 'keyboardDidHide' });
});

test('authLogoWidth: keyboard closed keeps the current sizes', () => {
  assert.equal(authLogoWidth(false, false), 280);
  assert.equal(authLogoWidth(false, true), 220);
});

test('authLogoWidth: keyboard open shrinks the logo, and hides it on a small phone (iPhone SE)', () => {
  assert.equal(authLogoWidth(true, false), 110);
  assert.equal(authLogoWidth(true, true), null);
});
