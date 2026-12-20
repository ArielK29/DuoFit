// A profile is shown to other members in discovery only when it has a photo and some words about the member.
// The server enforces the same rule (supabase/migrations/20261220_profiles_need_photo_and_bio.sql); this helper tells
// the member what is missing so a hidden profile is never a mystery.
export interface ProfileParts {
  avatar?: string | null;
  bio?: string | null;
}

export function missingForDiscovery(profile: ProfileParts): { photo: boolean; bio: boolean } {
  return {
    photo: !profile.avatar || profile.avatar.trim() === '',
    bio: !profile.bio || profile.bio.trim() === '',
  };
}

// Hebrew sentence for the banner, or null when the profile is complete.
export function hiddenProfileMessage(profile: ProfileParts): string | null {
  const missing = missingForDiscovery(profile);
  if (missing.photo && missing.bio) return 'הפרופיל שלך מוסתר מהחיפוש עד שתוסיף תמונת פרופיל וכמה מילים על עצמך';
  if (missing.photo) return 'הפרופיל שלך מוסתר מהחיפוש עד שתוסיף תמונת פרופיל';
  if (missing.bio) return 'הפרופיל שלך מוסתר מהחיפוש עד שתכתוב כמה מילים על עצמך';
  return null;
}
