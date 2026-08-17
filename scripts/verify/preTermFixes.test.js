// Acceptance criteria for BRIEF_preterm_bug_pass.md — Auto-Fire Grey-Out,
// View Graph, Proof Panel Triage.
//
// Part A requires the real backend/artifact.js module directly (pure
// function, no DB/env dependency) — the graphable-guard fix under test.
// Parts B and C mirror frontend/src/app/page.tsx logic inline (TS, not
// directly requireable from plain Node) — keep in sync with the real
// implementation per the existing convention (see newSession.test.js,
// rehydrateVerification.test.js).
// Run: node scripts/verify/preTermFixes.test.js

'use strict';

const fs = require('fs');
const path = require('path');
const { buildProblemArtifact } = require('../../backend/artifact');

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

function baseArgs(overrides = {}) {
  return {
    question: 'test question',
    mode: 'math',
    buildVersion: 'v5.1.1-preterm-fixes',
    normalized: { kind: 'equation', payload: {}, reason: null },
    answer: 'answer text',
    structuredSolution: {
      final_answer_latex: 'x = 2',
      sections: [{ title: 'Step', explanation: 'e', summary_latex: 'x=2', step_kind: 'evaluation' }],
      overview: '',
      graphable: false,
      graph_expression: '',
    },
    verification: { status: 'unavailable' },
    ...overrides,
  };
}

// ---- ITEM 2: View graph — artifact.js graphable-guard fixes ----

console.log('\n[Item 2] Backend graphable guard — narrowed derivative check + system guard\n');

{
  // Regression target: circle equation is explicitly a graphable example in
  // the system prompt ("x^2+y^2=25") but was previously killed by the old
  // over-broad guard (any equation with both x and y not starting with "y=").
  const artifact = buildProblemArtifact(baseArgs({
    normalized: { kind: 'equation', payload: {}, reason: null },
    structuredSolution: {
      final_answer_latex: 'x^2+y^2=25',
      sections: [{ title: 'Step', explanation: 'e', summary_latex: 'x^2+y^2=25' }],
      overview: '',
      graphable: true,
      graph_expression: 'x^2+y^2=25',
    },
  }));
  assert(artifact.graph.graphable === true, 'circle equation (x^2+y^2=25) stays graphable');
  assert(artifact.graph.expression === 'x^2+y^2=25', 'circle expression passed through unchanged');
}

{
  // Genuine unresolved-derivative notation must still be rejected.
  const artifact = buildProblemArtifact(baseArgs({
    structuredSolution: {
      final_answer_latex: 'dy/dx = -x/y',
      sections: [{ title: 'Step', explanation: 'e', summary_latex: 'dy/dx=-x/y' }],
      overview: '',
      graphable: true,
      graph_expression: 'dy/dx=-x/y',
    },
  }));
  assert(artifact.graph.graphable === false, 'dy/dx notation forced non-graphable');
  assert(artifact.graph.expression === '', 'dy/dx expression cleared');
}

{
  // Prime notation is another unresolved-derivative signal.
  const artifact = buildProblemArtifact(baseArgs({
    structuredSolution: {
      final_answer_latex: "y' = 2x",
      sections: [{ title: 'Step', explanation: 'e', summary_latex: "y'=2x" }],
      overview: '',
      graphable: true,
      graph_expression: "y'=2x",
    },
  }));
  assert(artifact.graph.graphable === false, "prime notation (y') forced non-graphable");
}

{
  // A system's answer is a discrete point, not a single plottable curve —
  // reject regardless of what the model returned for graphable, since the
  // schema carries only one expression string.
  const artifact = buildProblemArtifact(baseArgs({
    normalized: { kind: 'system', payload: {}, reason: null },
    structuredSolution: {
      final_answer_latex: 'x=2, y=3',
      sections: [{ title: 'Step', explanation: 'e', summary_latex: 'x=2, y=3' }],
      overview: '',
      graphable: true,
      graph_expression: 'x=2, y=3',
    },
  }));
  assert(artifact.graph.graphable === false, 'system kind forced non-graphable');
  assert(artifact.graph.expression === '', 'system expression cleared');
}

{
  // Regression: a plain explicit function is unaffected by either guard.
  const artifact = buildProblemArtifact(baseArgs({
    structuredSolution: {
      final_answer_latex: 'y=x^2-5x+6',
      sections: [{ title: 'Step', explanation: 'e', summary_latex: 'y=x^2-5x+6' }],
      overview: '',
      graphable: true,
      graph_expression: 'y=x^2-5x+6',
    },
  }));
  assert(artifact.graph.graphable === true, 'explicit y=f(x) regression — still graphable');
  assert(artifact.graph.expression === 'y=x^2-5x+6', 'explicit y=f(x) expression unchanged');
}

// ---- ITEM 1: auto-fire button grey-out state convergence ----
// Static source checks against frontend/src/app/page.tsx — the real fix is
// two boolean-flag sets at specific call sites; a source-pattern assertion
// pins the wiring cheaply without duplicating a TSX/React harness.

console.log('\n[Item 1] Auto-fire button state convergence — source wiring checks\n');

{
  const pageSrc = fs.readFileSync(
    path.resolve(__dirname, '../../frontend/src/app/page.tsx'),
    'utf8'
  );

  const autoFireBlockMatch = pageSrc.match(
    /if \(res\.data\.should_auto_fire_verification[\s\S]{0,800}?startWedgeSequence\(\)\);/
  );
  assert(!!autoFireBlockMatch, 'auto-fire branch located in doSolve');
  const autoFireBlock = autoFireBlockMatch ? autoFireBlockMatch[0] : '';
  assert(
    /setAdvancedVerifFired\(true\)/.test(autoFireBlock),
    'auto-fire branch sets advancedVerifFired(true) — converges with the manual path'
  );
  assert(
    /setAdvancedVerifLoading\(true\)/.test(autoFireBlock),
    'auto-fire branch sets advancedVerifLoading(true) — converges with the manual path'
  );

  const finallyMatch = pageSrc.match(
    /\}\)\.finally\(\(\) => \{\s*setAdvancedVerifLoading\(false\);/
  );
  assert(!!finallyMatch, 'auto-fire .finally() resets advancedVerifLoading(false) after the /verify call settles');

  const clearWorkspaceMatch = pageSrc.match(
    /const clearWorkspace = useCallback\(\(\) => \{[\s\S]*?\}, \[\]\);/
  );
  assert(!!clearWorkspaceMatch, 'clearWorkspace located');
  const clearWorkspaceBody = clearWorkspaceMatch ? clearWorkspaceMatch[0] : '';
  assert(
    /setAdvancedVerifFired\(false\)/.test(clearWorkspaceBody),
    'clearWorkspace resets advancedVerifFired(false) — fresh artifact (history load, new session) starts with an active button'
  );
  assert(
    /setAdvancedVerifLoading\(false\)/.test(clearWorkspaceBody),
    'clearWorkspace resets advancedVerifLoading(false)'
  );
}

// ---- ITEM 3: Proof details panel — formatValue / formatMethodLabel ----

console.log('\n[Item 3] Proof panel value formatting — legibility fixes\n');

// Mirror of formatValue/formatMethodLabel in page.tsx — keep in sync.
function formatMethodLabel(method) {
  if (!method || typeof method !== 'string') return 'Verification';
  return method
    .replace(/-/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatValue(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    if (Math.abs(value) >= 1000 || Math.abs(value) < 0.001) {
      return value.toExponential(2);
    }
    return Number(value.toFixed(6)).toString();
  }
  if (Array.isArray(value)) {
    return value.map(formatValue).join(', ');
  }
  if (typeof value === 'object' && value !== null) {
    const objEntries = Object.entries(value);
    if (objEntries.length > 0 && objEntries.every(([, v]) => typeof v !== 'object' || v === null)) {
      return objEntries.map(([k, v]) => `${k} = ${formatValue(v)}`).join(', ');
    }
    try {
      return JSON.stringify(value);
    } catch {
      return '[object]';
    }
  }
  return String(value);
}

{
  assert(
    formatValue({ x: 2.5, y: -3.333333333 }) === 'x = 2.5, y = -3.333333',
    'flat scope object renders as readable "k = v" pairs, not raw JSON'
  );
  assert(
    !formatValue({ x: 2.5, y: -3.333333333 }).includes('{'),
    'no raw JSON braces/quotes leak into a flat scope value'
  );
  assert(
    formatValue([1e-10, 2e-11]) === '1.00e-10, 2.00e-11',
    'residual array regression — array formatting unchanged'
  );
  assert(formatMethodLabel(undefined) === 'Verification', 'formatMethodLabel guards undefined');
  assert(formatMethodLabel(null) === 'Verification', 'formatMethodLabel guards null');
  assert(formatMethodLabel(123) === 'Verification', 'formatMethodLabel guards non-string (defends historical/malformed data)');
  assert(formatMethodLabel('system-substitution') === 'System Substitution', 'formatMethodLabel regression — label casing unchanged');
}

{
  const pageSrc = fs.readFileSync(
    path.resolve(__dirname, '../../frontend/src/app/page.tsx'),
    'utf8'
  );
  assert(
    pageSrc.includes('${jetbrainsMono.className} mt-1 break-words text-sm leading-6 text-zinc-200'),
    'proof detail value container wraps long unbroken diagnostic strings instead of overflowing'
  );
}

// ---- ITEM 2 FOLLOW-UP: Desmos setExpression LaTeX escaping (real rendering bug) ----
// Live-confirmed against the actual Desmos API (not simulated): setExpression
// treats a bare function name like "cos(2x)" as implicit multiplication of
// separate single-letter variables (c*o*s*(2x)) and reports isError:true,
// "Too many variables. Try defining 'c', 'o' or 's'." — nothing renders.
// Named functions need a LaTeX backslash; sqrt specifically needs brace
// syntax (\sqrt{x}), not \sqrt(x) (a different parse error). This mirrors
// toDesmosLatex() in page.tsx — keep in sync.

console.log('\n[Item 2 follow-up] toDesmosLatex — Desmos setExpression syntax fix\n');

const DESMOS_LATEX_FUNCTIONS = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'ln', 'log', 'exp', 'arcsin', 'arccos', 'arctan'];
function toDesmosLatex(expr) {
  if (!expr) return expr;
  let out = expr;
  for (const fn of DESMOS_LATEX_FUNCTIONS) {
    out = out.replace(new RegExp(`(?<!\\\\)\\b${fn}\\(`, 'g'), `\\${fn}(`);
  }
  out = out.replace(/(?<!\\)\bsqrt\(([^()]*)\)/g, '\\sqrt{$1}');
  out = out.replace(/\\sqrt\(([^()]*)\)/g, '\\sqrt{$1}');
  return out;
}

{
  // Each of these was independently confirmed against the live Desmos API
  // (calc.expressionAnalysis) in this brief's investigation — see chat.
  assert(toDesmosLatex('y=cos(2x)') === 'y=\\cos(2x)', 'bare cos() gets backslash-escaped (the real bug — live-confirmed it silently fails to render otherwise)');
  assert(toDesmosLatex('y=sin(x)') === 'y=\\sin(x)', 'bare sin() gets backslash-escaped');
  assert(toDesmosLatex('y=ln(x)') === 'y=\\ln(x)', 'bare ln() gets backslash-escaped');
  assert(toDesmosLatex('y=sqrt(x^2+1)') === 'y=\\sqrt{x^2+1}', 'sqrt() converts to brace syntax, not \\sqrt(...)  (live-confirmed \\sqrt(x) is ALSO a parse error, distinct from bare sqrt(x))');
  assert(toDesmosLatex('y=x^2-5x+6') === 'y=x^2-5x+6', 'pure algebra (no named functions) passes through unchanged — regression');
  assert(toDesmosLatex('x^2+y^2=25') === 'x^2+y^2=25', 'implicit conic unaffected — regression');
  assert(toDesmosLatex('y=2\\sin(x)') === 'y=2\\sin(x)', 'already-escaped input is not double-escaped (idempotent)');
  assert(toDesmosLatex('y=sin(x)*cos(x)') === 'y=\\sin(x)*\\cos(x)', 'multiple bare functions in one expression all get escaped');
}

{
  const pageSrc = fs.readFileSync(
    path.resolve(__dirname, '../../frontend/src/app/page.tsx'),
    'utf8'
  );
  assert(
    pageSrc.includes("instance.setExpression({ id: 'graph1', latex: toDesmosLatex(expression) });"),
    'setExpression call site routes through toDesmosLatex — the actual live rendering path, not just the helper existing unused'
  );
  assert(
    pageSrc.includes('expression: toDesmosLatex(artifact.graph.expression)'),
    '"Open in Desmos" external link uses the same conversion — sibling code path, same bug class'
  );
}

// ---- ITEM 3 FOLLOW-UP: Proof panel CAS/audit data surfacing (real bug) ----
// Live-confirmed against the running app + a direct /verify call: once CAS
// runs, artifact.verification.meta stays null (Tier 1 never ran for this
// problem type) while artifact.cas/artifact.audit hold real diagnostic data
// (wolfram_result, expression_checked, audit_answer, confidence, etc.) that
// getVerificationDetails() never read. Mirrors the extended function in
// page.tsx — keep in sync.

console.log('\n[Item 3 follow-up] Proof panel surfaces CAS/audit data\n');

function formatMethodLabelMirror(method) {
  if (!method || typeof method !== 'string') return 'Verification';
  return method.replace(/-/g, ' ').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getVerificationDetailsMirror(artifact) {
  if (!artifact) return [];
  const meta = artifact.verification.meta || {};
  const entries = [];
  entries.push({ label: 'Method', value: formatMethodLabelMirror(artifact.verification.method) });
  if (typeof meta.type === 'string') entries.push({ label: 'Check type', value: formatMethodLabelMirror(meta.type) });
  if (artifact.cas?.used) {
    entries.push({ label: 'CAS verdict', value: formatMethodLabelMirror(artifact.cas.verdict) });
    if (artifact.cas.expression_checked) entries.push({ label: 'Expression checked', value: artifact.cas.expression_checked });
    if (artifact.cas.wolfram_result) entries.push({ label: 'Wolfram result', value: artifact.cas.wolfram_result });
  }
  if (artifact.audit?.used) {
    entries.push({ label: 'Audit verdict', value: formatMethodLabelMirror(artifact.audit.verdict) });
    if (artifact.audit.audit_answer) entries.push({ label: 'Audited answer', value: artifact.audit.audit_answer });
    if (artifact.audit.method) entries.push({ label: 'Audit method', value: formatMethodLabelMirror(artifact.audit.method) });
    if (artifact.audit.confidence) entries.push({ label: 'Confidence', value: formatMethodLabelMirror(artifact.audit.confidence) });
  }
  return entries;
}

{
  // Real payload shape captured live via a direct /verify call during this
  // brief's investigation (differentiate x^3 * ln(x) — see chat transcript).
  const artifact = {
    verification: { badge: 'verified', certainty: 'confirmed', reason_code: null, method: 'wolfram_cas', meta: null, user_reason: 'Confirmed by Wolfram Alpha.' },
    cas: { verdict: 'confirmed', wolfram_result: 'd/dx(x^3 log(x)) = x^2 (3 log(x) + 1)', expression_checked: 'd/dx[x^3 * ln(x)]', used: true },
    audit: { verdict: null, audit_answer: null, method: null, confidence: null, note: null, dimensional: null, used: false },
  };
  const details = getVerificationDetailsMirror(artifact);
  const labels = details.map(d => d.label);
  assert(details.length === 4, 'CAS-verified solve now surfaces 4 rows, not just "Method" (was the reported bug — live-confirmed)');
  assert(labels.includes('CAS verdict') && labels.includes('Expression checked') && labels.includes('Wolfram result'), 'all three CAS-sourced fields present');
  assert(details.find(d => d.label === 'Wolfram result').value === 'd/dx(x^3 log(x)) = x^2 (3 log(x) + 1)', 'Wolfram result value is the real diagnostic string, not a placeholder');

  const unverifiedArtifact = { verification: { badge: 'checked', certainty: 'low', reason_code: null, method: null, meta: null, user_reason: '' }, cas: { verdict: null, wolfram_result: null, expression_checked: null, used: false }, audit: { verdict: null, audit_answer: null, method: null, confidence: null, note: null, dimensional: null, used: false } };
  assert(getVerificationDetailsMirror(unverifiedArtifact).length === 1, 'regression — no CAS/audit ran: still just the Method row, no phantom entries');
}

{
  const pageSrc = fs.readFileSync(
    path.resolve(__dirname, '../../frontend/src/app/page.tsx'),
    'utf8'
  );
  assert(
    pageSrc.includes('getVerificationDetails(advancedVerifResult ?? artifact)'),
    'call site uses live-result-first precedence — a just-completed CAS run (this session, before reload) reaches the panel, not only a persisted/reloaded artifact'
  );
  assert(
    pageSrc.includes("entries.push({ label: 'CAS verdict'"),
    'getVerificationDetails reads artifact.cas fields'
  );
  assert(
    pageSrc.includes("entries.push({ label: 'Audit verdict'"),
    'getVerificationDetails reads artifact.audit fields (physics cross-method audit)'
  );
}

// ---- ITEM 3: graphable calibration — investigation only, no fix ----
// Confirms (does not change) that the artifact.js guards never turn a
// model-supplied graphable:false into true, and are therefore not the cause
// of limits/integrals/derivatives never showing "View graph" — that ceiling
// is set entirely by the model/prompt layer, which returns graphable:false
// with an empty expression for these classes before any guard runs. See
// chat report for the full investigation (6 real /solve calls).

console.log('\n[Item 3 — calibration] Guards never manufacture graphable:true\n');

{
  const artifact = buildProblemArtifact({
    question: 'q', mode: 'math', buildVersion: 'test',
    normalized: { kind: 'expression', payload: {}, reason: null },
    answer: 'a',
    structuredSolution: {
      final_answer_latex: '4',
      sections: [{ title: 't', explanation: 'e', summary_latex: '4' }],
      overview: '', graphable: false, graph_expression: '',
    },
    verification: { status: 'unavailable' },
  });
  assert(artifact.graph.graphable === false, 'model-level graphable:false (e.g. a limit\'s numeric answer) passes through unchanged — no guard involved');
}

// ---- Summary ----

console.log(`\n[preTermFixes] ${pass} passed, ${fail} failed\n`);
if (fail > 0) process.exit(1);
