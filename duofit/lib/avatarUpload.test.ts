import test from 'node:test';
import assert from 'node:assert/strict';
import { avatarPath, profileUpdateRow, uploadAvatarBytes, type AvatarBucket } from './avatarUpload.ts';

const fakeBucket = (error: unknown = null) => {
  const calls: { path: string; size: number; options: { contentType: string; upsert: boolean } }[] = [];
  const bucket: AvatarBucket = {
    upload: async (path, bytes, options) => {
      calls.push({ path, size: bytes.byteLength, options });
      return { error };
    },
    getPublicUrl: (path) => ({ data: { publicUrl: `https://cdn.test/avatars/${path}` } }),
  };
  return { bucket, calls };
};

test('avatarPath: the file goes in the member own folder with a new name each time', () => {
  assert.equal(avatarPath('u1', 1000), 'u1/avatar-1000.jpg');
  assert.notEqual(avatarPath('u1', 1000), avatarPath('u1', 2000));
  assert.throws(() => avatarPath('', 1000));
});

test('uploadAvatarBytes: uploads the bytes as a JPEG and returns the public URL of the same path', async () => {
  const { bucket, calls } = fakeBucket();
  const url = await uploadAvatarBytes(bucket, 'u1', new Uint8Array([0xff, 0xd8, 0xff]).buffer, 42);
  assert.deepEqual(calls, [{ path: 'u1/avatar-42.jpg', size: 3, options: { contentType: 'image/jpeg', upsert: true } }]);
  assert.equal(url, 'https://cdn.test/avatars/u1/avatar-42.jpg');
});

test('uploadAvatarBytes: a storage error fails the change (no URL is saved)', async () => {
  const { bucket } = fakeBucket(new Error('Payload too large'));
  await assert.rejects(() => uploadAvatarBytes(bucket, 'u1', new ArrayBuffer(1), 42), /Payload too large/);
});

test('profileUpdateRow: a photo change alone only updates avatar_url', () => {
  assert.deepEqual(profileUpdateRow({}, 'https://cdn.test/a.jpg'), { avatar_url: 'https://cdn.test/a.jpg' });
});

test('profileUpdateRow: profile fields are trimmed and mapped, an empty bio is cleared', () => {
  assert.deepEqual(profileUpdateRow({ name: '  טל ', bio: '   ', fitnessLevel: 'beginner', favoriteActivities: ['run'] }), {
    display_name: 'טל',
    bio: null,
    fitness_level: 'beginner',
    favorite_activities: ['run'],
  });
});

test('profileUpdateRow: the city (area_id) can be set and cleared', () => {
  assert.deepEqual(profileUpdateRow({ areaId: 3 }), { area_id: 3 });
  assert.deepEqual(profileUpdateRow({ areaId: null }), { area_id: null });
});
