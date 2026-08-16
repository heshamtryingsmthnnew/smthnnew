// Phase 6b — Stripe billing: Pro status, quotas, and requirePro middleware.
//
// billing_profiles is the sole source of truth for Pro status (CLAUDE.md
// "Autonomy" convention — schema locked per BRIEF_phase6b_stripe.md). Client-
// supplied Pro claims are never read anywhere in this module.

const { supabase } = require('./supabase');
const { getUserFromToken } = require('./supabase');
const { logEvent } = require('./eventLog');

const PRO_STATUSES = ['active', 'trialing'];
const CLOCK_SKEW_GRACE_MS = 24 * 60 * 60 * 1000; // 1 day, per brief decision #2

// isPro iff status is active/trialing AND current_period_end is in the future
// (with a 1-day grace for clock skew). past_due is deliberately not Pro.
function computeIsPro(profile) {
  if (!profile) return false;
  if (!PRO_STATUSES.includes(profile.status)) return false;
  if (!profile.current_period_end) return false;
  const periodEndMs = new Date(profile.current_period_end).getTime();
  if (!Number.isFinite(periodEndMs)) return false;
  return periodEndMs + CLOCK_SKEW_GRACE_MS > Date.now();
}

// ---- Short in-process billing_profiles read cache (<=60s, per brief §4) ----
// Single-instance assumption, same as the /events rate limiter (index.js) —
// resets on redeploy/restart, does not share state across instances. Noted
// rather than built out now, matching this project's existing convention.
const PROFILE_CACHE_TTL_MS = 60 * 1000;
const profileCache = new Map(); // userId -> { profile, expiresAt }

async function getBillingProfile(userId) {
  if (!userId) return null;
  const cached = profileCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.profile;
  }
  const { data, error } = await supabase
    .from('billing_profiles')
    .select('user_id, stripe_customer_id, stripe_subscription_id, status, current_period_end, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.error('[billing] getBillingProfile error:', error.message);
    // Best-effort: serve stale cache rather than hard-failing a Pro check on a transient DB hiccup.
    return cached ? cached.profile : null;
  }
  profileCache.set(userId, { profile: data || null, expiresAt: Date.now() + PROFILE_CACHE_TTL_MS });
  return data || null;
}

function invalidateBillingProfileCache(userId) {
  if (userId) profileCache.delete(userId);
}

async function isProForUser(userId) {
  if (!userId) return false;
  return computeIsPro(await getBillingProfile(userId));
}

// ---- Subscription object -> billing_profiles (webhook path) ----

// current_period_end moved off the top-level Subscription object onto
// subscription items in this API version (verified against the installed
// stripe SDK's type defs — SubscriptionItems, not Subscriptions, declares it).
// This subscription has exactly one item (single recurring price), so the
// first item's period end is the subscription's period end.
function extractCurrentPeriodEnd(subscription) {
  const item = subscription?.items?.data?.[0];
  const epochSeconds = item?.current_period_end;
  return Number.isFinite(epochSeconds) ? new Date(epochSeconds * 1000).toISOString() : null;
}

async function resolveUserIdForSubscription(subscription, fallbackUserId) {
  if (subscription?.metadata?.user_id) return subscription.metadata.user_id;
  if (fallbackUserId) return fallbackUserId;
  const customerId = typeof subscription?.customer === 'string' ? subscription.customer : subscription?.customer?.id;
  if (!customerId) return null;
  const { data } = await supabase
    .from('billing_profiles')
    .select('user_id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  return data?.user_id || null;
}

/**
 * Upserts billing_profiles from an authoritative Stripe Subscription object —
 * the subscription object is always the source of truth (never infer state
 * from which event type fired). Idempotent and out-of-order-safe: eventCreated
 * (Unix seconds, from the webhook event envelope) is written into updated_at.
 * A write is applied only if eventCreated is strictly newer than the row's
 * current updated_at:
 *   - Replaying the exact same event: eventCreated === stored updated_at ->
 *     rejected as "stale" -> no write -> row state identical to before
 *     (already reflects that event from its first delivery). Idempotent.
 *   - A genuinely older, out-of-order event: rejected, row keeps the newer state.
 *   - A genuinely newer event: applied, updated_at advances.
 * Known limitation: event.created has 1-second resolution, so two distinct
 * events landing in the same second could race (second one rejected as
 * "stale" even though it's technically newer). Both are near-simultaneous
 * consistent snapshots, so this is a non-issue in practice.
 */
async function upsertBillingProfileFromSubscription({ subscription, eventCreated, fallbackUserId }) {
  const userId = await resolveUserIdForSubscription(subscription, fallbackUserId);
  if (!userId) {
    return { applied: false, reason: 'no_user_id' };
  }

  const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
  const eventTimestamp = new Date(eventCreated * 1000).toISOString();

  const { data: existing, error: fetchErr } = await supabase
    .from('billing_profiles')
    .select('updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    console.error('[billing] upsert pre-fetch error:', fetchErr.message);
    return { applied: false, reason: 'db_error', error: fetchErr.message, userId };
  }

  if (existing && new Date(existing.updated_at).getTime() >= new Date(eventTimestamp).getTime()) {
    return { applied: false, reason: 'stale_event', userId };
  }

  const row = {
    user_id: userId,
    stripe_customer_id: customerId || null,
    stripe_subscription_id: subscription.id,
    status: subscription.status,
    current_period_end: extractCurrentPeriodEnd(subscription),
    updated_at: eventTimestamp,
  };

  const { error } = await supabase.from('billing_profiles').upsert(row, { onConflict: 'user_id' });
  if (error) {
    console.error('[billing] upsert error:', error.message);
    return { applied: false, reason: 'db_error', error: error.message, userId };
  }

  invalidateBillingProfileCache(userId);
  return { applied: true, userId, status: row.status, currentPeriodEnd: row.current_period_end };
}

// Writes just the customer_id half of the row on first Stripe Customer creation
// (POST /billing/checkout), before any subscription exists. Never overwrites an
// existing status/subscription_id — those only ever come from the webhook path.
async function ensureBillingProfileCustomer({ userId, customerId }) {
  const { error } = await supabase
    .from('billing_profiles')
    .upsert(
      { user_id: userId, stripe_customer_id: customerId, updated_at: new Date().toISOString() },
      { onConflict: 'user_id', ignoreDuplicates: false }
    );
  // ON CONFLICT (user_id) DO UPDATE only SETs the columns present in this
  // payload (user_id, stripe_customer_id, updated_at) — status,
  // stripe_subscription_id, and current_period_end are left untouched if a
  // row already exists. Those fields are only ever written by the webhook path.
  if (error) {
    console.error('[billing] ensureBillingProfileCustomer error:', error.message);
  }
  invalidateBillingProfileCache(userId);
}

// ---- Free-tier server-authoritative quotas ----

const FREE_DAILY_SOLVE_LIMIT = 15;
const FREE_MONTHLY_SOLVE_LIMIT = 120;

// Free-tier daily solve count — shared by /solve (new gate, this brief) and
// /batch/solve is Pro-only so it never calls this. Counts solves rows in the
// last 24h for this identity (user_id if authenticated, else anon_session_id).
async function getDailyUsage(userId, anonSessionId) {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  let query = supabase.from('solves').select('id', { count: 'exact', head: true }).gte('created_at', cutoff);
  if (userId) query = query.eq('user_id', userId);
  else if (anonSessionId) query = query.eq('anon_session_id', anonSessionId);
  else return 0;
  const { count, error } = await query;
  if (error) {
    // Fail open (matches this project's "counting/observability failures never
    // block the user" convention — same as insertSolve's fire-and-forget DB
    // writes) but LOUDLY — a silent `count || 0` here previously masked a real
    // permission-denied error as "0 used" (caught during Phase 6b §5 testing).
    console.error('[billing] getDailyUsage query failed:', error.message);
    return 0;
  }
  return count || 0;
}

function startOfCurrentUtcMonth() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

// Free-tier monthly solve count — same counting pattern as getDailyUsage
// (query the solves table directly, since solves are already tracked there;
// no need to double-log to events), just with a calendar-month cutoff
// instead of a rolling 24h one.
async function getMonthlyUsage(userId, anonSessionId) {
  const cutoff = startOfCurrentUtcMonth();
  let query = supabase.from('solves').select('id', { count: 'exact', head: true }).gte('created_at', cutoff);
  if (userId) query = query.eq('user_id', userId);
  else if (anonSessionId) query = query.eq('anon_session_id', anonSessionId);
  else return 0;
  const { count, error } = await query;
  if (error) {
    console.error('[billing] getMonthlyUsage query failed:', error.message);
    return 0;
  }
  return count || 0;
}

// ---- Generic per-feature monthly taste meter ----
// Not CAS-specific. A future metered free-tier feature (e.g. a check
// diagnostic) registers a limit here and calls checkFeatureTaste /
// consumeFeatureTaste with its own featureKey — no changes to the meter
// itself. Usage is counted via a single generic event kind
// ('billing.feature_taste_used') with feature_key in the payload, rather
// than one event kind per feature — eventKinds.js's vocabulary is a fixed,
// pre-registered set, so a dynamic kind-per-feature isn't an option.
const FEATURE_LIMITS = {
  cas_taste: 3, // Advanced Verification / Cross-method audit, free tier
};

function getFeatureLimit(featureKey) {
  const limit = FEATURE_LIMITS[featureKey];
  if (!Number.isFinite(limit)) {
    throw new Error(`[billing] Unknown feature key: "${featureKey}". Register it in billing.js FEATURE_LIMITS.`);
  }
  return limit;
}

async function getMonthlyFeatureUsage(featureKey, userId, anonSessionId) {
  const cutoff = startOfCurrentUtcMonth();
  let query = supabase
    .from('events')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'billing.feature_taste_used')
    .contains('payload', { feature_key: featureKey })
    .gte('created_at', cutoff);
  if (userId) query = query.eq('user_id', userId);
  else if (anonSessionId) query = query.eq('session_id', anonSessionId);
  else return 0;
  const { count, error } = await query;
  if (error) {
    console.error('[billing] getMonthlyFeatureUsage query failed:', error.message);
    return 0;
  }
  return count || 0;
}

// Read-only: how many of this identity's monthly taste slots for featureKey
// remain. Does not consume anything — call consumeFeatureTaste separately
// once the caller has decided to actually use a slot.
async function checkFeatureTaste(featureKey, { userId, anonSessionId }) {
  const limit = getFeatureLimit(featureKey);
  const used = await getMonthlyFeatureUsage(featureKey, userId, anonSessionId);
  return { used, limit, remaining: Math.max(0, limit - used), exceeded: used >= limit };
}

// Fire-and-forget: records that a taste slot was spent. Call only after
// checkFeatureTaste confirmed a slot was available and the caller is
// actually proceeding with the metered action.
function consumeFeatureTaste({ featureKey, userId, anonSessionId, correlationId, buildVersion, extra }) {
  logEvent({
    kind: 'billing.feature_taste_used',
    severity: 'info',
    correlationId: correlationId || null,
    userId: userId || null,
    sessionId: anonSessionId || null,
    buildVersion: buildVersion || null,
    payload: { feature_key: featureKey, ...(extra || {}) },
    message: `Free-tier taste slot consumed: ${featureKey}`,
  });
}

// ---- First-solve CAS/audit auto-fire — once per identity, ever ----
// Reuses solves.verified_via as its own permanent marker: 'auto_cas' can only
// ever be written once per identity (see index.js /verify), so "has this
// identity already had their free auto-fire" and "mark it used" are the same
// column — no separate tracking table/column needed. Survives page reloads,
// unlike the previous page-session-scoped React state.
async function hasUsedAutoFire(userId, anonSessionId) {
  let query = supabase
    .from('solves')
    .select('id', { count: 'exact', head: true })
    .eq('verified_via', 'auto_cas');
  if (userId) query = query.eq('user_id', userId);
  else if (anonSessionId) query = query.eq('anon_session_id', anonSessionId);
  else return true; // no identity at all — never grant the freebie to an unidentifiable caller
  const { count, error } = await query;
  if (error) {
    // Opposite default from the usage counters above: fail CLOSED here (treat
    // as "already used"). A DB hiccup should never grant a second uncounted
    // free auto-fire — skipping the one-time demo once is the safer failure.
    console.error('[billing] hasUsedAutoFire query failed:', error.message);
    return true;
  }
  return (count || 0) > 0;
}

// ---- requirePro middleware ----
// Applied to every Pro-only surface (batch, and left ready for
// collections/export when they ship). Reads billing_profiles only —
// never a client-supplied claim. Attaches req.billingUser so downstream
// handlers don't need to re-decode the token.
async function requirePro(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const user = token ? await getUserFromToken(token) : null;

  if (!user) {
    return res.status(403).json({ error: 'This feature requires Ergo Pro.', reason: 'not_authenticated' });
  }

  const pro = await isProForUser(user.id);
  if (!pro) {
    return res.status(403).json({ error: 'This feature requires Ergo Pro.', reason: 'not_pro' });
  }

  req.billingUser = user;
  next();
}

module.exports = {
  PRO_STATUSES,
  CLOCK_SKEW_GRACE_MS,
  FREE_DAILY_SOLVE_LIMIT,
  FREE_MONTHLY_SOLVE_LIMIT,
  FEATURE_LIMITS,
  computeIsPro,
  getBillingProfile,
  invalidateBillingProfileCache,
  isProForUser,
  extractCurrentPeriodEnd,
  resolveUserIdForSubscription,
  upsertBillingProfileFromSubscription,
  ensureBillingProfileCustomer,
  getDailyUsage,
  getMonthlyUsage,
  getFeatureLimit,
  getMonthlyFeatureUsage,
  checkFeatureTaste,
  consumeFeatureTaste,
  hasUsedAutoFire,
  requirePro,
};
