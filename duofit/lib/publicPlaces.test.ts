import test from 'node:test';
import assert from 'node:assert/strict';
import { groupPlaces, parsePlaceRows, placeDetail, validatePlaceRequest, type Area, type PublicPlace } from './publicPlaces.ts';

const places: PublicPlace[] = [
  { id: 'a', name: 'פארק הירקון', kind: 'park', areaId: 1 },
  { id: 'b', name: 'חוף גורדון', kind: 'beach', areaId: 1 },
  { id: 'c', name: 'פארק רעננה', kind: 'park', areaId: 2 },
  { id: 'd', name: 'מגרש כדורסל', kind: 'court', areaId: 3 },
];

test('groupPlaces: places in my area come first, the others are listed separately', () => {
  const groups = groupPlaces(places, '', 2);
  assert.deepEqual(groups.inArea.map((p) => p.id), ['c']);
  assert.deepEqual(groups.elsewhere.map((p) => p.id), ['a', 'b', 'd']);
});

test('groupPlaces: without an area everything is "elsewhere"; a search filters by name in both groups', () => {
  assert.deepEqual(groupPlaces(places, '', null).inArea, []);
  assert.equal(groupPlaces(places, '', null).elsewhere.length, 4);
  const found = groupPlaces(places, 'פארק', 1);
  assert.deepEqual(found.inArea.map((p) => p.id), ['a']);
  assert.deepEqual(found.elsewhere.map((p) => p.id), ['c']);
  assert.deepEqual(groupPlaces(places, 'zzz', 1), { inArea: [], elsewhere: [] });
});

test('groupPlaces: search ignores spaces around the text and letter case', () => {
  const list: PublicPlace[] = [{ id: 'x', name: 'CrossFit Florentin', kind: 'studio', areaId: 1 }];
  assert.equal(groupPlaces(list, '  crossfit ', 1).inArea.length, 1);
});

test('parsePlaceRows: keeps only well-formed rows from the server', () => {
  const rows = [
    { id: 'p1', name: 'פארק', kind: 'park', area_id: 5 },
    { id: 7, name: 'x', kind: 'park', area_id: 5 },
    { id: 'p2', name: '', kind: 'park', area_id: 5 },
    { id: 'p3', name: 'חוף', kind: 'weird', area_id: 5 },
    null,
  ];
  assert.deepEqual(parsePlaceRows(rows), [
    { id: 'p1', name: 'פארק', kind: 'park', areaId: 5 },
    { id: 'p3', name: 'חוף', kind: 'other', areaId: 5 },
  ]);
  assert.deepEqual(parsePlaceRows(undefined), []);
});

test('validatePlaceRequest: a name of 2 to 100 characters, no street address, and a city is chosen', () => {
  assert.equal(validatePlaceRequest('פארק הדרים', 4), null);
  assert.notEqual(validatePlaceRequest('', 4), null);
  assert.notEqual(validatePlaceRequest('א', 4), null);
  assert.notEqual(validatePlaceRequest('א'.repeat(101), 4), null);
  assert.notEqual(validatePlaceRequest('פארק הדרים', null), null);
  assert.notEqual(validatePlaceRequest('רחוב הרצל 5', 4), null);
  assert.notEqual(validatePlaceRequest('בוא אליי הביתה', 4), null);
  // A reviewer decides on every request, so a real public place with a word like "בית" in its name is not refused by the app.
  assert.equal(validatePlaceRequest('מגרש בית הספר הדרים', 4), null);
});

const areas: Area[] = [
  { id: 1, name: 'תל אביב-יפו' },
  { id: 2, name: 'מודיעין-מכבים-רעות' },
];

test('placeDetail: a free public place (park, beach, court, track) shows only its city', () => {
  assert.equal(placeDetail({ id: 'a', name: 'פארק ענבה', kind: 'park', areaId: 2 }, areas), 'מודיעין-מכבים-רעות');
  assert.equal(placeDetail({ id: 'b', name: 'חוף גורדון', kind: 'beach', areaId: 1 }, areas), 'תל אביב-יפו');
  assert.equal(placeDetail({ id: 'c', name: 'ספורטק', kind: 'other', areaId: 2 }, areas), 'מודיעין-מכבים-רעות');
});

test('placeDetail: a gym or studio also says what it is, so nobody expects a free park', () => {
  assert.equal(placeDetail({ id: 'd', name: 'אייקון פיטנס', kind: 'gym', areaId: 1 }, areas), 'חדר כושר · תל אביב-יפו');
  assert.equal(placeDetail({ id: 'e', name: 'יוגה', kind: 'studio', areaId: 2 }, areas), 'סטודיו · מודיעין-מכבים-רעות');
});

test('placeDetail: without a known city, only a gym or studio shows its type; a park shows nothing', () => {
  assert.equal(placeDetail({ id: 'f', name: 'x', kind: 'park', areaId: null }, areas), '');
  assert.equal(placeDetail({ id: 'g', name: 'x', kind: 'gym', areaId: 99 }, areas), 'חדר כושר');
});

test('groupPlaces: a search also finds a place by its city name', () => {
  const list: PublicPlace[] = [
    { id: 'a', name: 'פארק ענבה', kind: 'park', areaId: 2 },
    { id: 'b', name: 'פארק הירקון', kind: 'park', areaId: 1 },
  ];
  const found = groupPlaces(list, 'מודיעין', null, areas);
  assert.deepEqual(found.elsewhere.map((p) => p.id), ['a']);
});
