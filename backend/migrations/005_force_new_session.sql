-- Migration 005: add p_force_new to get_or_create_active_session
-- When p_force_new = true, both the activation branch and the in-window
-- clustering query are skipped → a fresh 'auto' session is always inserted.
-- All existing callers are unaffected (p_force_new defaults false).
-- Note: run DROP FUNCTION for the old 5-arg signature after applying this,
-- then NOTIFY pgrst, 'reload schema' to refresh PostgREST's cache.

CREATE OR REPLACE FUNCTION public.get_or_create_active_session(
  p_user_id          uuid,
  p_anon_session_id  text,
  p_now              timestamptz,
  p_cluster_hours    numeric,
  p_active_session_id uuid DEFAULT NULL,
  p_force_new        boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql AS $function$
declare
  v_owner_key   text;
  v_session_id  uuid;
  v_has_prior   boolean := false;
begin
  v_owner_key := coalesce(p_user_id::text, 'anon:' || coalesce(p_anon_session_id, ''));
  perform pg_advisory_xact_lock(hashtextextended(v_owner_key, 0));

  -- Activation branch: attach to the requested session directly.
  -- Guarded by NOT p_force_new — force-new takes precedence over everything.
  if p_active_session_id is not null and not p_force_new then
    select id into v_session_id from sessions
    where id = p_active_session_id
      and ( (p_user_id is not null and user_id = p_user_id)
         or (p_user_id is null and anon_session_id = p_anon_session_id) )
    for update;
    if v_session_id is not null then
      update sessions
        set last_solve_at = p_now, last_accessed_at = p_now
        where id = v_session_id;
      return jsonb_build_object(
        'session_id',       v_session_id,
        'created',          false,
        'boundary_crossed', false,
        'via_activation',   true
      );
    end if;
  end if;

  -- In-window clustering: skip entirely when p_force_new = true.
  if not p_force_new then
    select id into v_session_id from sessions
    where ( (p_user_id is not null and user_id = p_user_id)
         or (p_user_id is null and anon_session_id = p_anon_session_id) )
      and last_solve_at >= p_now - make_interval(hours => p_cluster_hours::integer)
    order by last_solve_at desc limit 1 for update;

    if v_session_id is not null then
      update sessions
        set last_solve_at = p_now, last_accessed_at = p_now
        where id = v_session_id;
      return jsonb_build_object(
        'session_id',       v_session_id,
        'created',          false,
        'boundary_crossed', false
      );
    end if;
  end if;

  -- Check whether any prior session exists (for boundary_crossed signal).
  select exists(
    select 1 from sessions
    where (p_user_id is not null and user_id = p_user_id)
       or (p_user_id is null and anon_session_id = p_anon_session_id)
  ) into v_has_prior;

  -- Always insert a fresh session (reached for: force-new, expired window, first-ever solve).
  insert into sessions (user_id, anon_session_id, name, source, created_at, last_solve_at, last_accessed_at)
  values (p_user_id, p_anon_session_id, null, 'auto', p_now, p_now, p_now)
  returning id into v_session_id;

  return jsonb_build_object(
    'session_id',       v_session_id,
    'created',          true,
    'boundary_crossed', v_has_prior
  );
end; $function$;
