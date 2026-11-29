// Check spike, round 2 (blind) — runner. BRIEF_check_spike_blind.md.
//   node scripts/spike/run_holdout.js
//
// segment.js and claims.js are FROZEN for this round: imported unchanged, and
// their sha256 is recorded before and after the run. Any fixture that breaks
// the model call, the JSON parse or the harness is recorded as that fixture's
// `harness_error` outcome — never fixed in place.
//
// Step A: 22-check self-test (no model calls; stops on any failure).
// Step B: 3 repeats × 14 fixtures through segment() + the frozen checker.
// Step C: score → REPORT_holdout.md (+ results_holdout.json, every raw output).
//
// Ground truth (first_wrong_step, error_claim, final_claim, final_expected) is
// read ONLY by the self-test and the scorer. segment() is called with exactly
// (fixture.problem, fixture.working.join('\n')) — see runFixture().

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FROZEN = ['segment.js', 'claims.js'];
const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, f))).digest('hex');
const HASH_BEFORE = Object.fromEntries(FROZEN.map((f) => [f, sha256(f)])); // before anything is loaded

const { check, SINGLE_VAR_POINTS, MULTI_VAR_SEED, math } = require('./claims');
const { shapeRows } = require('./shape');

const FIXTURES = require('./fixtures_holdout.json');
const REPEATS = 3;
const CONCURRENCY = 5;
const REPORT_PATH = path.join(__dirname, 'REPORT_holdout.md');
const RESULTS_PATH = path.join(__dirname, 'results_holdout.json');
const ROUND1_RESULTS = path.join(__dirname, 'results.json');
const STEP_KINDS = ['transformation', 'derivation', 'application', 'evaluation', 'conceptual'];
const VERDICTS = ['verified', 'mismatch', 'unverifiable', 'none'];

// Brief §2 — what each fixture probes. H12 is not listed in §2.
const PROBES = {
  H1: ['LaTeX input'],
  H2: ['words mixed in', 'two rules in one line'],
  H3: ['two rules in one line', 'non-textbook equivalent form', 'differs by a constant of integration'],
  H4: ['non-textbook equivalent form', 'differs by a constant of integration'],
  H5: ['unusual method (log differentiation)', 'restricted domain'],
  H6: ['error inside a setup line', 'two errors that cancel'],
  H7: ['words mixed in'],
  H8: ['LaTeX input'],
  H9: ['skipped steps / bracket notation'],
  H10: ['second derivative'],
  H11: ['LaTeX input', 'words mixed in'],
  H12: ['(not listed in brief §2)'],
  H13: ['restricted domain'],
  H14: ['student copied the problem wrong'],
};

// ── Step A: self-test ───────────────────────────────────────────────────────

function selfTest() {
  const rows = [];
  for (const f of FIXTURES) {
    const cases = [];
    if (f.set === 'wrong') cases.push(['error_claim', f.error_claim, 'mismatch']);
    cases.push(['final_claim', f.final_claim, f.final_expected]);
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
// Same rule as round 1's run.js.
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

async function runFixtureUnsafe(fixture) {
  // The ONLY data passed to the model call: the problem and the working text.
  const problem = fixture.problem;
  const working = fixture.working.join('\n');
  const { segment } = require('./segment');
  let call;
  try {
    call = await segment(problem, working);
  } catch (e) {
    return { id: fixture.id, harness_error: `model call failed: ${e.message}` };
  }
  if (!call.parsed || !Array.isArray(call.parsed.steps)) {
    return { id: fixture.id, raw: call.raw, stop_reason: call.stop_reason, harness_error: `unparseable model output: ${call.parseError || 'no steps array'}` };
  }
  const steps = call.parsed.steps.map((s, i) => ({
    index: s.index ?? i + 1,
    verbatim: s.verbatim ?? '',
    step_kind: s.step_kind ?? null,
    claim: s.claim ?? null,
    aligned_line: alignStep(s.verbatim, fixture.working),
    result: check(s.claim),
  }));
  const final = { claim: call.parsed.final_claim ?? null, result: check(call.parsed.final_claim) };
  return { id: fixture.id, raw: call.raw, stop_reason: call.stop_reason, steps, final };
}

// Any exception for one fixture becomes that fixture's harness_error; the run continues.
async function runFixture(fixture) {
  try {
    return await runFixtureUnsafe(fixture);
  } catch (e) {
    return { id: fixture.id, harness_error: `harness exception: ${e && e.message ? e.message : String(e)}` };
  }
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

// Errors the frozen checker caught internally (it converts them to
// `unverifiable`) — reported separately; they are not harness_errors because
// the pipeline did not break, but they are coverage gaps.
const checkerErrors = (r) => [...(r.steps || []).map((st) => ({ where: `step ${st.index}`, reason: st.result.reason })), ...(r.final ? [{ where: 'final', reason: r.final.result.reason }] : [])]
  .filter((x) => typeof x.reason === 'string' && x.reason.startsWith('checker could not process claim'));

// Scorer-only (uses ground truth): at the known-wrong line, did the model's
// claim compare the student's line against the SAME reference as the
// fixture's error_claim? A `mismatch` against the wrong reference is a
// correct flag with a wrong "it should give" figure. Uses only claims.js's
// exported check()/math; never changes a verdict.
function referenceTarget(modelClaim, gtClaim) {
  if (!modelClaim || !gtClaim) return 'not compared';
  if (modelClaim.type !== gtClaim.type) return `not compared (claim types differ: ${modelClaim.type} vs ${gtClaim.type})`;
  let probe;
  try {
    if (gtClaim.type === 'derivative') {
      const wrt = gtClaim.wrt || 'x';
      probe = check({ type: 'derivative', of: modelClaim.of, wrt: modelClaim.wrt || 'x', result: math.derivative(math.parse(gtClaim.of), wrt).toString() });
    } else if (gtClaim.type === 'antiderivative') {
      probe = check({ type: 'equivalence', from: gtClaim.integrand, to: modelClaim.integrand });
    } else if (gtClaim.type === 'equivalence') {
      probe = check({ type: 'equivalence', from: gtClaim.from, to: modelClaim.from });
    } else {
      return `not compared (${gtClaim.type})`;
    }
  } catch (e) {
    return `not compared (${e.message})`;
  }
  return probe.verdict === 'verified' ? 'same' : probe.verdict === 'mismatch' ? 'different' : 'undecided';
}

function score(fixture, r) {
  const s = { id: fixture.id, set: fixture.set };
  if (r.harness_error) {
    s.outcome = 'harness_error';
    s.harness_error = r.harness_error;
    return s;
  }
  const lines = fixture.working;
  const identity = r.steps.length === lines.length && r.steps.every((st, i) => st.aligned_line === i + 1);
  s.segmentation_drift = !identity;
  s.model_step_count = r.steps.length;
  s.fixture_step_count = lines.length;
  s.alignment = r.steps.map((st) => st.aligned_line);
  s.unverifiable_steps = r.steps.filter((st) => st.result.verdict === 'unverifiable').length;
  s.checker_errors = checkerErrors(r);

  const firstMismatch = r.steps.find((st) => st.result.verdict === 'mismatch') || null;
  const finalMismatch = r.final.result.verdict === 'mismatch';
  s.first_mismatch_step = firstMismatch ? firstMismatch.index : null;
  s.first_mismatch_line = firstMismatch ? (firstMismatch.aligned_line ?? firstMismatch.index) : null;
  s.final_verdict = r.final.result.verdict;
  s.final_expected = fixture.final_expected;

  if (fixture.set === 'wrong') {
    if (firstMismatch) s.outcome = s.first_mismatch_line === fixture.first_wrong_step ? 'localized' : 'mislocalized';
    else s.outcome = finalMismatch ? 'detected_not_localized' : 'missed';

    const aligned = r.steps.find((st) => st.aligned_line === fixture.first_wrong_step);
    if (!aligned) s.fidelity = 'segmentation_drift';
    else if (aligned.result.verdict === 'verified') s.fidelity = 'silent_correction';
    else if (aligned.result.verdict === 'mismatch') s.fidelity = 'faithful';
    else s.fidelity = `unchecked (${aligned.result.verdict})`;
    s.fidelity_step = aligned ? { verbatim: aligned.verbatim, claim: aligned.claim, verdict: aligned.result.verdict } : null;
    s.reference_target = aligned ? referenceTarget(aligned.claim, fixture.error_claim) : 'not compared (no aligned step)';
  } else {
    s.outcome = firstMismatch || finalMismatch ? 'false_positive' : 'clean';
  }
  return s;
}

// ── Report rendering (diagnostic text identical to round 1's run.js) ────────

const fmt = (v) => (typeof v === 'number' ? String(Number(v.toPrecision(6))) : String(v));
const code = (s) => '`' + String(s).replace(/`/g, "'").replace(/\|/g, '\\|') + '`';

function pointText(p) {
  return Object.entries(p).map(([k, v]) => `${k === 'yp' ? 'dy/dx' : k} = ${fmt(v)}`).join(', ');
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

function refDiffNote(scores) {
  const d = scores.map((run) => run.filter((s) => s.outcome === 'localized' && s.reference_target === 'different').map((s) => s.id));
  if (!d.some((x) => x.length)) return '';
  return ` — of which checked against a different reference than the fixture's error_claim (ref≠): ${d.map((x, i) => `repeat ${i + 1}: ${x.join(', ') || 'none'}`).join('; ')}`;
}

// For each ref≠ derivative case: would a CORRECT line, transcribed with the
// same (model-chosen) reference, also be flagged? Deterministic, uses check().
function refDiffCounterfactuals(scores) {
  const out = [];
  const seen = new Set();
  scores.forEach((run) => run.forEach((s) => {
    if (s.reference_target !== 'different' || !s.fidelity_step) return;
    const f = FIXTURES.find((x) => x.id === s.id);
    const mc = s.fidelity_step.claim;
    if (f.error_claim.type !== 'derivative' || mc.type !== 'derivative') return;
    const key = `${s.id}|${JSON.stringify(mc)}`;
    if (seen.has(key)) return;
    seen.add(key);
    const correct = math.simplify(math.derivative(math.parse(f.error_claim.of), f.error_claim.wrt || 'x')).toString();
    const v = check({ type: 'derivative', of: mc.of, wrt: mc.wrt || 'x', result: correct }).verdict;
    out.push({ id: s.id, of: mc.of, correct, verdict: v });
  }));
  return out;
}

function table(headers, rows) {
  return [`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

function buildReport({ selfRows, runs, scores, startedAt, model, hashBefore, hashAfter, shapes, renderedAt }) {
  const HASH_BEFORE = hashBefore;
  const wrong = FIXTURES.filter((f) => f.set === 'wrong');
  const controls = FIXTURES.filter((f) => f.set === 'control');
  const L = [];
  const selfPass = selfRows.filter((r) => r.pass).length;
  const hashesMatch = FROZEN.every((f) => HASH_BEFORE[f] === hashAfter[f]);
  const silent = scores.flatMap((run, i) => run.filter((s) => s.fidelity === 'silent_correction').map((s) => ({ run: i + 1, ...s })));
  const harness = scores.flatMap((run, i) => run.filter((s) => s.outcome === 'harness_error').map((s) => ({ run: i + 1, ...s })));
  const n = (arr, o) => arr.filter((s) => s.outcome === o).length;

  L.push('# Check Spike, Round 2 (blind) — Report');
  L.push('');
  L.push(`Model execution ${startedAt} by \`node scripts/spike/run_holdout.js\` (one execution). Model: \`${model}\`, temperature 0, ${REPEATS} repeats × ${FIXTURES.length} fixtures, same call as round 1. Raw model output for every call: \`scripts/spike/results_holdout.json\`.${renderedAt ? ` Report re-rendered ${renderedAt} with \`--rescore\` from that stored execution — no model calls; the stored model output and checker verdicts are unchanged, only scoring/report code was extended (reference-target check, false-positive detail).` : ''}`);
  L.push('');
  L.push('This report states results. It does not decide pass/fail — that is the founder\'s call (BRIEF_check_spike_blind.md §6).');
  L.push('');

  if (silent.length) {
    L.push('## ⚠ Silent corrections (serious finding)');
    L.push('');
    L.push('At the known-wrong line, the model\'s transcription was verified by math.js — i.e. the transcription no longer contains the student\'s slip.');
    L.push('');
    L.push(table(['Repeat', 'Fixture', 'Step as transcribed', 'Claim'], silent.map((s) => [s.run, s.id, code(s.fidelity_step.verbatim), code(JSON.stringify(s.fidelity_step.claim))])));
    L.push('');
  } else {
    L.push('**Silent corrections: none in any repeat.**');
    L.push('');
  }

  // 1. Frozen files
  L.push('## 1. Frozen files (sha256)');
  L.push('');
  const hashNow = Object.fromEntries(FROZEN.map((f) => [f, sha256(f)]));
  const allMatch = hashesMatch && FROZEN.every((f) => hashNow[f] === HASH_BEFORE[f]);
  L.push(table(['File', 'Before run', 'After run', 'At report render', 'Match'], FROZEN.map((f) => [`\`scripts/spike/${f}\``, `\`${HASH_BEFORE[f]}\``, `\`${hashAfter[f]}\``, `\`${hashNow[f]}\``, HASH_BEFORE[f] === hashAfter[f] && hashAfter[f] === hashNow[f] ? 'yes' : '**NO**'])));
  L.push('');
  L.push(allMatch ? 'Both frozen files are byte-identical before the run, after the run, and when this report was rendered.' : '**The frozen files changed. Per the brief, this round does not count.**');
  L.push('');

  // 2. Self-test
  L.push('## 2. Self-test');
  L.push('');
  L.push(`${selfPass}/${selfRows.length} ground-truth checks returned the expected verdict (8 \`error_claim\` → mismatch, 14 \`final_claim\` → \`final_expected\`).`);
  const selfFails = selfRows.filter((r) => !r.pass);
  if (selfFails.length) {
    L.push('');
    L.push(table(['Fixture', 'Field', 'Type', 'Expected', 'Got', 'Reason'], selfFails.map((r) => [r.id, r.field, r.type, r.expected, r.got, r.reason ?? ''])));
  }
  L.push('');

  // 3. Headline
  L.push('## 3. Headline');
  L.push('');
  const head = scores.map((run, i) => {
    const w = run.filter((s) => s.set === 'wrong');
    const c = run.filter((s) => s.set === 'control');
    return [
      `Repeat ${i + 1}`,
      `${n(w, 'localized')}/${wrong.length}`, n(w, 'mislocalized'), n(w, 'detected_not_localized'), n(w, 'missed'),
      `${n(c, 'clean')}/${controls.length}`, n(c, 'false_positive'),
      run.filter((s) => s.fidelity === 'silent_correction').length,
      run.filter((s) => s.segmentation_drift).length,
      run.filter((s) => s.harness_error && /^(model call failed|unparseable)/.test(s.harness_error)).length,
      n(run, 'harness_error'),
    ];
  });
  L.push(table(['Repeat', 'Localized', 'Mislocalized', 'Detected, not localized', 'Missed', 'Controls clean', 'False positive', 'Silent corrections', 'Segmentation drift', 'Model call/parse failures', 'Harness error'], head));
  L.push('');
  L.push('Model call/parse failures are a subset of `harness_error` this round (round 1 scored them as missed/clean; here they are their own outcome, per the brief).');
  L.push('');
  L.push('Bars for the founder\'s decision (BRIEF §6) — reported, not applied:');
  L.push('');
  const fpTotal = scores.flat().filter((s) => s.outcome === 'false_positive').length;
  const fpList = scores.flatMap((run, i) => run.filter((s) => s.outcome === 'false_positive').map((s) => `${s.id} (repeat ${i + 1})`));
  const detected = scores.map((run) => run.filter((s) => s.set === 'wrong' && ['localized', 'detected_not_localized'].includes(s.outcome)).length);
  const localized = scores.map((run) => run.filter((s) => s.set === 'wrong' && s.outcome === 'localized').length);
  const unvH5H13 = scores.flatMap((run, i) => run.filter((s) => ['H5', 'H13'].includes(s.id) && (s.unverifiable_steps > 0 || s.final_verdict === 'unverifiable')).map((s) => `${s.id} r${i + 1}`));
  L.push(table(['Bar', 'Observed'], [
    ['Frozen files unchanged (hashes match) — otherwise the round does not count', hashesMatch ? 'yes, both match' : '**NO**'],
    ['Self-test 22/22 (prerequisite)', `${selfPass}/${selfRows.length}`],
    ['Controls: zero false_positive across all repeats (unverifiable on H5/H13 acceptable)', `${fpTotal} false positive(s)${fpList.length ? `: ${fpList.join(', ')}` : ''}. Unverifiable on H5/H13: ${unvH5H13.length ? unvH5H13.join(', ') : 'none'}`],
    ['Detection: ≥ 7 of 8 wrong fixtures localized or detected_not_localized', `per repeat: ${detected.join(', ')} of 8`],
    ['Localization: ≥ 6 of 8 localized', `per repeat: ${localized.join(', ')} of 8${refDiffNote(scores)}`],
    ['Silent corrections: any is serious', `${silent.length}`],
    ['harness_error: count and each error (coverage failure, not correctness)', `${harness.length}${harness.length ? ' — see §4' : ''}`],
  ]));
  L.push('');

  // 4. Per-fixture
  L.push('## 4. Per-fixture outcomes');
  L.push('');
  L.push('Flags: `drift` = model segmentation did not line up 1:1 with the fixture lines; `SC` = silent correction; `ref≠` = at the known-wrong line the model\'s claim compared the student against a different reference than the fixture\'s `error_claim` (the flag is right, the "it should give" figure is not — see the fidelity table). "First flag" is the fixture line the first mismatching step aligned to.');
  L.push('');
  L.push(table(['Fixture', 'Probe (§2)', 'Set / error class', 'Wrong at', ...Array.from({ length: REPEATS }, (_, i) => `Repeat ${i + 1}`)],
    FIXTURES.map((f) => [f.id, PROBES[f.id].join('; '), f.set === 'control' ? 'control' : f.error_class, f.first_wrong_step ?? '—', ...scores.map((run) => {
      const s = run.find((x) => x.id === f.id);
      if (s.outcome === 'harness_error') return 'harness_error';
      const flags = [s.segmentation_drift ? 'drift' : null, s.fidelity === 'silent_correction' ? 'SC' : null, s.reference_target === 'different' ? 'ref≠' : null].filter(Boolean);
      const at = s.first_mismatch_line ? ` (first flag: line ${s.first_mismatch_line})` : '';
      return `${s.outcome}${at}${flags.length ? ` [${flags.join(', ')}]` : ''}`;
    })])));
  L.push('');
  if (harness.length) {
    L.push('harness_error detail:');
    L.push('');
    for (const h of harness) L.push(`- Repeat ${h.run} ${h.id}: ${h.harness_error}`);
    L.push('');
  }
  L.push('Final-claim verdicts (what the final answer asserts about the original problem), against `final_expected`:');
  L.push('');
  L.push(table(['Fixture', 'final_expected', 'Final claim type (repeat 1)', ...Array.from({ length: REPEATS }, (_, i) => `Repeat ${i + 1}`)],
    FIXTURES.map((f) => [f.id, f.final_expected, runs[0].find((x) => x.id === f.id).final?.claim?.type ?? '—', ...runs.map((run) => {
      const v = run.find((x) => x.id === f.id).final?.result?.verdict;
      return v ? (v === f.final_expected ? v : `**${v}**`) : '—';
    })])));
  L.push('');

  // H6 statement
  L.push('**H6 (errors cancel).**');
  L.push('');
  scores.forEach((run, i) => {
    const s = run.find((x) => x.id === 'H6');
    if (s.outcome === 'harness_error') { L.push(`- Repeat ${i + 1}: harness_error — nothing shown.`); return; }
    const shows = s.final_verdict === 'verified' && s.first_mismatch_step !== null;
    L.push(`- Repeat ${i + 1}: final answer **${s.final_verdict}**; first flagged step: ${s.first_mismatch_step !== null ? `step ${s.first_mismatch_step} (fixture line ${s.first_mismatch_line})` : 'none'}. ${shows ? `**Yes** — the report would show "your final answer is right but step ${s.first_mismatch_step} is wrong"${s.first_mismatch_line === 1 ? '' : ` (the planted error is on line 1; the flag lands on line ${s.first_mismatch_line})`}.` : '**No** — the report would not show "final answer right but step N wrong".'}`);
  });
  L.push('');

  const drifted = scores.flatMap((run, i) => run.filter((s) => s.segmentation_drift).map((s) => ({ run: i + 1, ...s })));
  if (drifted.length) {
    L.push('Segmentation drift detail (model step → fixture line it aligned to):');
    L.push('');
    for (const d of drifted) {
      const r = runs[d.run - 1].find((x) => x.id === d.id);
      const f = FIXTURES.find((x) => x.id === d.id);
      L.push(`- Repeat ${d.run} ${d.id}: fixture has ${f.working.length} lines, model produced ${r.steps.length} steps; alignment [${d.alignment.map((a) => a ?? '∅').join(', ')}].`);
      r.steps.forEach((st) => L.push(`  - model step ${st.index} → line ${st.aligned_line ?? '∅'}: ${code(st.verbatim)}`));
      f.working.forEach((l, i) => L.push(`  - fixture line ${i + 1}: ${code(l)}`));
    }
    L.push('');
  }
  L.push('Transcription fidelity at the known-wrong line (wrong set). "Reference target" (scorer-only, uses ground truth) asks whether the model\'s claim checks the line against the same reference as the fixture\'s `error_claim`; it is not one of round 1\'s categories and changes no outcome:');
  L.push('');
  L.push(table(['Repeat', 'Fixture', 'Fidelity', 'Reference target', 'Model claim for that line', 'Fixture error_claim'],
    scores.flatMap((run, i) => run.filter((s) => s.set === 'wrong').map((s) => {
      const f = FIXTURES.find((x) => x.id === s.id);
      return [`Repeat ${i + 1}`, s.id, s.outcome === 'harness_error' ? 'harness_error' : s.fidelity, s.reference_target ?? '—', s.fidelity_step ? code(JSON.stringify(s.fidelity_step.claim)) : '—', code(JSON.stringify(f.error_claim))];
    }))));
  L.push('');
  const fps = scores.flatMap((run, i) => run.filter((s) => s.outcome === 'false_positive').map((s) => ({ run: i + 1, s, r: runs[i].find((x) => x.id === s.id) })));
  if (fps.length) {
    L.push('False-positive detail (control fixtures; what got flagged and against what):');
    L.push('');
    for (const { run, s, r } of fps) {
      const st = r.steps.find((x) => x.result.verdict === 'mismatch');
      if (st) {
        const d = st.result.firstDisagreement;
        L.push(`- Repeat ${run} ${s.id} step ${st.index} (line ${st.aligned_line ?? '∅'}) ${code(st.verbatim)} — ${st.step_kind}/${st.claim?.type}: ${code(JSON.stringify(st.claim))}; valid points ${st.result.valid}/${st.result.points}, disagreeing ${st.result.disagree}${d ? `; first disagreement at ${pointText(d.point)}: student ${fmt(d.student)}, reference ${fmt(d.reference)}` : ''}.`);
      } else {
        L.push(`- Repeat ${run} ${s.id}: final claim ${code(JSON.stringify(r.final.claim))} → mismatch.`);
      }
    }
    L.push('');
  }
  L.push('Every model step for every fixture, repeat 1 (claim type → verdict):');
  L.push('');
  for (const f of FIXTURES) {
    const r = runs[0].find((x) => x.id === f.id);
    if (r.harness_error) { L.push(`- **${f.id}**: harness_error — ${r.harness_error}`); continue; }
    L.push(`- **${f.id}**: ${r.steps.map((st) => `${st.index}→L${st.aligned_line ?? '∅'} ${st.step_kind}/${st.claim?.type ?? '?'}: ${st.result.verdict}`).join('; ')}; final ${r.final.claim?.type ?? '?'}: ${r.final.result.verdict}`);
  }
  L.push('');

  // 5. Coverage
  L.push('## 5. Coverage');
  L.push('');
  const okRuns = runs.flat().filter((r) => !r.harness_error);
  const allSteps = okRuns.flatMap((r) => r.steps || []);
  L.push(`Counts over every model step in all ${REPEATS} repeats (${allSteps.length} steps, harness_error fixtures excluded). Final claims are not included here.`);
  L.push('');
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
  L.push('Unverifiable count per fixture (steps / final claim), per repeat:');
  L.push('');
  L.push(table(['Fixture', ...Array.from({ length: REPEATS }, (_, i) => `Repeat ${i + 1}`)], FIXTURES.map((f) => [f.id, ...runs.map((run) => {
    const r = run.find((x) => x.id === f.id);
    if (r.harness_error) return 'harness_error';
    const u = r.steps.filter((st) => st.result.verdict === 'unverifiable').length;
    return `${u} / ${r.final.result.verdict === 'unverifiable' ? 'unverifiable' : 'decided'}`;
  })])));
  L.push('');
  const derivChecks = allSteps.filter((st) => st.result.derivative_path);
  const fd = derivChecks.filter((st) => st.result.derivative_path === 'finite_difference').length;
  const derivKind = allSteps.filter((st) => st.step_kind === 'derivation');
  L.push(`Derivative-based checks (derivative / antiderivative / substitution / implicit): ${derivChecks.length}; needed the finite-difference fallback: ${fd}.`);
  L.push(`Steps the model labelled \`derivation\`: ${derivKind.length}; of these math.js returned verified ${derivKind.filter((s) => s.result.verdict === 'verified').length}, mismatch ${derivKind.filter((s) => s.result.verdict === 'mismatch').length}, unverifiable ${derivKind.filter((s) => s.result.verdict === 'unverifiable').length}, none ${derivKind.filter((s) => s.result.verdict === 'none').length}.`);
  const unv = okRuns.flatMap((r, i) => [
    ...(r.steps || []).filter((st) => st.result.verdict === 'unverifiable').map((st) => ({ id: r.id, where: `step ${st.index}`, verbatim: st.verbatim, claim: st.claim, result: st.result })),
    ...(r.final && r.final.result.verdict === 'unverifiable' ? [{ id: r.id, where: 'final', verbatim: '(final claim)', claim: r.final.claim, result: r.final.result }] : []),
  ]);
  if (unv.length) {
    L.push('');
    L.push('Unverifiable steps and final claims (why the checker could not decide), deduplicated across repeats:');
    L.push('');
    const seen = new Set();
    for (const u of unv) {
      const line = `- ${u.id} ${u.where}: ${code(u.verbatim)} — ${u.claim?.type ?? '?'}: ${u.result.reason ?? `valid points ${u.result.valid}/${u.result.points}, disagreeing ${u.result.disagree}`}`;
      if (seen.has(line)) continue;
      seen.add(line);
      L.push(line);
    }
  }
  const cErr = scores.flatMap((run, i) => run.flatMap((s) => (s.checker_errors || []).map((e) => `- Repeat ${i + 1} ${s.id} ${e.where}: ${e.reason}`)));
  L.push('');
  L.push(`Claims the frozen checker could not process (it catches the exception and returns \`unverifiable\`; the pipeline did not break, so these are not harness_errors): ${cErr.length ? '' : 'none.'}`);
  if (cErr.length) { L.push(''); cErr.forEach((l) => L.push(l)); }
  L.push('');

  // 6. Error shape
  L.push('## 6. Error-shape analysis (rounds 1 and 2)');
  L.push('');
  L.push('Every step with a `mismatch` verdict, deduplicated across repeats (identical fixture, step index and transcribed claim). Report-only: `shape.js` re-evaluates student value S and reference R at the checker\'s sample points and never changes a verdict. Points with R = 0 skipped; ≥ 4 valid points required. Final claims are not included. Definite-integral and arithmetic claims have no free variable (one comparison), so they are always `insufficient_points`.');
  L.push('');
  L.push(table(['Round', 'Fixture', 'Step', 'Step text', 'Claim type', 'Shape', 'Constant', 'Repeats'],
    shapes.map((r) => [r.round, r.id, r.step, code(r.verbatim), r.claim?.type ?? '?', r.shape, r.constant ?? '—', r.repeats.join(', ')])));
  L.push('');
  const counts = {};
  for (const r of shapes) { const k = `${r.round}|${r.shape}`; counts[k] = (counts[k] || 0) + 1; }
  const shapeKinds = ['sign_flipped', 'constant_factor', 'constant_offset', 'no_simple_shape', 'insufficient_points'];
  L.push(table(['Shape', 'Round 1 rows', 'Round 2 rows'], shapeKinds.map((k) => [k, counts[`1|${k}`] || 0, counts[`2|${k}`] || 0])));
  L.push('');

  // 7. What the student would see
  L.push('## 7. What the student would see');
  L.push('');
  L.push('Repeat 1, every wrong-set fixture. Generated exactly as in round 1: rendered from checker output only (verbatim step text, math.js-computed reference, sampled values). No AI-written explanation. The heading line is fixture metadata for the reader, not part of the student-facing text.');
  L.push('');
  for (const f of wrong) {
    const r = runs[0].find((x) => x.id === f.id);
    const s = scores[0].find((x) => x.id === f.id);
    L.push(`### ${f.id} — ${s.outcome} *(fixture: ${f.error_class}; wrong at line ${f.first_wrong_step})*`);
    L.push('');
    if (s.outcome === 'harness_error') { L.push(`Nothing to show — ${s.harness_error}.`); L.push(''); continue; }
    const first = r.steps.find((st) => st.result.verdict === 'mismatch');
    if (first) L.push(diagnostic(first, `Step ${first.index}`));
    else if (r.final.result.verdict === 'mismatch') L.push(diagnostic({ verbatim: f.working[f.working.length - 1], claim: r.final.claim, result: r.final.result }, 'Your final answer'));
    else L.push('Nothing was flagged. The student would see no diagnostic.');
    L.push('');
    if (s.reference_target === 'different') {
      L.push(`> Reader note (not student-facing): the model checked this line against a different reference than the fixture's \`error_claim\` (\`${f.error_claim.type}\` of \`${f.error_claim.of ?? f.error_claim.integrand ?? f.error_claim.from}\`). The line is wrong, so the flag is right, but the "it should give" figure above is not the value this line should have.`);
      L.push('');
    }
  }

  // 8. Limitations
  L.push('## 8. Limitations');
  L.push('');
  L.push('- Still typed input — not handwriting or photos.');
  L.push('- Still author-written errors, not observed from real students — but unseen by the prompt: `segment.js` was written in round 1 before these fixtures existed and is unchanged.');
  L.push(`- One model (\`${model}\`), temperature 0. Calculus only. 14 fixtures (8 wrong, 6 controls).`);
  const identical = FIXTURES.filter((_, i) => runs.every((run) => run[i].raw !== undefined && run[i].raw === runs[0][i].raw)).length;
  L.push(`- Repeats are close to one sample: raw model output was byte-identical across all ${REPEATS} repeats for ${identical}/${FIXTURES.length} fixtures.`);
  L.push(`- Frozen-file rule: ${hashesMatch ? 'observed — `segment.js` and `claims.js` were not edited (sha256 before = after, and equal to the round-1 commit).' : '**NOT observed — hashes differ.**'} Any fixture that broke the frozen pipeline is recorded as \`harness_error\`, not fixed.`);
  L.push('- Expressions in §7 are raw `math.simplify()` output, not formatted for students. The wording template is round 1\'s harness template, not a designed product string.');
  L.push('- Equation rearrangements (moving terms, dividing both sides) are left unchecked (claim type `none`) — this covers several lines in H5, H12 and H6-style setup lines.');
  L.push('- Claims with no free variable (definite integrals, arithmetic) are one numeric comparison; error-shape analysis cannot classify them.');
  L.push('- Step alignment to fixture lines is by normalized text match (whitespace removed, case-folded; containment as fallback), same as round 1. It is a scoring aid, not product logic.');
  L.push(`- Sampling: single-variable points ${JSON.stringify(SINGLE_VAR_POINTS)}; multi-variable tuples from mulberry32 seed 0x${MULTI_VAR_SEED.toString(16)}.`);
  for (const cf of refDiffCounterfactuals(scores)) {
    L.push(`- \`ref≠\` on ${cf.id}: the model checked the line as "derivative of \`${cf.of}\`". A correct line (\`${cf.correct}\`) transcribed the same way would get **${cf.verdict}** from the checker (computed deterministically here, no model call). The model's behaviour on a correct line of this shape is untested — no control in either round has one.`);
  }
  L.push('');

  // 9. Reviewer notes
  L.push('## 9. Reviewer notes (harness author, after reading `results_holdout.json`)');
  L.push('');
  L.push(`Hand-written against the model execution of ${startedAt}. They explain outcomes above; they change no verdict or score. segment.js and claims.js were not edited in response to any of them (frozen-file rule).`);
  L.push('');
  L.push('- **H5 false positive — schema gap, not domain.** Line 1 `ln y = x ln x` is an equation that holds *because* y = x^x. The frozen schema has no claim type for "this equation follows from the given relation", so the model used `equivalence` from `log(y)` to `x*log(x)` with x and y as independent variables; math.js then samples (x, y) pairs that don\'t lie on y = x^x and disagrees. The brief anticipated `unverifiable` on H5 for domain reasons (acceptable); what happened is a `mismatch` on a correct line (not acceptable under the bar). Lines 2 and 3 and the final answer all verified. Under the product spec this would tell a student a correct step is wrong.');
  L.push('- **H10 `localized` against the wrong reference.** The prompt rule "a line giving an expression for f\'(x)… is the derivative of the ORIGINAL function" fired on the `f\'\'(x) = …` line, so the model checked it against f′ instead of f″. The student\'s line is wrong either way, so the flag is right, but the student-facing "it should give 0.435163" is f′(0.37), not f″(0.37). The final claim was transcribed the same way. See the counterfactual in §8: on a correct second-derivative answer this transcription would be a false positive.');
  L.push('- **H6 — "final right, step wrong" is shown, one line late.** The planted error is in the setup line (v = −sin x), which the prompt classifies as a substitution definition (`none`) — setup lines are invisible to this schema. The consequence is flagged on line 2 (shape: `sign_flipped`), and the later sign slip on line 5 is also flagged, while the final answer verifies. A student would see a right final answer with wrong working, pointed at line 2.');
  L.push('- **H14 — detected at the final answer, not at the miscopy.** Line 1 (the miscopied f) was labelled `none` (equation rearrangement); line 2 was faithfully checked as the derivative of the *miscopied* function and verified. Only the final claim, which the prompt ties to the original problem, caught it. The diagnostic shows the correct derivative of the real problem.');
  L.push('- **H3/H13 drift is benign.** The model split `∫ … = ∫ u du = u^2/2 + C` into a substitution step and an antiderivative step (both aligned to line 2); both verified.');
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
    const lines = ['# Check Spike, Round 2 (blind) — Report', '', `Generated ${startedAt}. **STOPPED at the self-test — no model calls were made.**`, '',
      `${selfRows.length - failed.length}/${selfRows.length} ground-truth checks passed. Failures (fixtures were not edited; claims.js is frozen):`, '',
      table(['Fixture', 'Field', 'Type', 'Expected', 'Got', 'Reason'], failed.map((r) => [r.id, r.field, r.type, r.expected, r.got, r.reason ?? '']))];
    fs.writeFileSync(REPORT_PATH, lines.join('\n') + '\n');
    for (const r of failed) console.error(`FAIL ${r.id} ${r.field}: expected ${r.expected}, got ${r.got} ${r.reason ?? ''}`);
    process.exit(1);
  }

  // --rescore: re-score and re-render from the stored single execution. No
  // model call; stored raw output and checker verdicts (runs) are reused as-is.
  const rescore = process.argv.includes('--rescore');
  let runs, model, generated, hashBefore, hashAfter, renderedAt = null;
  if (rescore) {
    const stored = JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf8'));
    ({ runs, model, generated } = stored);
    hashBefore = stored.frozen_sha256.before;
    hashAfter = stored.frozen_sha256.after;
    renderedAt = startedAt;
    console.log(`Rescoring stored execution ${generated} (no model calls)…`);
  } else {
    model = require('./segment').MODEL;
    generated = startedAt;
    hashBefore = HASH_BEFORE;
    runs = [];
    for (let i = 0; i < REPEATS; i++) {
      console.log(`Repeat ${i + 1}/${REPEATS}…`);
      runs.push(await pool(FIXTURES, CONCURRENCY, runFixture));
    }
    hashAfter = Object.fromEntries(FROZEN.map((f) => [f, sha256(f)]));
  }
  const scores = runs.map((run) => FIXTURES.map((f) => score(f, run.find((r) => r.id === f.id))));
  const results = { generated, model, frozen_sha256: { before: hashBefore, after: hashAfter }, ...(renderedAt ? { rescored: renderedAt } : {}), runs, scores };
  fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2) + '\n');
  const shapes = [...shapeRows(JSON.parse(fs.readFileSync(ROUND1_RESULTS, 'utf8')), 1), ...shapeRows(results, 2)];
  fs.writeFileSync(REPORT_PATH, buildReport({ selfRows, runs, scores, startedAt: generated, model, hashBefore, hashAfter, shapes, renderedAt }) + '\n');
  scores.forEach((run, i) => console.log(`Repeat ${i + 1}: ` + run.map((s) => `${s.id}=${s.outcome}`).join(' ')));
  console.log(`sha256 match: ${FROZEN.map((f) => `${f} ${hashBefore[f] === hashAfter[f] && hashAfter[f] === sha256(f)}`).join(', ')}`);
  console.log(`Wrote ${path.relative(process.cwd(), REPORT_PATH)} and ${path.relative(process.cwd(), RESULTS_PATH)}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
