// Acceptance criteria for PHASE_5A_BRIEF_08 — Persist Advanced Verification State
// Covers (a) applyAdvancedVerification's badge/cas/audit merge logic by requiring the
// real backend/artifact.js module directly (pure functions, no DB/env dependency), and
// (b) persistVerificationResult's ownership-gate branching, mirrored in-memory (no live
// DB — mirrors backend/supabase.js persistVerificationResult; keep in sync).
// Run: node scripts/verify/persistVerification.test.js

'use strict';

const { applyAdvancedVerification } = require('../../backend/artifact');

let pass = 0;
let fail = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    pass++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    fail++;
  }
}

function baseArtifact(mode) {
  return {
    id: 'artifact_1',
    mode,
    verification: {
      badge: 'checked',
      certainty: 'low',
      reason_code: 'VALIDATION_INCONCLUSIVE',
      method: null,
      meta: null,
      user_reason: 'Step-by-step proof shown. Independent symbolic verification available.',
    },
    cas: { verdict: null, wolfram_result: null, expression_checked: null, used: false },
    audit: { verdict: null, audit_answer: null, method: null, confidence: null, note: null, dimensional: null, used: false },
    cost_meta: { cas_used: false, audit_used: false },
  };
}

// ---- ACCEPTANCE CRITERION 1: math CAS confirmed upgrades badge to verified ----

console.log('\n[1] math CAS confirmed — badge upgrades to verified, certainty confirmed\n');

{
  const artifact = baseArtifact('math');
  const casResult = { verdict: 'confirmed', wolfram_result: '256', expression_checked: '2^8', used: true };
  const merged = applyAdvancedVerification(artifact, { casResult });

  assert(merged.verification.badge === 'verified', 'badge upgrades to verified');
  assert(merged.verification.certainty === 'confirmed', 'certainty upgrades to confirmed');
  assert(merged.verification.reason_code === null, 'reason_code cleared');
  assert(merged.verification.method === 'wolfram_cas', 'method set to wolfram_cas');
  assert(merged.verification.user_reason === 'Confirmed by Wolfram Alpha.', 'user_reason reflects confirmation');
  assert(merged.cas.verdict === 'confirmed' && merged.cas.used === true, 'cas field reflects confirmed verdict');
  assert(merged.cost_meta.cas_used === true, 'cost_meta.cas_used set');
}

// ---- ACCEPTANCE CRITERION 2: math CAS discrepancy downgrades badge ----

console.log('\n[2] math CAS discrepancy — badge downgrades to discrepancy_detected\n');

{
  const artifact = baseArtifact('math');
  const casResult = { verdict: 'discrepancy', wolfram_result: '255', expression_checked: '2^8', used: true };
  const merged = applyAdvancedVerification(artifact, { casResult });

  assert(merged.verification.badge === 'discrepancy_detected', 'badge downgrades to discrepancy_detected');
  assert(merged.verification.certainty === 'none', 'certainty set to none');
  assert(merged.verification.reason_code === 'VALIDATION_FAILED', 'reason_code set to VALIDATION_FAILED');
  assert(merged.verification.method === 'wolfram_cas', 'method set to wolfram_cas');
  assert(merged.cas.verdict === 'discrepancy', 'cas field reflects discrepancy verdict');
}

// ---- ACCEPTANCE CRITERION 3: math CAS unavailable leaves Tier 1 badge unchanged ----

console.log('\n[3] math CAS unavailable — Tier 1 badge/certainty/reason_code untouched\n');

{
  const artifact = baseArtifact('math');
  const casResult = { verdict: 'unavailable', wolfram_result: null, expression_checked: 'd/dx[x^2]', used: true };
  const merged = applyAdvancedVerification(artifact, { casResult });

  assert(merged.verification.badge === 'checked', 'badge unchanged (still checked)');
  assert(merged.verification.certainty === 'low', 'certainty unchanged');
  assert(merged.verification.reason_code === 'VALIDATION_INCONCLUSIVE', 'reason_code unchanged');
  assert(merged.cas.verdict === 'unavailable' && merged.cas.used === true, 'cas field still records the attempt');
}

// ---- ACCEPTANCE CRITERION 4: physics audit sets checked + cross_method_audit ----

console.log('\n[4] physics audit — badge set to checked, method cross_method_audit, user_reason reflects agreement\n');

{
  const artifact = baseArtifact('physics');
  const auditResultAgree = { agrees: true, audit_answer: '9.8 m/s^2', method: 'energy_conservation', confidence: 'high', note: null, dimensional: { units_present: true, units_consistent: true }, used: true };
  const mergedAgree = applyAdvancedVerification(artifact, { auditResult: auditResultAgree });

  assert(mergedAgree.verification.badge === 'checked', 'badge set to checked on agreement');
  assert(mergedAgree.verification.method === 'cross_method_audit', 'method set to cross_method_audit');
  assert(mergedAgree.verification.user_reason === 'Audited via alternative method — results consistent.', 'user_reason reflects agreement');
  assert(mergedAgree.audit.verdict === 'consistent', 'audit.verdict set to consistent');

  const auditResultDisagree = { ...auditResultAgree, agrees: false };
  const mergedDisagree = applyAdvancedVerification(artifact, { auditResult: auditResultDisagree });
  assert(mergedDisagree.verification.user_reason === 'Alternative method returned a different result — review recommended.', 'user_reason reflects disagreement');
  assert(mergedDisagree.audit.verdict === 'inconsistent', 'audit.verdict set to inconsistent');
}

// ---- ACCEPTANCE CRITERION 5: null artifact / no-op result pass through safely ----

console.log('\n[5] null artifact and no-result calls pass through safely\n');

{
  assert(applyAdvancedVerification(null, { casResult: { verdict: 'confirmed', used: true } }) === null, 'null artifact returns null unchanged');

  const artifact = baseArtifact('math');
  const merged = applyAdvancedVerification(artifact, {});
  assert(merged.verification.badge === 'checked', 'no casResult/auditResult leaves badge unchanged');
  assert(merged.cas.used === false && merged.audit.used === false, 'existing cas/audit fields preserved when no new result provided');
}

// ---- ACCEPTANCE CRITERION 6: persistVerificationResult ownership gate (mirrored) ----

console.log('\n[6] persistVerificationResult ownership gate — persisted vs owner_mismatch vs not_found (mirrored)\n');

// Mirrors backend/supabase.js persistVerificationResult's ownership check.
// row: { id, user_id, anon_session_id } | null
function checkOwnership(row, userId, anonSessionId) {
  if (!row) return { persisted: false, reason: 'not_found' };
  const ownerOk = userId
    ? row.user_id === userId
    : row.anon_session_id === anonSessionId;
  if (!ownerOk) return { persisted: false, reason: 'owner_mismatch' };
  return { persisted: true };
}

{
  const ownedByUser = { id: 'solve_1', user_id: 'user_a', anon_session_id: null };
  assert(checkOwnership(ownedByUser, 'user_a', null).persisted === true, 'authenticated owner match persists');
  assert(checkOwnership(ownedByUser, 'user_b', null).reason === 'owner_mismatch', 'authenticated owner mismatch skips persistence');

  const ownedByAnon = { id: 'solve_2', user_id: null, anon_session_id: 'anon_123' };
  assert(checkOwnership(ownedByAnon, null, 'anon_123').persisted === true, 'anon owner match persists');
  assert(checkOwnership(ownedByAnon, null, 'anon_999').reason === 'owner_mismatch', 'anon owner mismatch skips persistence');

  assert(checkOwnership(null, 'user_a', null).reason === 'not_found', 'missing row skips persistence');
}

// ---- Summary ----

console.log(`\nResults: ${pass} passed, ${fail} failed\n`);
if (fail > 0) process.exit(1);
