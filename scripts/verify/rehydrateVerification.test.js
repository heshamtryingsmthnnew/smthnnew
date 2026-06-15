// Acceptance criteria for PHASE_5A_BRIEF_08_1 — Rehydrate Verified State on Reload
// Mirrors the splitKind derivation in frontend/src/app/page.tsx (advancedVerifResult ?? artifact,
// with mode-aware cas/audit verdict mapping and advancedVerifLoading short-circuit). Pure function,
// no DOM/React dependency — keep in sync with the real implementation.
// Run: node scripts/verify/rehydrateVerification.test.js

'use strict';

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

// Mirror of the splitKind IIFE in page.tsx.
function computeSplitKind({ advancedVerifResult, artifact, advancedVerifLoading }) {
  if (advancedVerifLoading) return null;
  const source = advancedVerifResult ?? artifact ?? null;
  if (!source) return null;
  if (artifact?.mode === 'math') {
    const v = source.cas?.verdict;
    if (v === 'discrepancy') return 'discrepancy';
    if (v === 'confirmed') return 'confirmed';
  }
  if (artifact?.mode === 'physics') {
    const v = source.audit?.verdict;
    if (v === 'inconsistent') return 'discrepancy';
    if (v === 'consistent') return 'confirmed';
  }
  return null;
}

// ---- ACCEPTANCE CRITERION 6: splitKind precedence + fallback ----

console.log('\n[1] persisted artifact (cas.verdict=confirmed), no live state -> confirmed (reload case)\n');

{
  const artifact = { mode: 'math', cas: { verdict: 'confirmed' } };
  const result = computeSplitKind({ advancedVerifResult: null, artifact, advancedVerifLoading: false });
  assert(result === 'confirmed', 'reloaded confirmed artifact renders the split');
}

console.log('\n[2] live state (discrepancy) overrides persisted artifact (confirmed) -> discrepancy (precedence)\n');

{
  const artifact = { mode: 'math', cas: { verdict: 'confirmed' } };
  const advancedVerifResult = { mode: 'math', cas: { verdict: 'discrepancy' } };
  const result = computeSplitKind({ advancedVerifResult, artifact, advancedVerifLoading: false });
  assert(result === 'discrepancy', 'live result takes precedence over stale persisted artifact');
}

console.log('\n[3] neither live state nor artifact cas/audit verdict -> null\n');

{
  const artifact = { mode: 'math', cas: { verdict: null } };
  const result = computeSplitKind({ advancedVerifResult: null, artifact, advancedVerifLoading: false });
  assert(result === null, 'no verdict anywhere returns null');
}

console.log('\n[4] checked solve with no advanced verification -> null (no split, regression)\n');

{
  const artifact = { mode: 'math', cas: { verdict: null, used: false }, verification: { badge: 'checked' } };
  const result = computeSplitKind({ advancedVerifResult: null, artifact, advancedVerifLoading: false });
  assert(result === null, 'checked badge with unused cas renders no split');
}

console.log('\n[5] persisted artifact (cas.verdict=discrepancy), no live state -> discrepancy (reload case)\n');

{
  const artifact = { mode: 'math', cas: { verdict: 'discrepancy' } };
  const result = computeSplitKind({ advancedVerifResult: null, artifact, advancedVerifLoading: false });
  assert(result === 'discrepancy', 'reloaded discrepancy artifact renders the amber split');
}

console.log('\n[6] physics: persisted artifact audit.verdict=consistent/inconsistent -> confirmed/discrepancy\n');

{
  const consistentArtifact = { mode: 'physics', audit: { verdict: 'consistent' } };
  assert(
    computeSplitKind({ advancedVerifResult: null, artifact: consistentArtifact, advancedVerifLoading: false }) === 'confirmed',
    'physics consistent audit verdict reloads as confirmed split'
  );

  const inconsistentArtifact = { mode: 'physics', audit: { verdict: 'inconsistent' } };
  assert(
    computeSplitKind({ advancedVerifResult: null, artifact: inconsistentArtifact, advancedVerifLoading: false }) === 'discrepancy',
    'physics inconsistent audit verdict reloads as discrepancy split'
  );
}

console.log('\n[7] advancedVerifLoading short-circuits to null regardless of artifact state\n');

{
  const artifact = { mode: 'math', cas: { verdict: 'confirmed' } };
  const result = computeSplitKind({ advancedVerifResult: null, artifact, advancedVerifLoading: true });
  assert(result === null, 'loading state suppresses the split even with a persisted verdict');
}

// ---- Summary ----

console.log(`\nResults: ${pass} passed, ${fail} failed\n`);
if (fail > 0) process.exit(1);
