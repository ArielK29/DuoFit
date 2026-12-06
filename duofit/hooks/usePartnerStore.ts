import { create } from 'zustand';
import { supabase } from '@lib/supabase';
import { withoutBlocked } from '@lib/blockedFilter';
import { useAuth } from '@hooks/useAuth';
import type { Partner } from '@hooks/usePartnerMatching';
import type { FitnessLevel } from '@hooks/useAuth';

// Real members, loaded from the `profiles` table. Row-level security decides what
// comes back: only OTHER people's complete profiles, public columns only (see
// supabase/migrations/20261007_profiles_partner_discovery.sql).
interface DiscoverRow {
  id: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  gender: 'M' | 'F' | 'Other';
  fitness_level: FitnessLevel;
  favorite_activities: string[];
  // Set by the server after the identity check (and only verified members are returned at all).
  verified?: boolean;
  // The member's chosen city (city level only).
  area_id?: number | null;
}

const COLUMNS = 'id, display_name, bio, avatar_url, gender, fitness_level, favorite_activities, verified, area_id';
const COLUMNS_WITHOUT_AREA = COLUMNS.replace(', area_id', '');
const PAGE_SIZE = 100;

function toPartner(row: DiscoverRow): Partner {
  return {
    id: row.id,
    name: row.display_name,
    gender: row.gender,
    bio: row.bio ?? '',
    fitnessLevel: row.fitness_level,
    activities: row.favorite_activities ?? [],
    avatar: row.avatar_url ?? undefined,
    verified: row.verified === true,
    areaId: row.area_id ?? undefined,
  };
}

interface PartnerStoreState {
  partners: Partner[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  reset: () => void;
}

export const usePartnerStore = create<PartnerStoreState>()((set, get) => ({
  partners: [],
  isLoading: false,
  hasLoaded: false,
  error: null,

  load: async () => {
    const me = useAuth.getState().user?.id;
    if (!me || get().isLoading) return;
    set({ isLoading: true, error: null });
    // A member's own row is readable too (owner policy), so it is excluded here: nobody is their own partner.
    const read = (columns: string) =>
      supabase.from('profiles').select(columns).neq('id', me).order('created_at', { ascending: false }).limit(PAGE_SIZE);
    let { data, error } = await read(COLUMNS);
    // The city column exists once the places migration is applied; until then the list still loads (without cities).
    if (error && /area_id/.test(error.message)) ({ data, error } = await read(COLUMNS_WITHOUT_AREA));
    if (error) {
      set({ isLoading: false, hasLoaded: true, error: error.message });
      return;
    }
    // Members I blocked are left out. If my block list cannot be read, nobody is left out (the server still protects the blocked side).
    const blockRows = await supabase.from('user_blocks').select('blocked_id').eq('blocker_id', me);
    const blockedIds = blockRows.error ? null : ((blockRows.data ?? []) as { blocked_id: string }[]).map((row) => row.blocked_id);
    set({ partners: withoutBlocked(((data ?? []) as unknown as DiscoverRow[]).map(toPartner), blockedIds), isLoading: false, hasLoaded: true });
  },

  reset: () => set({ partners: [], isLoading: false, hasLoaded: false, error: null }),
}));
