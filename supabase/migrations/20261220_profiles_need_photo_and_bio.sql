-- DRAFT, NOT APPLIED (owner decision 2026-12-20: a profile without a photo and a few words about the member is hidden from discovery).
-- Apply ONLY after the app version that asks for a photo and a bio (feat/profile-photo-bio-required) is live, and only with the owner's yes:
-- otherwise every new member would disappear from discovery with no explanation.
--
-- Discovery now also needs avatar_url and a non-blank bio. A member who already has a conversation with the viewer stays
-- visible to that viewer, so a chat partner never turns into an unnamed "חבר/ה".
-- Known: a hidden member can still start a conversation and then be visible to that one person. Closing that (require a complete
-- profile to send the first message or invitation) is a follow-up.
--
-- Rollback: recreate the policy without the two new conditions (see 20261020_profiles_hidden_from_blocked.sql and the identity switch below).

drop policy profiles_select_discoverable on public.profiles;
create policy profiles_select_discoverable on public.profiles
  for select to authenticated
  using (
    id <> (select auth.uid())
    and ((not (select private.identity_required())) or (verified and (select private.i_am_verified())))
    and gender is not null
    and fitness_level is not null
    and cardinality(favorite_activities) > 0
    and not private.blocked_by(id)
    and (
      (avatar_url is not null and btrim(coalesce(bio, '')) <> '')
      or exists (
        select 1 from public.conversations c
        where (c.user_a = (select auth.uid()) and c.user_b = profiles.id)
           or (c.user_b = (select auth.uid()) and c.user_a = profiles.id)
      )
    )
  );
