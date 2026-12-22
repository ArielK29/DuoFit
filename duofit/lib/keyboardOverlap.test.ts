import test from 'node:test';
import assert from 'node:assert/strict';
import { keyboardOverlap } from './keyboardOverlap.ts';

test('keyboardOverlap: the part of the screen that is under the keyboard', () => {
  // A screen whose bottom edge is at 800 and a keyboard that starts at 500: 300 is covered.
  assert.equal(keyboardOverlap(800, 500), 300);
  // A screen kept clear of the home indicator (bottom at 766) with a keyboard from 520: 246 is covered.
  assert.equal(keyboardOverlap(766, 520), 246);
});

test('keyboardOverlap: nothing is covered when the keyboard is closed or below the screen', () => {
  assert.equal(keyboardOverlap(800, 800), 0);
  assert.equal(keyboardOverlap(766, 852), 0);
  assert.equal(keyboardOverlap(800, null), 0);
});

test('keyboardOverlap: bad numbers never give a negative or a huge padding', () => {
  assert.equal(keyboardOverlap(800, Number.NaN), 0);
  assert.equal(keyboardOverlap(Number.NaN, 500), 0);
  assert.equal(keyboardOverlap(800, -50), 0);
  assert.equal(keyboardOverlap(800, 0), 0);
});
