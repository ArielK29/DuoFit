import test from 'node:test';
import assert from 'node:assert/strict';
import { hiddenProfileMessage, missingForDiscovery } from './profileVisibility.ts';

test('missingForDiscovery: a profile needs a photo and some words about the member', () => {
  assert.deepEqual(missingForDiscovery({ avatar: undefined, bio: undefined }), { photo: true, bio: true });
  assert.deepEqual(missingForDiscovery({ avatar: 'https://x/a.jpg', bio: 'אוהב לרוץ' }), { photo: false, bio: false });
  assert.deepEqual(missingForDiscovery({ avatar: 'https://x/a.jpg', bio: '' }), { photo: false, bio: true });
  assert.deepEqual(missingForDiscovery({ avatar: undefined, bio: 'שלום' }), { photo: true, bio: false });
});

test('missingForDiscovery: spaces only do not count as words', () => {
  assert.equal(missingForDiscovery({ avatar: 'https://x/a.jpg', bio: '   \n ' }).bio, true);
  assert.equal(missingForDiscovery({ avatar: '   ', bio: 'שלום' }).photo, true);
});

test('hiddenProfileMessage: says exactly what is missing, nothing when the profile is complete', () => {
  assert.equal(hiddenProfileMessage({ avatar: 'https://x/a.jpg', bio: 'שלום' }), null);
  assert.match(hiddenProfileMessage({ avatar: undefined, bio: undefined }) ?? '', /תמונת פרופיל.*מילים/);
  assert.match(hiddenProfileMessage({ avatar: undefined, bio: 'שלום' }) ?? '', /תמונת פרופיל/);
  assert.doesNotMatch(hiddenProfileMessage({ avatar: undefined, bio: 'שלום' }) ?? '', /מילים/);
  assert.match(hiddenProfileMessage({ avatar: 'https://x/a.jpg', bio: '' }) ?? '', /מילים על עצמך/);
  assert.match(hiddenProfileMessage({ avatar: 'https://x/a.jpg', bio: '' }) ?? '', /מוסתר/);
});
