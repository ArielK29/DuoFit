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
    set({ status: 'loading' });
    const [places, areas] = await Promise.all([fetchPublicPlaces(), fetchAreas()]);
    // Without the places list nobody can pick a place, so it is a failure; a missing area list only hides the area filters.
    if (!places) {
      set({ status: 'failed' });
      return;
    }
    set({ places, areas: areas ?? [], status: 'ready' });
  },
}));
