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

test('looksLikeAddress: a flat or a building with a number is flagged', () => {
  assert.equal(looksLikeAddress('דירה 4 קומה 2'), true);
  assert.equal(looksLikeAddress('בניין 5 דירה 3'), true);
  assert.equal(looksLikeAddress('apartment 5, floor 2'), true);
});

test('looksLikeAddress: inviting someone to a home is flagged', () => {
  assert.equal(looksLikeAddress('בוא אליי הביתה'), true);
  assert.equal(looksLikeAddress('אפשר להגיע אליך הביתה?'), true);
  assert.equal(looksLikeAddress('נפגש בבית שלי'), true);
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

test('looksLikeAddress: everyday scheduling words that only look like a home or a floor are not flagged', () => {
  assert.equal(looksLikeAddress('מתאים לך ב-18:00? אצלי זה מצוין'), false);
  assert.equal(looksLikeAddress('אצלך מתאים?'), false);
  assert.equal(looksLikeAddress('אני חוזר הביתה אחרי האימון'), false);
  assert.equal(looksLikeAddress('נפגש בכניסה 2 של הפארק'), false);
  assert.equal(looksLikeAddress('אימון בקומה 2 של המכון'), false);
  assert.equal(looksLikeAddress('אני בבית 20 דקות'), false);
  assert.equal(looksLikeAddress('בדרך, תגיע בעוד 5 דקות'), false);
});
