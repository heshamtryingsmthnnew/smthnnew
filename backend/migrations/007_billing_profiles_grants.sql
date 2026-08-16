-- BRIEF_phase6b_stripe.md — Gate 2 follow-up: billing_profiles GRANTs
--
-- (B — GATED, small correction to 006). Discovered live during webhook testing:
-- the backend's service_role client got "permission denied for table
-- billing_profiles" on every read/write, even though RLS was configured
-- correctly and service_role bypasses RLS by design. RLS bypass does not
-- imply the role has a base table-level GRANT — those are two separate
-- Postgres privilege layers, and 006 never issued explicit GRANTs (unlike
-- whatever path produced the events/solves/sessions tables, which apparently
-- inherited working grants some other way this table did not).
--
-- Also grants SELECT to `authenticated`, required for the "select own
-- billing profile" RLS policy from 006 to actually take effect — a GRANT is
-- checked before RLS policies are applied; without it, the policy alone is
-- not enough and authenticated users get the same permission-denied error.
-- Not yet exercised by any code path (the frontend reads Pro status via the
-- backend's GET /billing/status, not directly), but it's part of the locked
-- decision ("user can select own row only") and should actually work.
--
-- STATUS: APPLIED AND VERIFIED. Post-apply check confirmed service_role has
-- SELECT/INSERT/UPDATE/DELETE and authenticated has SELECT on billing_profiles.

GRANT SELECT, INSERT, UPDATE, DELETE ON public.billing_profiles TO service_role;
GRANT SELECT ON public.billing_profiles TO authenticated;

-- ---------------------------------------------------------------------------
-- POST-APPLY VERIFICATION — run after applying and paste the output:
--
--   SELECT grantee, privilege_type
--   FROM information_schema.role_table_grants
--   WHERE table_schema = 'public' AND table_name = 'billing_profiles'
--   ORDER BY grantee, privilege_type;
--
-- Expected: service_role has SELECT/INSERT/UPDATE/DELETE (4 rows),
-- authenticated has SELECT (1 row).
-- ---------------------------------------------------------------------------
