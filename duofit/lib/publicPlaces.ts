// Public meeting places: the list a member picks from (the server accepts only a place from this list, see
// supabase/migrations/20261124_public_places_areas.sql). Pure helpers, no React and no network.
import { looksLikeAddress } from './addressWarning.ts';
import { MAX_PLACE_LENGTH } from './placeSearch.ts';

export type PlaceKind = 'park' | 'beach' | 'court' | 'gym' | 'studio' | 'track' | 'other';

export interface PublicPlace {
  id: string;
  name: string;
  kind: PlaceKind;
  areaId: number | null;
}

export interface Area {
  id: number;
  name: string;
}

const KINDS: PlaceKind[] = ['park', 'beach', 'court', 'gym', 'studio', 'track', 'other'];

export const PLACE_KIND_LABEL: Record<PlaceKind, string> = {
  park: 'פארק',
  beach: 'חוף',
  court: 'מגרש',
  gym: 'חדר כושר',
  studio: 'סטודיו',
  track: 'מסלול ריצה',
  other: 'מקום ציבורי',
};

// Rows from the server (public_places). Anything malformed is dropped; an unknown kind becomes "other".
export function parsePlaceRows(rows: unknown): PublicPlace[] {
  if (!Array.isArray(rows)) return [];
  const places: PublicPlace[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const { id, name, kind, area_id } = row as Record<string, unknown>;
    if (typeof id !== 'string' || typeof name !== 'string' || name.trim() === '') continue;
    places.push({
      id,
      name,
      kind: KINDS.includes(kind as PlaceKind) ? (kind as PlaceKind) : 'other',
      areaId: typeof area_id === 'number' ? area_id : null,
    });
  }
  return places;
}

function cityName(place: PublicPlace, areas: Area[]): string {
  return areas.find((area) => area.id === place.areaId)?.name ?? '';
}

// The small line under a place name: the city. A park, beach or court is free to enter, so the city is all a member needs.
// A gym or studio also says what it is, so nobody expects a free public park there.
export function placeDetail(place: PublicPlace, areas: Area[]): string {
  const city = cityName(place, areas);
  if (place.kind === 'gym' || place.kind === 'studio') return city ? `${PLACE_KIND_LABEL[place.kind]} · ${city}` : PLACE_KIND_LABEL[place.kind];
  return city;
}

export interface PlaceGroups {
  inArea: PublicPlace[];
  elsewhere: PublicPlace[];
}

// Search by name; places in the member's own area come first, the rest are listed as "other areas".
export function groupPlaces(places: PublicPlace[], query: string, areaId: number | null, areas: Area[] = []): PlaceGroups {
  const needle = query.trim().toLowerCase();
  const matching = needle
    ? places.filter((place) => place.name.toLowerCase().includes(needle) || cityName(place, areas).toLowerCase().includes(needle))
    : places;
  const inArea: PublicPlace[] = [];
  const elsewhere: PublicPlace[] = [];
  for (const place of matching) {
    if (areaId !== null && place.areaId === areaId) inArea.push(place);
    else elsewhere.push(place);
  }
  return { inArea, elsewhere };
}

export const PLACE_REQUEST_MIN = 2;

// A request to add a place goes to a reviewer, never straight to the list. The app still refuses a home or a street address.
// Returns a Hebrew message for the member, or null when the request can be sent.
export function validatePlaceRequest(name: string, areaId: number | null): string | null {
  const text = name.trim();
  if (text.length < PLACE_REQUEST_MIN) return 'כתוב את שם המקום';
  if (text.length > MAX_PLACE_LENGTH) return 'שם המקום ארוך מדי';
  if (areaId === null) return 'בחר את העיר של המקום';
  if (looksLikeAddress(text)) return 'אפשר להציע רק מקום ציבורי (פארק, חוף, מגרש, חדר כושר), לא כתובת ולא בית';
  return null;
}
