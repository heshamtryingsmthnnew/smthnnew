-- BRIEF_phase6b_stripe.md — Section 1: billing_profiles table
--
-- (B — GATED) Dedicated billing_profiles table, keyed by user_id, isolated from
-- Supabase's managed auth schema. This is the sole source of truth for Pro status —
-- the backend's requirePro middleware (and GET /billing/status) read this table only.
-- Client-supplied Pro claims are never trusted (see CLAUDE.md Section 6/8 and the
-- Principles & Learnings entry this brief adds).
--
-- isPro rule (enforced in application code, not SQL): status IN ('active','trialing')
-- AND current_period_end is in the future (1-day clock-skew grace). 'past_due' is not Pro.
--
-- Downgrade is read-only, never destructive: this table only ever reflects current
-- billing state. Existing solves/sessions/history are untouched by any status change here.
--
-- STATUS: APPLIED AND VERIFIED. Post-apply check confirmed all 6 columns present
-- with expected types/nullability/defaults: user_id uuid NOT NULL, stripe_customer_id
-- text, stripe_subscription_id text, status text, current_period_end timestamptz,
-- updated_at timestamptz NOT NULL DEFAULT now().

CREATE TABLE IF NOT EXISTS public.billing_profiles (
  user_id               uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id     text UNIQUE,
  stripe_subscription_id text UNIQUE,
  status                 text,
  current_period_end     timestamptz,
  updated_at             timestamptz NOT NULL DEFAULT now()
);

-- Webhook events arrive keyed by Stripe customer/subscription id, not user_id —
-- these indexes back the lookups in the webhook handler.
CREATE INDEX IF NOT EXISTS idx_billing_profiles_customer
  ON public.billing_profiles (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_billing_profiles_subscription
  ON public.billing_profiles (stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;

ALTER TABLE public.billing_profiles ENABLE ROW LEVEL SECURITY;

-- User can read their own billing row only. No INSERT/UPDATE/DELETE policy for
-- authenticated/anon roles — with RLS enabled and no such policy, those are denied
-- by default. All writes come from the backend's service_role client, which bypasses
-- RLS entirely by design (same pattern as every other table in this project).
CREATE POLICY "select own billing profile"
  ON public.billing_profiles
  FOR SELECT
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- POST-APPLY VERIFICATION (required before this migration is considered done —
-- gated-migration convention, CLAUDE.md "Autonomy, Decision & Brief-Authoring
-- Convention"). Run this after applying the migration and paste the output:
--
--   SELECT column_name, data_type, is_nullable, column_default
--   FROM information_schema.columns
--   WHERE table_schema = 'public' AND table_name = 'billing_profiles'
--   ORDER BY ordinal_position;
--
-- Expected rows (5): user_id/uuid/NO/<none>, stripe_customer_id/text/YES/<none>,
-- stripe_subscription_id/text/YES/<none>, status/text/YES/<none>,
-- current_period_end/timestamp with time zone/YES/<none>,
-- updated_at/timestamp with time zone/NO/now().
-- ---------------------------------------------------------------------------
