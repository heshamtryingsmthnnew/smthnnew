// Check spike v2 — runner (BRIEF_check_spike_round3.md §5, §7, §9).
//   node scripts/spike/run_v2.js            Phase A: 29 development fixtures, fresh model calls
//   node scripts/spike/run_v2.js --reuse    re-check stored model output (only if the prompt
//                                           is byte-identical to the stored run) — tuning aid
//
// Ground truth (first_wrong_step, all_wrong_steps, error_claim, final_claim,
// final_expected) is read ONLY by the self-tests and the scorer. segment_v2()
// is called with exactly (fixture.problem, fixture.working.join('\n')).

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FROZEN_V2 = ['segment_v2.js', 'claims_v2.js'];
const sha256File = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, f))).digest('hex');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const HASH_BEFORE = Object.fromEntries(FROZEN_V2.map((f) => [f, sha256File(f)]));

const { check: checkV1, math } = require('./claims'); // frozen round-1 checker: self-tests + scoring comparisons only
const { checkWork } = require('./claims_v2');
const { classify } = require('./shape');
const { SYSTEM_PROMPT, WORKED_EXAMPLES, MODEL } = require('./segment_v2');

const ROUND1 = require('./fixtures.json');
const ROUND2 = require('./fixtures_holdout.json');
const ANNOT = require('./regression_annotations.json').all_wrong_steps;
const CONCURRENCY = 5;
const REPORT_PATH = path.join(__dirname, 'REPORT_v2_regression.md');
const RESULTS_PATH = path.join(__dirname, 'results_v2_regression.json');
const PROMPT_SHA = sha256(SYSTEM_PROMPT);

// Development set: rounds 1 and 2, with the §6 annotations and final_expected
// (round 1 has no final_expected field: wrong -> mismatch, control -> verified,
// exactly as round 1's self-test required).
const FIXTURES = [...ROUND1.map((f) => ({ ...f, round: 1 })), ...ROUND2.map((f) => ({ ...f, round: 2 }))].map((f) => ({
  ...f,
  all_wrong_steps: ANNOT[f.id],
  final_expected: f.final_expected ?? (f.set === 'wrong' ? 'mismatch' : 'verified'),
}));

// Functions used in the prompt's worked examples (checked for overlap below).
const EXAMPLE_FUNCTIONS = ['tan(3*x)', 'x^3*log(x)', '3*x^2*(x^3+1)^4', 'sqrt(x)*(x+3)^5'];
const EXAMPLE_RELATIONS = ['x^3 + y^3 - 9'];

// ── Self-tests (frozen claims.js) ───────────────────────────────────────────

function selfTests() {
  const r1 = [];
  for (const f of ROUND1) {
    const cases = f.set === 'wrong' ? [['error_claim', f.error_claim, 'mismatch'], ['final_claim', f.final_claim, 'mismatch']] : [['final_claim', f.final_claim, 'verified']];
    for (const [field, c, e] of cases) { const v = checkV1(c).verdict; r1.push({ id: f.id, field, expected: e, got: v, pass: v === e }); }
  }
  const r2 = [];
  for (const f of ROUND2) {
    const cases = [];
    if (f.set === 'wrong') cases.push(['error_claim', f.error_claim, 'mismatch']);
    cases.push(['final_claim', f.final_claim, f.final_expected]);
    for (const [field, c, e] of cases) { const v = checkV1(c).verdict; r2.push({ id: f.id, field, expected: e, got: v, pass: v === e }); }
  }
  return { r1, r2 };
}

// ── Model + checker ─────────────────────────────────────────────────────────

const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, '');
function alignStep(verbatim, lines) {
  const v = norm(verbatim);
  if (!v) return null;
  const exact = lines.findIndex((l) => norm(l) === v);
  if (exact >= 0) return exact + 1;
  let best = null, bestLen = 0;
  lines.forEach((l, i) => {
    const n = norm(l);
    if (!n) return;
    const overlap = v.includes(n) ? n.length : n.includes(v) ? v.length : 0;
    if (overlap > bestLen) { bestLen = overlap; best = i + 1; }
  });
  return best;
}

async function runFixture(fixture, stored) {
  try {
    let call;
    if (stored && stored.prompt_sha === PROMPT_SHA && stored.raw !== undefined) {
      call = { raw: stored.raw, stop_reason: stored.stop_reason, reused: true };
      try { call.parsed = require('./segment_v2').extractJson(stored.raw); } catch (e) { call.parseError = e.message; }
    } else {
      // The ONLY data passed to the model call: the problem and the working text.
      const problem = fixture.problem;
      const working = fixture.working.join('\n');
      const { segment } = require('./segment_v2');
      try { call = await segment(problem, working); } catch (e) { return { id: fixture.id, harness_error: `model call failed: ${e.message}` }; }
    }
    if (!call.parsed || !Array.isArray(call.parsed.steps)) {
      return { id: fixture.id, raw: call.raw, prompt_sha: PROMPT_SHA, stop_reason: call.stop_reason, harness_error: `unparseable model output: ${call.parseError || 'no steps array'}` };
    }
    const checked = checkWork(call.parsed);
    checked.steps.forEach((st) => { st.aligned_line = alignStep(st.verbatim, fixture.working); });
    return { id: fixture.id, raw: call.raw, prompt_sha: PROMPT_SHA, stop_reason: call.stop_reason, reused: !!call.reused, parsed: call.parsed, checked };
  } catch (e) {
    return { id: fixture.id, harness_error: `harness exception: ${e && e.message ? e.message : String(e)}` };
  }
}

async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() { while (next < items.length) { const i = next++; out[i] = await fn(items[i]); } }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

// ── Scoring (§5) — the only consumer of ground truth besides selfTests ─────

function problemTruth(f) {
  const c = f.final_claim;
  if (!c) return null;
  if (c.type === 'derivative') return { kind: 'derivative', target: math.derivative(math.parse(c.of), c.wrt || 'x').toString(), wrt: c.wrt || 'x' };
  if (c.type === 'antiderivative') return { kind: 'antiderivative', integrand: c.integrand, wrt: c.wrt || 'x' };
  if (c.type === 'definite_value') return { kind: 'definite_integral', integrand: c.integrand, wrt: c.var || 'x', a: c.a, b: c.b };
  return null; // W9, H12: final_claim is an equivalence — no derivable problem truth
}

function scoreProblem(f, p) {
  const t = problemTruth(f);
  if (!t) return { status: 'n/a', note: 'no derivable truth (legacy final_claim is an equivalence)' };
  if (!p || typeof p !== 'object') return { status: 'differs', note: 'no problem object' };
  const issues = [];
  if (p.kind !== t.kind) issues.push(`kind ${p.kind} (truth ${t.kind})`);
  try {
    if (t.kind === 'derivative') {
      let n = math.parse(String(p.expr));
      const order = Number.isInteger(p.order) ? p.order : 1;
      for (let i = 0; i < order; i++) n = math.derivative(n, p.wrt || 'x');
      const v = checkV1({ type: 'equivalence', from: t.target, to: n.toString(), vars: ['x'] }).verdict;
      if (v !== 'verified') issues.push(`target (order-${order} derivative of ${p.expr}) ${v} vs truth target ${t.target}`);
    } else {
      const v = checkV1({ type: 'equivalence', from: t.integrand, to: String(p.expr), vars: ['x'] }).verdict;
      if (v !== 'verified') issues.push(`integrand ${p.expr} ${v} vs truth ${t.integrand}`);
      if (t.kind === 'definite_integral') {
        const ok = (a, b) => { try { return Math.abs(math.evaluate(String(a)) - math.evaluate(String(b))) < 1e-9; } catch { return false; } };
        if (!ok(p.a, t.a) || !ok(p.b, t.b)) issues.push(`bounds [${p.a}, ${p.b}] vs truth [${t.a}, ${t.b}]`);
      }
    }
  } catch (e) {
    issues.push(`could not compare: ${e.message}`);
  }
  return issues.length ? { status: 'differs', note: issues.join('; ') } : { status: 'match', note: '' };
}

function score(f, r) {
  const s = { id: f.id, round: f.round, set: f.set };
  if (r.harness_error) { s.outcome = 'harness_error'; s.harness_error = r.harness_error; return s; }
  const steps = r.checked.steps;
  const lines = f.working;
  s.segmentation_drift = !(steps.length === lines.length && steps.every((st, i) => st.aligned_line === i + 1));
  s.alignment = steps.map((st) => st.aligned_line);
  const lineOf = (st) => st.aligned_line ?? st.index;
  const mism = steps.filter((st) => st.verdict === 'mismatch');
  s.flagged_lines = [...new Set(mism.map(lineOf))];
  s.first_flag_line = mism.length ? lineOf(mism[0]) : null;
  s.final_verdict = r.checked.final.verdict;
  s.final_expected = f.final_expected;
  s.final_match = s.final_verdict === f.final_expected;
  const wrongLines = f.all_wrong_steps || [];
  s.extra_flags = mism.filter((st) => !wrongLines.includes(lineOf(st))).map((st) => ({ step: st.index, line: lineOf(st), verbatim: st.verbatim, type: st.claim?.type, compared: st.compared }));
  s.unflagged_wrong_lines = wrongLines.filter((l) => !s.flagged_lines.includes(l));
  s.silent_corrections = wrongLines.filter((l) => {
    const al = steps.filter((st) => st.aligned_line === l);
    return al.some((st) => st.verdict === 'verified') && !al.some((st) => st.verdict === 'mismatch');
  }).map((l) => ({ line: l, steps: steps.filter((st) => st.aligned_line === l).map((st) => ({ verbatim: st.verbatim, claim: st.claim })) }));
  if (f.set === 'wrong') {
    if (mism.length) s.outcome = s.first_flag_line === f.first_wrong_step ? 'localized' : 'mislocalized';
    else s.outcome = s.final_verdict === 'mismatch' ? 'detected_not_localized' : 'missed';
  } else {
    s.outcome = !mism.length && s.final_verdict !== 'mismatch' ? 'clean' : 'false_positive';
  }
  s.problem_transcription = scoreProblem(f, r.parsed.problem);
  s.unverifiable = steps.filter((st) => st.verdict === 'unverifiable').map((st) => ({ step: st.index, line: lineOf(st), rule: st.rule || 'S5', reason: st.reason || `valid ${st.valid}/${st.points}, disagreeing ${st.disagree}`, verbatim: st.verbatim }));
  if (r.checked.final.verdict === 'unverifiable') s.unverifiable.push({ step: 'final', line: 'final', rule: r.checked.final.rule || 'S5', reason: r.checked.final.reason || 'insufficient points', verbatim: String(r.checked.final.result) });
  return s;
}

// ── Report ──────────────────────────────────────────────────────────────────

const fmt = (v) => (typeof v === 'number' ? String(Number(v.toPrecision(6))) : String(v));
const code = (s) => '`' + String(s).replace(/`/g, "'").replace(/\|/g, '\\|') + '`';
const table = (h, rows) => [`| ${h.join(' | ')} |`, `|${h.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const pointText = (p) => Object.entries(p).map(([k, v]) => `${k === 'yp' ? 'dy/dx' : k} = ${fmt(v)}`).join(', ');
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const VERDICT_WORD = { verified: 'correct', mismatch: 'incorrect', unverifiable: 'couldn\'t verify' };

function diagnosticLines(st) {
  const out = [`- Step ${st.index} — you wrote: ${code(st.verbatim)}.`];
  if (st.compared) out.push(`- ${cap(st.compared)}.`);
  const d = st.firstDisagreement;
  if (d) out.push(`- ${Object.keys(d.point).length ? `At ${pointText(d.point)}, your step gives` : 'Your step gives'} ${fmt(d.student)}; it should give ${fmt(d.reference)}.`);
  return out;
}

function finalLines(fin) {
  const out = [`- Final answer — you wrote ${code(fin.result)}: **${VERDICT_WORD[fin.verdict] ?? fin.verdict}**.`];
  if (fin.verdict === 'mismatch') {
    if (fin.compared) out.push(`- ${cap(fin.compared)}.`);
    const d = fin.firstDisagreement;
    if (d) out.push(`- ${Object.keys(d.point).length ? `At ${pointText(d.point)}, your answer gives` : 'Your answer gives'} ${fmt(d.student)}; it should give ${fmt(d.reference)}.`);
  } else if (fin.verdict === 'unverifiable' && fin.reason) {
    out.push(`- (${fin.reason})`);
  }
  return out;
}

function exampleOverlap() {
  const rows = [];
  for (const f of FIXTURES) {
    const c = f.final_claim;
    const fx = c?.of || c?.integrand || null;
    for (const ex of EXAMPLE_FUNCTIONS) {
      if (!fx) continue;
      const v = checkV1({ type: 'equivalence', from: fx, to: ex, vars: ['x'] }).verdict;
      if (v === 'verified') rows.push(`${f.id}: ${fx} ≡ example ${ex}`);
    }
    for (const rel of EXAMPLE_RELATIONS) {
      if (/y/.test(f.problem) && norm(f.problem).includes(norm(rel.replace(' - 9', '')))) rows.push(`${f.id}: relation overlaps example ${rel}`);
    }
  }
  return rows;
}

function buildReport({ st, runs, scores, startedAt, hashAfter, reuse }) {
  const L = [];
  const wrong = scores.filter((s) => s.set === 'wrong');
  const controls = scores.filter((s) => s.set === 'control');
  const n = (arr, o) => arr.filter((s) => s.outcome === o).length;
  const silent = scores.flatMap((s) => (s.silent_corrections || []).map((x) => ({ id: s.id, ...x })));
  const extras = scores.flatMap((s) => (s.extra_flags || []).map((x) => ({ id: s.id, ...x })));
  const runOf = (id) => runs.find((r) => r.id === id);
  const fixOf = (id) => FIXTURES.find((f) => f.id === id);

  L.push('# Check Spike v2 — Phase A Regression Report');
  L.push('');
  L.push(`${reuse ? `Model outputs from the fresh run of ${reuse.generated}; report re-rendered ${startedAt} with \`--reuse\` (no model calls; prompt hash identical)` : `Generated ${startedAt}`} by \`node scripts/spike/run_v2.js\`. Model \`${MODEL}\`, temperature 0, one call per fixture, ${FIXTURES.length} development fixtures (rounds 1 and 2). Carry-forward grading (locked 2026-11-30). Raw model output and checker output for every fixture: \`scripts/spike/results_v2_regression.json\`.`);
  L.push('');
  L.push('Development-set results: v2 was tuned on these fixtures, so this is not evidence of generalization. Phase B (blind) is the test. This report states results; it decides nothing.');
  L.push('');
  L.push(silent.length ? '## ⚠ Silent corrections' : '**Silent corrections: none.**');
  if (silent.length) { L.push(''); for (const s of silent) L.push(`- ${s.id} line ${s.line}: ${s.steps.map((x) => `${code(x.verbatim)} → ${code(JSON.stringify(x.claim))}`).join('; ')}`); }
  L.push('');

  // 1. Hashes
  L.push('## 1. Frozen v2 files (sha256)');
  L.push('');
  L.push(table(['File', 'Run start', 'Run end', 'Match'], FROZEN_V2.map((f) => [`\`scripts/spike/${f}\``, `\`${HASH_BEFORE[f]}\``, `\`${hashAfter[f]}\``, HASH_BEFORE[f] === hashAfter[f] ? 'yes' : '**NO**'])));
  L.push('');
  L.push(`Prompt (SYSTEM_PROMPT) sha256: \`${PROMPT_SHA}\`. Phase B must run against these exact hashes.`);
  L.push('');
  L.push('Freeze history (Phase A): the first freeze candidate (`claims_v2.js` `004d251a…`, same `segment_v2.js`) failed its fresh confirmation run — H3 (control) was flagged on line 2. Cause: a checker bug in an addition beyond the brief\'s table: an integrand written on the line in a substitution variable (`∫ u du`) was compared as an x-integrand without the du/dx factor. Fixed generically (any integrand written in a registered substitution variable now stands for g(u(x))·u′(x) dx — antiderivative `integrand`, `remaining` integrands, and integrand rewrites), re-frozen, and confirmed by the fresh run this report is built from. On the earlier fresh run the model had omitted the optional `integrand` field for the same line, so the bug was invisible: model output at temperature 0 varied between two runs with an identical prompt.');
  L.push('');

  // 2. Self-tests
  const p1 = st.r1.filter((r) => r.pass).length, p2 = st.r2.filter((r) => r.pass).length;
  L.push('## 2. Self-tests (frozen round-1 `claims.js`, legacy fields)');
  L.push('');
  L.push(`Round 1: ${p1}/${st.r1.length}. Round 2: ${p2}/${st.r2.length}.`);
  const fails = [...st.r1, ...st.r2].filter((r) => !r.pass);
  if (fails.length) { L.push(''); L.push(table(['Fixture', 'Field', 'Expected', 'Got'], fails.map((r) => [r.id, r.field, r.expected, r.got]))); }
  L.push('');

  // 3. Headline + §7 targets
  L.push('## 3. Headline');
  L.push('');
  L.push(table(['Set', 'Localized', 'Mislocalized', 'Detected, not localized', 'Missed', 'Controls clean', 'False positive', 'Extra flags', 'Silent corrections', 'Final verdict = final_expected', 'Segmentation drift', 'Harness error'], [
    ['Dev (29)', `${n(wrong, 'localized')}/${wrong.length}`, n(wrong, 'mislocalized'), n(wrong, 'detected_not_localized'), n(wrong, 'missed'), `${n(controls, 'clean')}/${controls.length}`, n(controls, 'false_positive'), extras.length, silent.length, `${scores.filter((s) => s.final_match).length}/${scores.length}`, scores.filter((s) => s.segmentation_drift).length, n(scores, 'harness_error')],
  ]));
  L.push('');
  const h5 = scores.find((s) => s.id === 'H5');
  const h6 = scores.find((s) => s.id === 'H6');
  const h10r = runOf('H10');
  const h10line2 = h10r && h10r.checked ? h10r.checked.steps.find((x) => x.aligned_line === 2) : null;
  L.push('§7 targets:');
  L.push('');
  L.push(table(['Target', 'Observed', 'Met'], [
    ['Controls 11/11 clean, H5 included', `${n(controls, 'clean')}/${controls.length}; H5 ${h5?.outcome}`, n(controls, 'clean') === controls.length ? 'yes' : '**no**'],
    ['Wrong 18/18 localized at first_wrong_step', `${n(wrong, 'localized')}/${wrong.length}${wrong.filter((s) => s.outcome !== 'localized').map((s) => ` — ${s.id}: ${s.outcome}`).join('')}`, n(wrong, 'localized') === wrong.length ? 'yes' : '**no**'],
    ['H6 also flags line 5', h6 ? `flagged lines [${(h6.flagged_lines || []).join(', ')}]` : '—', h6 && (h6.flagged_lines || []).includes(5) ? 'yes' : '**no**'],
    ['Extra flags: 0', String(extras.length), extras.length === 0 ? 'yes' : '**no**'],
    ['H10 line 2 checked against the derivative of the student\'s f′', h10line2 ? `${h10line2.claim?.type} basis ${h10line2.claim?.basis}: ${h10line2.compared ?? h10line2.reason}` : '—', h10line2 && h10line2.kind_of_check === 'derivative of an earlier step' && h10line2.claim?.basis === 1 ? 'yes' : '**no**'],
    ['Silent corrections: 0', String(silent.length), silent.length === 0 ? 'yes' : '**no**'],
    ['Final-answer verdicts match final_expected (incl. H6 right answer / wrong working)', `${scores.filter((s) => s.final_match).length}/${scores.length}${scores.filter((s) => !s.final_match && s.outcome !== 'harness_error').map((s) => ` — ${s.id}: ${s.final_verdict} vs ${s.final_expected}`).join('')}; H6 final ${h6?.final_verdict} with flags on [${(h6?.flagged_lines || []).join(', ')}]`, scores.every((s) => s.final_match) ? 'yes' : '**no**'],
  ]));
  L.push('');

  // 4. Per-fixture
  L.push('## 4. Per-fixture outcomes');
  L.push('');
  L.push('`flags` = fixture lines with a local mismatch. `drift` = model steps did not line up 1:1 with fixture lines.');
  L.push('');
  L.push(table(['Fixture', 'Set', 'Wrong lines (§6)', 'Outcome', 'Flags', 'Final verdict (expected)', 'Notes'], scores.map((s) => {
    const f = fixOf(s.id);
    if (s.outcome === 'harness_error') return [s.id, s.set, JSON.stringify(f.all_wrong_steps), 'harness_error', '—', '—', s.harness_error];
    const notes = [s.segmentation_drift ? `drift [${s.alignment.map((a) => a ?? '∅').join(', ')}]` : null, s.unflagged_wrong_lines.length ? `unflagged wrong line(s) ${s.unflagged_wrong_lines.join(', ')}` : null].filter(Boolean).join('; ');
    return [s.id, s.set, JSON.stringify(f.all_wrong_steps), s.outcome, `[${s.flagged_lines.join(', ')}]`, `${s.final_verdict}${s.final_match ? '' : ` **(expected ${s.final_expected})**`}`, notes || ''];
  })));
  L.push('');
  L.push('Every step, by fixture (line → claim type: verdict):');
  L.push('');
  for (const r of runs) {
    if (r.harness_error) { L.push(`- **${r.id}**: harness_error — ${r.harness_error}`); continue; }
    L.push(`- **${r.id}**: ${r.checked.steps.map((st) => `L${st.aligned_line ?? '∅'} ${st.claim?.type ?? '?'}${st.claim?.basis !== undefined ? `←${st.claim.basis}` : ''}: ${st.verdict}${st.rule ? ` (${st.rule})` : ''}`).join('; ')}; final: ${r.checked.final.verdict}`);
  }
  L.push('');

  // 5. Extra flags
  L.push('## 5. Extra flags (local mismatches on lines not in all_wrong_steps)');
  L.push('');
  if (!extras.length) L.push('None.');
  else for (const e of extras) L.push(`- ${e.id} line ${e.line} (step ${e.step}, ${e.type}): ${code(e.verbatim)} — checked against ${e.compared}`);
  L.push('');

  // 6. Final-answer verdicts
  L.push('## 6. Final-answer verdicts');
  L.push('');
  L.push(table(['Fixture', 'Final answer (as transcribed)', 'Verdict', 'Expected', 'Match'], scores.filter((s) => s.outcome !== 'harness_error').map((s) => [s.id, code(runOf(s.id).checked.final.result), VERDICT_WORD[s.final_verdict] ?? s.final_verdict, VERDICT_WORD[s.final_expected], s.final_match ? 'yes' : '**no**'])));
  L.push('');

  // 7. Problem transcription
  L.push('## 7. Problem transcription');
  L.push('');
  L.push('Model `problem` vs truth derived from each fixture\'s legacy `final_claim`. Derivative problems compare the target (the order-th derivative of the transcribed expr) with d/dx of the legacy `of`, which covers expr and order together; integrals compare the integrand by sampling and the bounds numerically. W9 and H12 have no derivable truth (legacy final claim is an equivalence): n/a. Definitions are listed for review; none is derivable from the legacy fields.');
  L.push('');
  L.push(table(['Fixture', 'Model problem', 'Result', 'Note'], scores.filter((s) => s.outcome !== 'harness_error').map((s) => {
    const p = runOf(s.id).parsed.problem || {};
    const desc = `${p.kind}: ${p.expr ?? p.relation ?? '—'}${p.order && p.order !== 1 ? `, order ${p.order}` : ''}${p.a != null ? `, [${p.a}, ${p.b}]` : ''}${p.definitions && Object.keys(p.definitions).length ? `, definitions ${JSON.stringify(p.definitions)}` : ''}`;
    return [s.id, code(desc), s.problem_transcription.status, s.problem_transcription.note];
  })));
  L.push('');

  // 8. Unverifiable
  L.push('## 8. Unverifiable lines by safety rule');
  L.push('');
  const unv = scores.flatMap((s) => (s.unverifiable || []).map((u) => ({ id: s.id, ...u })));
  if (!unv.length) L.push('None.');
  else {
    const byRule = {};
    for (const u of unv) (byRule[u.rule] = byRule[u.rule] || []).push(u);
    for (const [rule, list] of Object.entries(byRule).sort()) {
      L.push(`**${rule}** (${list.length}):`);
      for (const u of list) L.push(`- ${u.id} ${u.step === 'final' ? 'final answer' : `line ${u.line} (step ${u.step})`}: ${code(u.verbatim)} — ${u.reason}`);
      L.push('');
    }
  }
  L.push('');

  // 9. Coverage by claim type
  const allSteps = runs.filter((r) => !r.harness_error).flatMap((r) => r.checked.steps);
  const types = [...new Set(allSteps.map((x) => x.claim?.type ?? '(missing)'))];
  L.push('## 9. Coverage by claim type');
  L.push('');
  L.push(table(['claim type', 'steps', 'verified', 'mismatch', 'unverifiable', 'none'], types.map((t) => {
    const sub = allSteps.filter((x) => (x.claim?.type ?? '(missing)') === t);
    return [t, sub.length, ...['verified', 'mismatch', 'unverifiable', 'none'].map((v) => sub.filter((x) => x.verdict === v).length)];
  })));
  L.push('');

  // 10. Error shape
  L.push('## 10. Error-shape analysis (v2 local mismatches, via `shape.js`)');
  L.push('');
  L.push('Report-only. Each v2 mismatch carries a legacy-format equivalence claim (reference vs the student\'s value, both built by the checker) that `shape.js` classifies; numeric (single-comparison) and implicit on-the-curve checks have none and show n/a.');
  L.push('');
  const shapeRows = [];
  for (const r of runs) {
    if (r.harness_error) continue;
    for (const stp of r.checked.steps.filter((x) => x.verdict === 'mismatch')) {
      const cl = stp.shape_claim ? classify(stp.shape_claim) : null;
      shapeRows.push([r.id, `line ${stp.aligned_line ?? '∅'}`, code(stp.verbatim), stp.claim?.type, cl ? cl.shape : 'n/a', cl && cl.constant !== null ? cl.constant : '—']);
    }
  }
  L.push(table(['Fixture', 'Line', 'Step text', 'Claim type', 'Shape', 'Constant'], shapeRows));
  L.push('');

  // 11. What the student would see
  L.push('## 11. What the student would see');
  L.push('');
  L.push('Every wrong fixture. Rendered from checker output only: verbatim step text, the checker-built comparison, sampled values, and the final-answer verdict. No AI-written text. Headings are fixture metadata for the reader.');
  L.push('');
  for (const s of wrong) {
    const f = fixOf(s.id);
    const r = runOf(s.id);
    L.push(`### ${s.id} — ${s.outcome} *(fixture: ${f.error_class}; wrong lines ${JSON.stringify(f.all_wrong_steps)})*`);
    L.push('');
    if (s.outcome === 'harness_error') { L.push(`Nothing to show — ${s.harness_error}.`); L.push(''); continue; }
    const flagged = r.checked.steps.filter((x) => x.verdict === 'mismatch');
    if (!flagged.length) L.push('- No line was flagged.');
    for (const stp of flagged) L.push(...diagnosticLines(stp));
    L.push(...finalLines(r.checked.final));
    L.push('');
  }

  // 12. Prompt worked examples
  L.push('## 12. Prompt worked examples');
  L.push('');
  for (const ex of WORKED_EXAMPLES) L.push(`- ${ex}`);
  const ov = exampleOverlap();
  L.push('');
  L.push(ov.length ? `**Overlap found:** ${ov.join('; ')}` : `Overlap check: each example function was compared by sampling with every fixture's legacy \`of\`/\`integrand\` (frozen \`claims.js\` equivalence), and the example relation with every implicit problem — no overlap.`);
  L.push('');

  // 13. Limitations
  L.push('## 13. Limitations and notes');
  L.push('');
  L.push('- Development set: v2 was built and tuned on these 29 fixtures. Nothing here measures generalization.');
  L.push('- Typed input; author-written errors; one model, temperature 0, one call per fixture.');
  L.push('- Temperature 0 is not fully deterministic here: across fresh runs with the identical prompt, the model transcribed H3 line 2 differently (with and without the optional `integrand` field). A single clean run is one sample; Phase B\'s variants are the real samples.');
  L.push('- Known limitation (brief §4, not fixed): a line combining earlier sub-term results (a sum of separately differentiated pieces) is checked against the true derivative, so a consequence of a sub-term error can be flagged twice.');
  L.push('- Explicit-problem `equation` lines (logarithmic differentiation) are checked against the problem\'s `definitions` (truth), not against the previous line — per the brief\'s table. They carry no value forward.');
  L.push('- Implicit problems are sampled on the curve F(x, y) = 0 (roots found by scanning y ∈ [−12, 12] and bisecting at each of the 12 single-variable x points; up to 12 points), so an answer that is equal only on the curve is not flagged.');
  L.push('- Additions beyond the brief\'s §4 table: `antiderivative` accepts an optional `integrand` when the line itself writes the integral ("∫ g dx = …"): the result is checked against g, and g against the basis integrand. A `rewrite` whose basis is an antiderivative step is checked by differentiation (antiderivatives may differ by a constant). `parts_apply` with no remaining integral and a `substitution_setup` with nothing to check are S1 (unverifiable).');
  L.push('- Expressions in §11 are raw `math.simplify()` output, not formatted for students; the wording is a harness template, not a designed product string.');
  L.push('- Step alignment to fixture lines is by normalized text match (same rule as rounds 1–2), a scoring aid only.');
  L.push('');
  return L.join('\n');
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const startedAt = new Date().toISOString();
  const st = selfTests();
  const p1 = st.r1.filter((r) => r.pass).length, p2 = st.r2.filter((r) => r.pass).length;
  console.log(`Self-tests: round 1 ${p1}/${st.r1.length}, round 2 ${p2}/${st.r2.length}`);
  if (p1 !== st.r1.length || p2 !== st.r2.length) {
    for (const r of [...st.r1, ...st.r2].filter((x) => !x.pass)) console.error(`FAIL ${r.id} ${r.field}: expected ${r.expected}, got ${r.got}`);
    process.exit(1);
  }
  const reuse = process.argv.includes('--reuse');
  let stored = {};
  let storedGenerated = null;
  if (reuse && fs.existsSync(RESULTS_PATH)) {
    const prev = JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf8'));
    storedGenerated = prev.model_outputs_generated || prev.generated;
    for (const r of prev.runs) stored[r.id] = r;
  }
  const runs = await pool(FIXTURES, CONCURRENCY, (f) => runFixture(f, stored[f.id]));
  const reusedCount = runs.filter((r) => r.reused).length;
  const scores = FIXTURES.map((f) => score(f, runs.find((r) => r.id === f.id)));
  const hashAfter = Object.fromEntries(FROZEN_V2.map((f) => [f, sha256File(f)]));
  const allReused = reusedCount === runs.length && storedGenerated;
  fs.writeFileSync(RESULTS_PATH, JSON.stringify({ generated: startedAt, model_outputs_generated: allReused ? storedGenerated : startedAt, model: MODEL, prompt_sha: PROMPT_SHA, frozen_sha256: { start: HASH_BEFORE, end: hashAfter }, reused_model_outputs: reusedCount, runs, scores }, null, 2) + '\n');
  fs.writeFileSync(REPORT_PATH, buildReport({ st, runs, scores, startedAt, hashAfter, reuse: allReused ? { generated: storedGenerated } : null }) + '\n');
  for (const s of scores) {
    console.log(`${s.id.padEnd(4)} ${String(s.outcome).padEnd(22)} flags [${(s.flagged_lines || []).join(',')}] final ${s.final_verdict}${s.final_match ? '' : ` (exp ${s.final_expected})`}${s.extra_flags?.length ? ` EXTRA ${s.extra_flags.map((e) => e.line).join(',')}` : ''}${s.silent_corrections?.length ? ' SILENT' : ''}${s.problem_transcription?.status === 'differs' ? ` PROB: ${s.problem_transcription.note}` : ''}${s.unverifiable?.length ? ` UNV ${s.unverifiable.map((u) => `${u.line}:${u.rule}`).join(',')}` : ''}${s.harness_error ? ` ${s.harness_error}` : ''}`);
  }
  console.log(`model outputs reused: ${reusedCount}/${runs.length}`);
  console.log(`v2 hashes: ${FROZEN_V2.map((f) => `${f} ${hashAfter[f].slice(0, 12)}`).join(', ')}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
