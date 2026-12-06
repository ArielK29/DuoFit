import test from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeAddress } from './addressWarning.ts';

test('looksLikeAddress: a street with a number is flagged (Hebrew and English)', () => {
  assert.equal(looksLikeAddress('הכתובת שלי רחוב הרצל 5'), true);
  assert.equal(looksLikeAddress('אני גר בשדרות בן גוריון 12'), true);
  assert.equal(looksLikeAddress("רח' ביאליק 3 תל אביב"), true);
  assert.equal(looksLikeAddress('my address is 12 Herzl street'), true);
  assert.equal(looksLikeAddress('Herzl Street 12'), true);
});

test('looksLikeAddress: flat, floor and entrance with a number are flagged', () => {
  assert.equal(looksLikeAddress('דירה 4 קומה 2'), true);
  assert.equal(looksLikeAddress('כניסה ב׳ קומה 3'), true);
  assert.equal(looksLikeAddress('apartment 5, floor 2'), true);
});

test('looksLikeAddress: inviting someone home is flagged', () => {
  assert.equal(looksLikeAddress('בוא אליי הביתה'), true);
  assert.equal(looksLikeAddress('נפגש אצלי'), true);
  assert.equal(looksLikeAddress('אפשר להגיע אליך הביתה?'), true);
  assert.equal(looksLikeAddress('come to my place'), true);
});

test('looksLikeAddress: normal training chat is not flagged', () => {
  assert.equal(looksLikeAddress('שלום, מה נשמע?'), false);
  assert.equal(looksLikeAddress('מתי נפגשים מחר בשש?'), false);
  assert.equal(looksLikeAddress('עשיתי 5 קילומטר היום'), false);
  assert.equal(looksLikeAddress('פארק הירקון ב-18:00'), false);
  assert.equal(looksLikeAddress('אני עושה 3 סטים של 12'), false);
  assert.equal(looksLikeAddress(''), false);
});
