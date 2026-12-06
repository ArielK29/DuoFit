// The group list right after the server confirmed a join or a leave, before the reload returns.
// Kept free of React Native and Supabase imports so it can be unit tested.

export interface GroupListItem {
  id: string;
  memberCount: number;
}

export interface GroupListState<G extends GroupListItem> {
  groups: G[];
  joinedIds: string[];
}

// Marks the group as joined (or left) and moves its member count by one, so the card changes at once.
// Nothing changes when the member was already in that state (a double tap, or an "already a member" reply).
export function applyMembership<G extends GroupListItem>(state: GroupListState<G>, groupId: string, joined: boolean): GroupListState<G> {
  const isMember = state.joinedIds.includes(groupId);
  if (isMember === joined) return state;
  const joinedIds = joined ? [...state.joinedIds, groupId] : state.joinedIds.filter((id) => id !== groupId);
  const groups = state.groups.map((group) =>
    group.id === groupId ? { ...group, memberCount: Math.max(0, group.memberCount + (joined ? 1 : -1)) } : group
  );
  return { groups, joinedIds };
}
