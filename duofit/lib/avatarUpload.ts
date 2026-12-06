// The profile photo upload, kept free of React Native and Supabase imports so it can be unit tested.
// Used by the setup screen and by "My account" -> change photo (both go through useAuth.saveProfile).

// The few storage calls the upload needs (a Supabase storage bucket satisfies it).
export interface AvatarBucket {
  upload(path: string, bytes: ArrayBuffer, options: { contentType: string; upsert: boolean }): Promise<{ error: unknown }>;
  getPublicUrl(path: string): { data: { publicUrl: string } };
}

// The member's own folder (required by the storage policy) and a new name each time, so the
// old picture is never served from an image cache after a change.
export function avatarPath(userId: string, now: number): string {
  if (!userId) throw new Error('avatarPath: missing user id');
  return `${userId}/avatar-${now}.jpg`;
}

// Uploads already-read image bytes (see readPickedImage) and returns the public URL to save on the profile.
export async function uploadAvatarBytes(bucket: AvatarBucket, userId: string, bytes: ArrayBuffer, now: number = Date.now()): Promise<string> {
  const path = avatarPath(userId, now);
  const { error } = await bucket.upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

export interface ProfileFields {
  name?: string;
  bio?: string;
  gender?: string;
  fitnessLevel?: string;
  favoriteActivities?: string[];
  areaId?: number | null;
}

// The `profiles` columns to update: only what changed, so a photo change alone touches only avatar_url.
export function profileUpdateRow(update: ProfileFields, avatarUrl?: string): Record<string, unknown> {
  return {
    ...(update.name !== undefined && { display_name: update.name.trim() }),
    ...(update.bio !== undefined && { bio: update.bio.trim() || null }),
    ...(update.gender !== undefined && { gender: update.gender }),
    ...(update.fitnessLevel !== undefined && { fitness_level: update.fitnessLevel }),
    ...(update.favoriteActivities !== undefined && { favorite_activities: update.favoriteActivities }),
      ...(update.areaId !== undefined && { area_id: update.areaId }),
    ...(avatarUrl !== undefined && { avatar_url: avatarUrl }),
  };
}
