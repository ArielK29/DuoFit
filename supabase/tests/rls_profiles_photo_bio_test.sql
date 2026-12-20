-- Test for migration 20261220_profiles_need_photo_and_bio.sql (discovery needs a photo and a bio; chat partners stay visible).
-- Throw-away users in one transaction; ends with an exception so NOTHING is kept. Every line must say good.
-- To test BEFORE applying: replace the MIGRATION_HOOK line with the migration SQL (the whole thing is rolled back).
do $$
declare
  v uuid := '00000000-0000-0000-0000-0000000000e1'; -- the viewer
  full_p uuid := '00000000-0000-0000-0000-0000000000e2'; -- photo and bio
  no_photo uuid := '00000000-0000-0000-0000-0000000000e3';
  no_bio uuid := '00000000-0000-0000-0000-0000000000e4';
  blank_bio uuid := '00000000-0000-0000-0000-0000000000e5';
  res text := '';
  n int;
begin
  -- MIGRATION_HOOK
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  select x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', x::text || '@test.invalid', '{"display_name":"T"}'::jsonb, now(), now()
  from unnest(array[v, full_p, no_photo, no_bio, blank_bio]) as x;
  update public.profiles set gender = 'M', fitness_level = 'Beginner', favorite_activities = array['Running'] where id in (v, full_p, no_photo, no_bio, blank_bio);
  update public.profiles set avatar_url = 'https://example.invalid/a.jpg', bio = 'hello' where id in (full_p);
  update public.profiles set bio = 'hello' where id = no_photo;
  update public.profiles set avatar_url = 'https://example.invalid/a.jpg' where id = no_bio;
  update public.profiles set avatar_url = 'https://example.invalid/a.jpg', bio = '   ' where id = blank_bio;

  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles where id = full_p;
  res := res || '1 a profile with photo and bio is found (expect 1): ' || n || ' ' || case when n = 1 then 'good' else 'BAD' end || E'\n';
  select count(*) into n from public.profiles where id = no_photo;
  res := res || '2 a profile without a photo is hidden (expect 0): ' || n || ' ' || case when n = 0 then 'good' else 'BAD' end || E'\n';
  select count(*) into n from public.profiles where id = no_bio;
  res := res || '3 a profile without a bio is hidden (expect 0): ' || n || ' ' || case when n = 0 then 'good' else 'BAD' end || E'\n';
  select count(*) into n from public.profiles where id = blank_bio;
  res := res || '4 a bio of spaces only is hidden (expect 0): ' || n || ' ' || case when n = 0 then 'good' else 'BAD' end || E'\n';
  select count(*) into n from public.profiles where id = v;
  res := res || '5 the viewer still reads his own profile (expect 1): ' || n || ' ' || case when n = 1 then 'good' else 'BAD' end || E'\n';
  reset role;

  -- a conversation with a hidden member keeps that member visible to the partner
  insert into public.conversations (user_a, user_b) values (least(v, no_photo), greatest(v, no_photo));
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles where id = no_photo;
  res := res || '6 a chat partner without a photo stays visible to the partner (expect 1): ' || n || ' ' || case when n = 1 then 'good' else 'BAD' end || E'\n';
  select count(*) into n from public.profiles where id = no_bio;
  res := res || '7 another hidden member without a chat stays hidden (expect 0): ' || n || ' ' || case when n = 0 then 'good' else 'BAD' end || E'\n';
  reset role;

  raise exception E'RESULTS (rolled back):\n%', res;
end;
$$;
