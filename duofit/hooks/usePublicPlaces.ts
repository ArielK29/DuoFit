import { create } from 'zustand';
import { PLACES } from '@constants/places';
import { DEMO_DATA } from '@lib/demo';
import type { Area, PlaceKind, PublicPlace } from '@lib/publicPlaces';
import { fetchAreas, fetchPublicPlaces } from '@lib/remotePlaces';

// Demo builds (invented people, never shipped) list the five built-in venues; real builds read the server list.
const KIND_BY_TYPE: Record<string, PlaceKind> = { 'חדר כושר': 'gym', 'פארק': 'park', 'מגרש': 'court', 'מסלול ריצה': 'track', 'סטודיו': 'studio' };
const DEMO_PLACES: PublicPlace[] = PLACES.map((place) => ({ id: place.id, name: place.name, kind: KIND_BY_TYPE[place.type] ?? 'other', areaId: null }));

type Status = 'idle' | 'loading' | 'ready' | 'failed';

interface PublicPlacesState {
  places: PublicPlace[];
  areas: Area[];
  status: Status;
  // force = read the server again (a place may have been added or switched off since the last read).
  load: (force?: boolean) => Promise<void>;
}

export const usePublicPlaces = create<PublicPlacesState>()((set, get) => ({
  places: [],
  areas: [],
  status: 'idle',

  load: async (force = false) => {
    const { status } = get();
    if (status === 'loading' || (status === 'ready' && !force)) return;
    if (DEMO_DATA) {
      set({ places: DEMO_PLACES, areas: [], status: 'ready' });
      return;
    }
    // A refresh of a list that is already on screen keeps showing it; only a first read shows "loading".
    if (status !== 'ready') set({ status: 'loading' });
    try {
      const [places, areas] = await Promise.all([fetchPublicPlaces(), fetchAreas()]);
      // No list means nobody can pick a place, so it is a failure (with a retry button). An EMPTY list is treated the same:
      // the server always has places, and an empty answer usually means the session was not attached yet. A missing area list
      // only hides the city filters.
      if (!places || places.length === 0) {
        if (get().status !== 'ready') set({ status: 'failed' });
        return;
      }
      set({ places, areas: areas ?? get().areas, status: 'ready' });
    } catch {
      if (get().status !== 'ready') set({ status: 'failed' });
    }
  },
}));
