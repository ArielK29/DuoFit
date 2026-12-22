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

test('looksLikeAddress: a bare street name and number, with or without a city, is flagged', () => {
  assert.equal(looksLikeAddress('לוע הארי 6'), true);
  assert.equal(looksLikeAddress('הרצל 5'), true);
  assert.equal(looksLikeAddress('רוטשילד 12'), true);
  assert.equal(looksLikeAddress('הרצל 5 תל אביב'), true);
  assert.equal(looksLikeAddress('לוע הארי 6, ירושלים'), true);
  assert.equal(looksLikeAddress('  לוע הארי 6  '), true);
  assert.equal(looksLikeAddress('Herzl 5 Tel Aviv'), true);
});

test('looksLikeAddress: saying "my address" or "I live at" with a number is flagged', () => {
  assert.equal(looksLikeAddress('הכתובת שלי'), true);
  assert.equal(looksLikeAddress('הכתובת שלי היא לוע הארי 6'), true);
  assert.equal(looksLikeAddress('אני גר ברוטשילד 12'), true);
  assert.equal(looksLikeAddress('אני גרה בהרצל 5'), true);
  assert.equal(looksLikeAddress('my address is Herzl 5'), true);
  assert.equal(looksLikeAddress('I live at Herzl 5'), true);
});

test('looksLikeAddress: a city alone, or numbers with a unit, a time or a floor, is not flagged', () => {
  assert.equal(looksLikeAddress('אני גר בתל אביב'), false);
  assert.equal(looksLikeAddress('אני גרה ברמת גן'), false);
  assert.equal(looksLikeAddress('5 קילומטר'), false);
  assert.equal(looksLikeAddress('רצתי 5 קילומטר היום'), false);
  assert.equal(looksLikeAddress('אני מאחר 10 דקות'), false);
  assert.equal(looksLikeAddress('3 סטים של 12'), false);
  assert.equal(looksLikeAddress('קומה 2'), false);
  assert.equal(looksLikeAddress('כניסה 2'), false);
  assert.equal(looksLikeAddress('מגרש 3'), false);
  assert.equal(looksLikeAddress('מחר ב-6'), false);
  assert.equal(looksLikeAddress('נפגשים בשש 6 אנשים'), false);
  assert.equal(looksLikeAddress('הגעתי, אני ליד השער 2'), false);
  assert.equal(looksLikeAddress('אני שוקל 80 קילו'), false);
  assert.equal(looksLikeAddress('בן 28'), false);
  assert.equal(looksLikeAddress('12'), false);
});
