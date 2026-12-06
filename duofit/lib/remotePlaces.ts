import { supabase } from '@lib/supabase';
import { parsePlaceRows, type Area, type PublicPlace } from '@lib/publicPlaces';

// Server side of the public meeting places and member areas (tables and rules: supabase/migrations/20261124_public_places_areas.sql).
// Members can only READ places and areas; a missing place is sent as a request that a reviewer decides on.

// Returns null when the server could not be reached, so the screen can say so instead of showing an empty list.
export async function fetchPublicPlaces(): Promise<PublicPlace[] | null> {
  const { data, error } = await supabase.from('public_places').select('id, name, kind, area_id').eq('active', true).order('name').limit(1000);
  if (error) return null;
  return parsePlaceRows(data);
}

export async function fetchAreas(): Promise<Area[] | null> {
  const { data, error } = await supabase.from('areas').select('id, name_he').order('name_he').limit(500);
  if (error || !Array.isArray(data)) return null;
  return (data as { id: number; name_he: string }[])
    .filter((row) => typeof row.id === 'number' && typeof row.name_he === 'string')
    .map((row) => ({ id: row.id, name: row.name_he }));
}

// The member asks to add a place. It never becomes selectable by itself: a reviewer checks that it is public first.
export async function requestPlace(name: string, areaId: number): Promise<boolean> {
  const { error } = await supabase.from('place_requests').insert({ name: name.trim(), area_id: areaId });
  return !error;
}
