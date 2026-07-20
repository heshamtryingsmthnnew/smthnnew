// API-level smoke checks for a running backend instance (Phase 6a §5).
// NOT wired into scripts/verify/run.js — that suite is pure/offline and must
// pass with no server running. This script needs a live backend.
//
// Usage:
//   node scripts/verify/apiSmoke.test.js                              (defaults to http://localhost:5000)
//   BASE_URL=https://ergo-backend-production.up.railway.app node scripts/verify/apiSmoke.test.js
//
// Covers the non-UX-bound items from Phase 6a §5 (health, CORS, events
// hardening). Solve/verify/Supabase-dependent checks are exercised manually
// against a live URL and reported in the Phase 6a session log — they involve
// a real LLM call and real cost per run, so they are not looped into a
// script that might run repeatedly/in CI.

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

let passed = 0;
let failed = 0;

function check(label, condition) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.log(`  ✗ ${label}`);
    failed++;
  }
}

async function main() {
  console.log(`\n[apiSmoke] Target: ${BASE_URL}\n`);

  // 1. /health
  {
    const res = await fetch(`${BASE_URL}/health`);
    const body = await res.json().catch(() => ({}));
    console.log('[1] GET /health');
    check('returns 200', res.status === 200);
    check('status field is "ok"', body.status === 'ok');
    check('build_version present', typeof body.build_version === 'string' && body.build_version.length > 0);
    check('timestamp present', typeof body.timestamp === 'string' && !Number.isNaN(Date.parse(body.timestamp)));
  }

  // 2. CORS — disallowed origin gets no Access-Control-Allow-Origin header
  {
    const res = await fetch(`${BASE_URL}/health`, { headers: { Origin: 'https://evil.example.com' } });
    console.log('\n[2] CORS — disallowed origin');
    check('no Access-Control-Allow-Origin header for a disallowed origin', !res.headers.get('access-control-allow-origin'));
  }

  // 3. POST /events — allowlist rejects a backend-only kind
  {
    const res = await fetch(`${BASE_URL}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': 'anon_apismoke_events' },
      body: JSON.stringify({ kind: 'solve.exception', severity: 'error', message: 'should be rejected' }),
    });
    console.log('\n[3] POST /events — non-allowlisted kind');
    check('returns 400', res.status === 400);
  }

  // 4. POST /events — oversized payload rejected
  {
    const bigPayload = { blob: 'x'.repeat(9000) };
    const res = await fetch(`${BASE_URL}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': 'anon_apismoke_events' },
      body: JSON.stringify({ kind: 'frontend.katex_render_fail', severity: 'info', payload: bigPayload }),
    });
    console.log('\n[4] POST /events — oversized payload (>8KB)');
    check('returns 413', res.status === 413);
  }

  // 5. POST /events — spoofed identity in body is ignored (accepted, 200 — the
  // point is the server doesn't reject or crash on it; the header value is
  // what actually gets stored, which cannot be asserted from an HTTP response
  // alone without reading the DB — see the Phase 6a session log for that proof).
  {
    const res = await fetch(`${BASE_URL}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': 'anon_apismoke_real_header' },
      body: JSON.stringify({
        kind: 'session.loaded_without_new_solve',
        severity: 'info',
        session_id: 'SPOOFED_should_be_ignored',
        user_id: 'spoofed-admin-uuid',
      }),
    });
    console.log('\n[5] POST /events — spoofed body identity does not break the request');
    check('returns 200 (server-derived identity used, not the spoofed body)', res.status === 200);
  }

  console.log(`\n[apiSmoke] ${passed} passed, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[apiSmoke] Fatal error:', err.message);
  process.exit(1);
});
