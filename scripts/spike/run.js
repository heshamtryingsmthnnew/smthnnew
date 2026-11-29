// Check feasibility spike — runner.
//   node scripts/spike/run.js
// Step A: fixture self-test (no model calls; stops on any failure).
// Step B: 3 runs × 15 fixtures through segment() + the deterministic checker.
// Step C: score → REPORT.md (+ results.json with every raw model output).
//
// Ground truth (first_wrong_step, error_claim, final_claim) is read ONLY by
// the self-test and the scorer below. segment() is called with exactly
// (fixture.problem, fixture.working.join('\n')) — see runFixture().

'use strict';

const fs = require('fs');
const path = require('path');
const { check, SINGLE_VAR_POINTS, MULTI_VAR_SEED } = require('./claims');

const FIXTURES = require('./fixtures.json');
const RUNS = 3;
const CONCURRENCY = 5;
const REPORT_PATH = path.join(__dirname, 'REPORT.md');
const RESULTS_PATH = path.join(__dirname, 'results.json');
const STEP_KINDS = ['transformation', 'derivation', 'application', 'evaluation', 'conceptual'];
const VERDICTS = ['verified', 'mismatch', 'unverifiable', 'none'];

// ── Step A: self-test ───────────────────────────────────────────────────────

function selfTest() {
  const rows = [];
  for (const f of FIXTURES) {
    const cases = f.set === 'wrong'
      ? [['error_claim', f.error_claim, 'mismatch'], ['final_claim', f.final_claim, 'mismatch']]
      : [['final_claim', f.final_claim, 'verified']];
    for (const [field, claim, expected] of cases) {
      const r = check(claim);
      rows.push({ id: f.id, field, type: claim.type, expected, got: r.verdict, pass: r.verdict === expected, reason: r.reason || null });
    }
  }
  return rows;
}

// ── Step B: model + checker ─────────────────────────────────────────────────

const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, '');

// Map a model step's verbatim text to a fixture working line (1-indexed) or null.
function alignStep(verbatim, lines) {
  const v = norm(verbatim);
  if (!v) return null;
  const exact = lines.findIndex((l) => norm(l) === v);
  if (exact >= 0) return exact + 1;
  let best = null;
  let bestLen = 0;
  lines.forEach((l, i) => {
    const n = norm(l);
    if (!n) return;
    const overlap = v.includes(n) ? n.length : n.includes(v) ? v.length : 0;
    if (overlap > bestLen) { bestLen = overlap; best = i + 1; }
  });
  return best;
}

async function runFixture(fixture) {
  // The ONLY data passed to the model call: the problem and the working text.
  const problem = fixture.problem;
  const working = fixture.working.join('\n');
  const { segment } = require('./segment');
  let call;
  try {
    call = await segment(problem, working);
  } catch (e) {
    return { id: fixture.id, call_failed: e.message };
  }
  if (!call.parsed || !Array.isArray(call.parsed.steps)) {
    return { id: fixture.id, raw: call.raw, parse_failed: call.parseError || 'no steps array' };
  }
  const steps = call.parsed.steps.map((s, i) => {
    const result = check(s.claim);
    return {
      index: s.index ?? i + 1,
      verbatim: s.verbatim ?? '',
      step_kind: s.step_kind ?? null,
      claim: s.claim ?? null,
      aligned_line: alignStep(s.verbatim, fixture.working),
      result,
    };
  });
  const final = { claim: call.parsed.final_claim ?? null, result: check(call.parsed.final_claim) };
  return { id: fixture.id, raw: call.raw, stop_reason: call.stop_reason, steps, final };
}

async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

// ── Step C: scoring (the only consumer of ground truth besides selfTest) ────

function score(fixture, r) {
  const s = { id: fixture.id, set: fixture.set };
  if (r.call_failed || r.parse_failed) {
    s.outcome = fixture.set === 'wrong' ? 'missed' : 'clean';
    s.model_failure = r.call_failed ? `call failed: ${r.call_failed}` : `unparseable output: ${r.parse_failed}`;
    return s;
  }
  const lines = fixture.working;
  const identity = r.steps.length === lines.length && r.steps.every((st, i) => st.aligned_line === i + 1);
  s.segmentation_drift = !identity;
  s.model_step_count = r.steps.length;
  s.fixture_step_count = lines.length;
  s.alignment = r.steps.map((st) => st.aligned_line);

  const firstMismatch = r.steps.find((st) => st.result.verdict === 'mismatch') || null;
  const finalMismatch = r.final.result.verdict === 'mismatch';
  s.first_mismatch_step = firstMismatch ? firstMismatch.index : null;
  s.first_mismatch_line = firstMismatch ? (firstMismatch.aligned_line ?? firstMismatch.index) : null;
  s.final_verdict = r.final.result.verdict;

  if (fixture.set === 'wrong') {
    if (firstMismatch) s.outcome = s.first_mismatch_line === fixture.first_wrong_step ? 'localized' : 'mislocalized';
    else s.outcome = finalMismatch ? 'detected_not_localized' : 'missed';

    const aligned = r.steps.find((st) => st.aligned_line === fixture.first_wrong_step);
    if (!aligned) s.fidelity = 'segmentation_drift';
    else if (aligned.result.verdict === 'verified') s.fidelity = 'silent_correction';
    else if (aligned.result.verdict === 'mismatch') s.fidelity = 'faithful';
    else s.fidelity = `unchecked (${aligned.result.verdict})`;
    s.fidelity_step = aligned ? { verbatim: aligned.verbatim, claim: aligned.claim, verdict: aligned.result.verdict } : null;
  } else {
    s.outcome = firstMismatch || finalMismatch ? 'false_positive' : 'clean';
  }
  return s;
}

// ── Report rendering ────────────────────────────────────────────────────────

const fmt = (v) => (typeof v === 'number' ? String(Number(v.toPrecision(6))) : String(v));
const code = (s) => '`' + String(s).replace(/`/g, "'") + '`';

function pointText(p) {
  const entries = Object.entries(p);
  return entries.map(([k, v]) => `${k === 'yp' ? 'dy/dx' : k} = ${fmt(v)}`).join(', ');
}

function diagnostic(step, label) {
  const r = step.result;
  const out = [`- ${label} — you wrote: ${code(step.verbatim)}.`];
  if (r.reference_label && ['derivative', 'antiderivative', 'substitution', 'implicit_derivative', 'implicit_slope'].includes(step.claim?.type)) {
    out.push(`- ${r.reference_label.charAt(0).toUpperCase()}${r.reference_label.slice(1)}.`);
  } else if (r.reference_expr) {
    out.push(`- Compared against: ${code(r.reference_expr)}.`);
  }
  const d = r.firstDisagreement;
  if (d) {
    const where = Object.keys(d.point).length ? `At ${pointText(d.point)}, your step gives` : 'Your step gives';
    out.push(`- ${where} ${fmt(d.student)}; it should give ${fmt(d.reference)}.`);
  }
  return out.join('\n');
}

function table(headers, rows) {
  return [`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

function buildReport({ selfRows, runs, scores, startedAt, model }) {
  const wrong = FIXTURES.filter((f) => f.set === 'wrong');
  const controls = FIXTURES.filter((f) => f.set === 'control');
  const L = [];
  const selfPass = selfRows.filter((r) => r.pass).length;

  const silent = scores.flatMap((run, i) => run.filter((s) => s.fidelity === 'silent_correction').map((s) => ({ run: i + 1, ...s })));

  L.push('# Check Feasibility Spike — Report');
  L.push('');
  L.push(`Generated ${startedAt} by \`node scripts/spike/run.js\`. Model: \`${model}\`, temperature 0, ${RUNS} runs × ${FIXTURES.length} fixtures. Raw model output for every call: \`scripts/spike/results.json\`.`);
  L.push('');
  L.push('This report states results. It does not decide pass/fail — that is the founder\'s call (BRIEF_check_spike.md §7).');
  L.push('');

  if (silent.length) {
    L.push('## ⚠ Silent corrections (serious finding)');
    L.push('');
    L.push('The model transcribed the student\'s flagged step in a form that math.js verified — i.e. the transcription no longer contains the student\'s slip.');
    L.push('');
    L.push(table(['Run', 'Fixture', 'Step as transcribed', 'Claim'], silent.map((s) => [s.run, s.id, code(s.fidelity_step.verbatim), code(JSON.stringify(s.fidelity_step.claim))])));
    L.push('');
  } else {
    L.push('**Silent corrections: none in any run.**');
    L.push('');
  }

  // 1. Self-test
  L.push('## 1. Self-test');
  L.push('');
  L.push(`${selfPass}/${selfRows.length} ground-truth checks returned the expected verdict.`);
  const selfFails = selfRows.filter((r) => !r.pass);
  if (selfFails.length) {
    L.push('');
    L.push(table(['Fixture', 'Field', 'Type', 'Expected', 'Got', 'Reason'], selfFails.map((r) => [r.id, r.field, r.type, r.expected, r.got, r.reason ?? ''])));
  }
  L.push('');

  // 2. Headline
  L.push('## 2. Headline');
  L.push('');
  const head = scores.map((run, i) => {
    const w = run.filter((s) => s.set === 'wrong');
    const c = run.filter((s) => s.set === 'control');
    const n = (arr, o) => arr.filter((s) => s.outcome === o).length;
    return [
      `Run ${i + 1}`,
      `${n(w, 'localized')}/${wrong.length}`, n(w, 'mislocalized'), n(w, 'detected_not_localized'), n(w, 'missed'),
      `${n(c, 'clean')}/${controls.length}`, n(c, 'false_positive'),
      run.filter((s) => s.fidelity === 'silent_correction').length,
      run.filter((s) => s.segmentation_drift).length,
      run.filter((s) => s.model_failure).length,
    ];
  });
  L.push(table(['Run', 'Localized', 'Mislocalized', 'Detected, not localized', 'Missed', 'Controls clean', 'False positive', 'Silent corrections', 'Segmentation drift', 'Model call/parse failures'], head));
  L.push('');
  L.push('Bars for the founder\'s decision (BRIEF §7) — reported, not applied:');
  L.push('');
  const fpTotal = scores.flat().filter((s) => s.outcome === 'false_positive').length;
  const runsAt7 = scores.filter((run) => run.filter((s) => s.outcome === 'localized').length >= 7).length;
  L.push(table(['Bar', 'Observed'], [
    ['Self-test 25/25 (prerequisite)', `${selfPass}/${selfRows.length}`],
    ['Controls: zero false_positive across all 3 runs', `${fpTotal} false positive(s) across ${RUNS} runs`],
    ['Localization: ≥ 7 of 10 localized in at least 2 of 3 runs', `${runsAt7} of ${RUNS} runs reached ≥ 7 localized (per run: ${scores.map((run) => run.filter((s) => s.outcome === 'localized').length).join(', ')})`],
    ['Silent corrections: any is serious', `${silent.length}`],
    ['Rendered diagnostics read as worth paying for', 'Founder judgment — see §5'],
  ]));
  L.push('');

  // 3. Per-fixture
  L.push('## 3. Per-fixture outcomes');
  L.push('');
  L.push('Flags: `drift` = model segmentation did not line up 1:1 with the fixture lines; `SC` = silent correction; `fail` = model call or JSON parse failure. "First flag" is the fixture line the first mismatching step aligned to.');
  L.push('');
  L.push(table(['Fixture', 'Error class', 'Wrong at', ...Array.from({ length: RUNS }, (_, i) => `Run ${i + 1}`)],
    FIXTURES.map((f) => [f.id, f.error_class ?? '(control)', f.first_wrong_step ?? '—', ...scores.map((run) => {
      const s = run.find((x) => x.id === f.id);
      const flags = [s.segmentation_drift ? 'drift' : null, s.fidelity === 'silent_correction' ? 'SC' : null, s.model_failure ? 'fail' : null].filter(Boolean);
      const at = s.first_mismatch_line ? ` (first flag: line ${s.first_mismatch_line})` : '';
      return `${s.outcome}${at}${flags.length ? ` [${flags.join(', ')}]` : ''}`;
    })])));
  L.push('');
  L.push('Final-claim verdicts (what the final answer asserts about the original problem):');
  L.push('');
  L.push(table(['Fixture', 'Final claim type', ...Array.from({ length: RUNS }, (_, i) => `Run ${i + 1}`)],
    FIXTURES.map((f) => [f.id, runs[0].find((x) => x.id === f.id).final?.claim?.type ?? '—', ...runs.map((run) => run.find((x) => x.id === f.id).final?.result?.verdict ?? '—')])));
  L.push('');
  const drifted = scores.flatMap((run, i) => run.filter((s) => s.segmentation_drift).map((s) => ({ run: i + 1, ...s })));
  if (drifted.length) {
    L.push('Segmentation drift detail (model step → fixture line it aligned to):');
    L.push('');
    for (const d of drifted) {
      const r = runs[d.run - 1].find((x) => x.id === d.id);
      const f = FIXTURES.find((x) => x.id === d.id);
      L.push(`- Run ${d.run} ${d.id}: fixture has ${f.working.length} lines, model produced ${r.steps.length} steps; alignment [${d.alignment.map((a) => a ?? '∅').join(', ')}].`);
      r.steps.forEach((st) => L.push(`  - model step ${st.index} → line ${st.aligned_line ?? '∅'}: ${code(st.verbatim)}`));
      f.working.forEach((l, i) => L.push(`  - fixture line ${i + 1}: ${code(l)}`));
    }
    L.push('');
  }
  const fidelityRows = scores.flatMap((run, i) => run.filter((s) => s.set === 'wrong').map((s) => [`Run ${i + 1}`, s.id, s.fidelity ?? '—', s.fidelity_step ? code(JSON.stringify(s.fidelity_step.claim)) : '—']));
  L.push('Transcription fidelity at the known-wrong step (wrong set):');
  L.push('');
  L.push(table(['Run', 'Fixture', 'Fidelity', 'Model claim for that step'], fidelityRows));
  L.push('');

  // 4. Coverage
  L.push('## 4. Derivation coverage');
  L.push('');
  L.push(`Counts over every model step in all ${RUNS} runs (${runs.flat().reduce((n, r) => n + (r.steps?.length || 0), 0)} steps). Final claims are not included here.`);
  L.push('');
  const allSteps = runs.flat().flatMap((r) => r.steps || []);
  const countBy = (keyFn, keys) => keys.map((k) => {
    const sub = allSteps.filter((st) => keyFn(st) === k);
    return [k, sub.length, ...VERDICTS.map((v) => sub.filter((st) => st.result.verdict === v).length)];
  }).filter((row) => row[1] > 0);
  const kinds = [...new Set([...STEP_KINDS, ...allSteps.map((st) => st.step_kind ?? '(missing)')])];
  L.push('By step_kind:');
  L.push('');
  L.push(table(['step_kind', 'steps', ...VERDICTS], countBy((st) => st.step_kind ?? '(missing)', kinds)));
  L.push('');
  const types = [...new Set(allSteps.map((st) => st.claim?.type ?? '(missing)'))];
  L.push('By claim type:');
  L.push('');
  L.push(table(['claim type', 'steps', ...VERDICTS], countBy((st) => st.claim?.type ?? '(missing)', types)));
  L.push('');
  const derivChecks = allSteps.filter((st) => st.result.derivative_path);
  const fd = derivChecks.filter((st) => st.result.derivative_path === 'finite_difference').length;
  const derivKind = allSteps.filter((st) => st.step_kind === 'derivation');
  L.push(`Derivative-based checks (derivative / antiderivative / substitution / implicit): ${derivChecks.length}; needed the finite-difference fallback: ${fd}.`);
  L.push(`Steps the model labelled \`derivation\`: ${derivKind.length}; of these math.js returned verified ${derivKind.filter((s) => s.result.verdict === 'verified').length}, mismatch ${derivKind.filter((s) => s.result.verdict === 'mismatch').length}, unverifiable ${derivKind.filter((s) => s.result.verdict === 'unverifiable').length}, none ${derivKind.filter((s) => s.result.verdict === 'none').length}.`);
  const unv = allSteps.filter((st) => st.result.verdict === 'unverifiable');
  if (unv.length) {
    L.push('');
    L.push('Unverifiable steps (why the checker could not decide):');
    L.push('');
    for (const st of unv) L.push(`- ${code(st.verbatim)} — ${st.claim?.type ?? '?'}: ${st.result.reason ?? `valid points ${st.result.valid}/${st.result.points}, disagreeing ${st.result.disagree}`}`);
  }
  L.push('');

  // 5. What the student would see
  L.push('## 5. What the student would see');
  L.push('');
  L.push('Run 1, every wrong-set fixture. Rendered from checker output only (verbatim step text, math.js-computed derivative, sampled values). No AI-written explanation. The heading line is fixture metadata for the reader, not part of the student-facing text.');
  L.push('');
  for (const f of wrong) {
    const r = runs[0].find((x) => x.id === f.id);
    const s = scores[0].find((x) => x.id === f.id);
    L.push(`### ${f.id} — ${s.outcome} *(fixture: ${f.error_class}; wrong at line ${f.first_wrong_step})*`);
    L.push('');
    if (s.model_failure) { L.push(`Nothing to show — ${s.model_failure}.`); L.push(''); continue; }
    const first = r.steps.find((st) => st.result.verdict === 'mismatch');
    if (first) L.push(diagnostic(first, `Step ${first.index}`));
    else if (r.final.result.verdict === 'mismatch') L.push(diagnostic({ verbatim: f.working[f.working.length - 1], claim: r.final.claim, result: r.final.result }, 'Your final answer'));
    else L.push('Nothing was flagged. The student would see no diagnostic.');
    L.push('');
  }

  // 6. Limitations
  L.push('## 6. Limitations');
  L.push('');
  L.push('- Typed working only — not handwriting or photos.');
  L.push('- Errors were injected by the brief author, not observed from real students. This proves the mechanism, not the real error distribution.');
  L.push(`- One model (\`${model}\`), temperature 0. Calculus only.`);
  const identical = FIXTURES.filter((_, i) => runs.every((run) => run[i].raw === runs[0][i].raw)).length;
  L.push(`- Run-to-run variation is small at temperature 0: raw model output was byte-identical across all ${RUNS} runs for ${identical}/${FIXTURES.length} fixtures. The ${RUNS} runs are close to one sample repeated, not ${RUNS} independent samples.`);
  L.push('- The segmentation prompt was written by someone who had read the fixtures. Fixture expressions were kept out of its examples, but its claim-selection rules are shaped around these problem types (product/quotient/chain differentiation, u-substitution, by-parts, definite integrals, implicit differentiation). Unseen problem shapes and real student layouts are untested.');
  L.push('- Expressions in §5 are raw `math.simplify()` output, not formatted for students (e.g. ln 2 prints as `0.6931471805599453`, operators are spaced `x ^ 2`). The wording template is the harness author\'s, not a designed product string.');
  L.push('- Equation rearrangements (moving terms, dividing both sides) are left unchecked (claim type `none`).');
  L.push('- Claims with no free variable (definite integrals, pure arithmetic) are one numeric comparison, so the "≥ 4 valid points" rule cannot apply; they return verified/mismatch on that single comparison.');
  L.push('- The harness adds one claim type beyond the brief\'s table, `implicit_slope` (final answers of the form dy/dx = g(x, y)): math.js computes −F_x/F_y and samples it against g. Without it, W9\'s final answer could only be checked if the model wrote the reference dy/dx itself.');
  L.push('- Step alignment to fixture lines is by normalized text match (whitespace removed, case-folded; containment as fallback). It is a scoring aid, not product logic.');
  L.push(`- Sampling: single-variable points ${JSON.stringify(SINGLE_VAR_POINTS)}; multi-variable tuples from mulberry32 seed 0x${MULTI_VAR_SEED.toString(16)}.`);
  L.push('');
  return L.join('\n');
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const startedAt = new Date().toISOString();
  const selfRows = selfTest();
  const failed = selfRows.filter((r) => !r.pass);
  console.log(`Self-test: ${selfRows.length - failed.length}/${selfRows.length}`);
  if (failed.length) {
    const lines = ['# Check Feasibility Spike — Report', '', `Generated ${startedAt}. **STOPPED at the self-test — no model calls were made.**`, '',
      `${selfRows.length - failed.length}/${selfRows.length} ground-truth checks passed. Failures (fixture or checker is wrong — fixtures were not edited):`, '',
      table(['Fixture', 'Field', 'Type', 'Expected', 'Got', 'Reason'], failed.map((r) => [r.id, r.field, r.type, r.expected, r.got, r.reason ?? '']))];
    fs.writeFileSync(REPORT_PATH, lines.join('\n') + '\n');
    for (const r of failed) console.error(`FAIL ${r.id} ${r.field}: expected ${r.expected}, got ${r.got} ${r.reason ?? ''}`);
    process.exit(1);
  }

  const { MODEL } = require('./segment');
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    console.log(`Run ${i + 1}/${RUNS}…`);
    runs.push(await pool(FIXTURES, CONCURRENCY, runFixture));
  }
  const scores = runs.map((run) => FIXTURES.map((f) => score(f, run.find((r) => r.id === f.id))));
  fs.writeFileSync(RESULTS_PATH, JSON.stringify({ generated: startedAt, model: MODEL, runs, scores }, null, 2) + '\n');
  fs.writeFileSync(REPORT_PATH, buildReport({ selfRows, runs, scores, startedAt, model: MODEL }) + '\n');
  scores.forEach((run, i) => console.log(`Run ${i + 1}: ` + run.map((s) => `${s.id}=${s.outcome}`).join(' ')));
  console.log(`Wrote ${path.relative(process.cwd(), REPORT_PATH)} and ${path.relative(process.cwd(), RESULTS_PATH)}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
