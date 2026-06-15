-- PHASE_5A_BRIEF_08 — Persist Advanced Verification State
--
-- (B — GATED) Adds verified_via provenance column to solves. Records how the
-- solve's CURRENT badge was reached, for analytics. null = original solve-time
-- badge (no re-verification has occurred yet).
--
-- Additive, nullable, no backfill needed — null correctly means "no
-- re-verification". No existing column touched.
--
-- STATUS: APPLIED AND VERIFIED. Post-apply check confirmed:
--   column_name: verified_via, data_type: text, is_nullable: YES, column_default: null

ALTER TABLE public.solves
  ADD COLUMN IF NOT EXISTS verified_via text DEFAULT NULL;

-- Expected values written by backend/index.js POST /verify and
-- backend/index.js GET /history/get/:id:
--   'user_cas'   — user-triggered advanced verification (Wolfram CAS or physics audit)
--   'auto_cas'   — first-solve auto-fire advanced verification
--   'auto_tier1' — lazy Tier 1 revalidation on /history/get (not yet written; reserved)
--   null         — no re-verification has occurred yet (original solve-time badge)
