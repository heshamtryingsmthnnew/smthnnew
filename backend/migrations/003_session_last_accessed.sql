-- PHASE_5A_BRIEF_07 — Recency Sidebar + Access Tracking
--
-- (B — GATED) Adds last_accessed_at to sessions: updated on solve-attach
-- (via the revised function below) AND on deliberate session-open
-- (POST /sessions/:id/access, Tier A endpoint — see backend/index.js).
--
-- last_solve_at reverts to its original single job: the 4-hour clustering
-- window in get_or_create_active_session. Sidebar ordering now reads
-- last_accessed_at instead.
--
-- STATUS: APPLIED AND VERIFIED. Post-apply checks confirmed last_accessed_at
-- exists on public.sessions (timestamptz, NOT NULL, default now()) and
-- get_or_create_active_session has exactly one row with the 5-arg signature
-- (no stale overload) — see CLAUDE.md Section 10, Phase 5a Recency Sidebar.

-- 1. Add last_accessed_at column. NOT NULL DEFAULT now() so any insert path
--    (including the function below, which also sets it explicitly) gets a
--    sane value automatically. Additive only — no existing column touched.
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS last_accessed_at timestamptz NOT NULL DEFAULT now();

-- 2. Backfill existing rows so nothing sorts to the bottom on day one —
--    seed each session's access time to its last solve time.
UPDATE public.sessions SET last_accessed_at = last_solve_at;

-- 3. Revise get_or_create_active_session: both attach branches (activation
--    branch + in-window clustering branch) now bump last_accessed_at
--    alongside last_solve_at; the insert path sets last_accessed_at = p_now
--    explicitly. Signature is unchanged from 002_durable_session_activation.sql
--    (CREATE OR REPLACE — no new overload). Everything else below is
--    byte-for-byte identical to the version applied in 002.
CREATE OR REPLACE FUNCTION public.get_or_create_active_session(
  p_user_id uuid, p_anon_session_id text, p_now timestamptz, p_cluster_hours numeric,
  p_active_session_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql AS $function$
declare
  v_owner_key text;
  v_session_id uuid;
  v_has_prior boolean := false;
begin
  v_owner_key := coalesce(p_user_id::text, 'anon:' || coalesce(p_anon_session_id, ''));
  perform pg_advisory_xact_lock(hashtextextended(v_owner_key, 0));

  -- Manual activation branch. Validates ownership before attaching. On any
  -- miss (null, not found, or owner mismatch) falls through to the existing
  -- 4-hour clustering logic below — never errors, never attaches cross-owner.
  if p_active_session_id is not null then
    select id into v_session_id
    from sessions
    where id = p_active_session_id
      and ( (p_user_id is not null and user_id = p_user_id)
         or (p_user_id is null and anon_session_id = p_anon_session_id) )
    for update;

    if v_session_id is not null then
      update sessions set last_solve_at = p_now, last_accessed_at = p_now where id = v_session_id;
      return jsonb_build_object('session_id', v_session_id, 'created', false,
                                'boundary_crossed', false, 'via_activation', true);
    end if;
    -- else: fall through to clustering (stale/forged/foreign id ignored safely)
  end if;

  -- ===== existing 4-hour clustering logic — UNCHANGED except last_accessed_at bump =====
  select id into v_session_id
  from sessions
  where ( (p_user_id is not null and user_id = p_user_id)
       or (p_user_id is null and anon_session_id = p_anon_session_id) )
    and last_solve_at >= p_now - make_interval(hours => p_cluster_hours::integer)
  order by last_solve_at desc limit 1 for update;

  if v_session_id is not null then
    update sessions set last_solve_at = p_now, last_accessed_at = p_now where id = v_session_id;
    return jsonb_build_object('session_id', v_session_id, 'created', false, 'boundary_crossed', false);
  end if;

  select exists( select 1 from sessions
    where (p_user_id is not null and user_id = p_user_id)
       or (p_user_id is null and anon_session_id = p_anon_session_id) ) into v_has_prior;

  insert into sessions (user_id, anon_session_id, name, source, created_at, last_solve_at, last_accessed_at)
  values (p_user_id, p_anon_session_id, null, 'auto', p_now, p_now, p_now)
  returning id into v_session_id;

  return jsonb_build_object('session_id', v_session_id, 'created', true, 'boundary_crossed', v_has_prior);
end; $function$
