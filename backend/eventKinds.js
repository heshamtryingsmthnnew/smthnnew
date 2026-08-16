// Event kinds vocabulary.
// Adding a kind: update this object AND document the addition in CLAUDE.md Section 17.
// Removing a kind: confirm no call sites remain, then remove from this object and CLAUDE.md.

const EVENT_KINDS = Object.freeze({
  // Solve path
  'solve.success':              'Solve completed successfully (sampled — solves table is primary record)',
  'solve.model_parse_fail':     'Model returned non-JSON or missing required fields',
  'solve.verify_fail':          'Verifier threw or returned verification_error',
  'solve.exception':            'Uncaught exception in /solve handler',

  // Verify path
  'verify.cas_timeout':         'Wolfram API exceeded timeout',
  'verify.cas_skipped':         'CAS skipped (null wolfram_query or non-CAS-eligible kind)',
  'verify.compare_unavailable': 'compareWithWolfram returned unavailable (both numeric and model tiers fell through)',
  'audit.parse_fail':           'Physics audit returned unparseable output',
  'verify.persist_skipped':     'Advanced verification result not persisted — solve_id owner mismatch or row not found',

  // Extract path
  'extract.no_problems_found':  'Vision returned empty array',
  'extract.unsupported_mimetype': 'File rejected by mimetype filter',
  'extract.exception':          'Uncaught exception in /extract-problem',

  // Batch path
  'batch.problem_failed':       'Individual problem failed in batch processing',
  'batch.extract_failed':       'Batch extraction failed (parse or model error)',

  // Auth + history
  'auth.merge_failed':          'Anonymous session merge into authenticated user failed',
  'history.revalidation_failed': 'Lazy Tier 1 revalidation threw',

  // Session (Phase 5a — registered now, call sites added in Brief #3)
  'session.renamed':                  'User renamed a session (source -> renamed). Measures auto-name accuracy.',
  'session.loaded_without_new_solve': 'User opened an old session but fired no new solve. Browsing vs continuing — OPEN QUESTION 2 signal.',
  'session.cross_kind_first_problem': 'Session first problem_kind differs from the dominant kind. Workflow-mix signal.',
  'session.cluster_boundary':         'New solve created a new session because the prior solve fell outside SESSION_CLUSTER_HOURS. Measures whether 4h is the binding threshold.',
  'session.reopened':                 'User deliberately reopened (activated) a session via POST /sessions/:id/access. Bumps last_accessed_at — the recency-sidebar engagement signal.',

  // Frontend (registered now, instrumented in a future commit)
  'frontend.katex_render_fail': 'KaTeXBoundary tripped — invalid LaTeX rendered',
  'frontend.desmos_init_fail':  'Desmos calculator failed to initialize',
  'frontend.sse_stream_break':  'Batch solve SSE stream disconnected unexpectedly',

  // Billing (Phase 6b — Stripe)
  'billing.checkout_created':   'Checkout Session created for a user (POST /billing/checkout)',
  'billing.portal_created':     'Customer Portal session created (POST /billing/portal)',
  'billing.subscription_synced': 'Webhook upserted billing_profiles from an authoritative Stripe subscription object',
  'billing.webhook_rejected':   'Webhook event rejected: bad signature, or stale/out-of-order event (idempotency)',
  'billing.webhook_exception':  'Uncaught exception while processing a handled webhook event (500 returned so Stripe retries)',
  'billing.feature_taste_used': 'Free-tier user consumed a monthly taste slot for a metered feature (payload.feature_key identifies which — see billing.js FEATURE_LIMITS)',
  'billing.quota_daily_reached': 'Free-tier user hit the 15-solves/day server-side quota',
  'billing.quota_monthly_reached': 'Free-tier user hit the 120-solves/month server-side quota',
});

// Kinds a client is allowed to submit via POST /events. Every other kind is
// backend-derived (solve/verify/extract/batch/auth internals) and must never
// be accepted from a request body — accepting one from the client would let
// it spoof a server-side signal. Extend this list only for kinds that are
// genuinely observed client-side.
const FRONTEND_EMITTABLE_KINDS = Object.freeze([
  'session.loaded_without_new_solve',
  'frontend.katex_render_fail',
  'frontend.desmos_init_fail',
  'frontend.sse_stream_break',
]);

const SEVERITIES = Object.freeze(['info', 'warn', 'error']);

function assertValidKind(kind) {
  if (!EVENT_KINDS[kind]) {
    throw new Error(
      `[eventLog] Unknown event kind: "${kind}". ` +
      `Add it to backend/eventKinds.js or use an existing kind. ` +
      `See CLAUDE.md Section 17 for the vocabulary.`
    );
  }
}

function assertValidSeverity(severity) {
  if (!SEVERITIES.includes(severity)) {
    throw new Error(
      `[eventLog] Invalid severity: "${severity}". ` +
      `Must be one of: ${SEVERITIES.join(', ')}.`
    );
  }
}

module.exports = { EVENT_KINDS, FRONTEND_EMITTABLE_KINDS, SEVERITIES, assertValidKind, assertValidSeverity };
