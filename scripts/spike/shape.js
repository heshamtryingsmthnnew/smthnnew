// Check spike — error-shape analysis (report-only). BRIEF_check_spike_blind.md §4.
//
// For a step the checker marked `mismatch`, re-evaluate the student's value S
// and the reference value R at every sample point and classify how they differ:
//   sign_flipped     — S/R = -1 at every valid point
//   constant_factor  — S/R = k (k ≠ ±1) at every valid point
//   constant_offset  — S - R = c at every valid point
//   no_simple_shape  — anything else
//   insufficient_points — fewer than 4 valid points (R = 0 points skipped)
//
// This NEVER changes a verdict and never feeds back into claims.js. claims.js
// does not export its per-claim S/R evaluators, so they are re-implemented
// here (same sample points, same tolerance, same derivative paths), using
// only what claims.js exports (math, SINGLE_VAR_POINTS, multiVarTuples).
// claims.js is frozen and is not edited.
//
//   node scripts/spike/shape.js   → prints the shape table for round 1
//                                   (results.json) and round 2
//                                   (results_holdout.json, if present).

'use strict';

const fs = require('fs');
const path = require('path');
const { math, SINGLE_VAR_POINTS, multiVarTuples } = require('./claims');

// Mirrors claims.js constants (not exported there).
const MIN_VALID_POINTS = 4;
const SYMBOLIC_REL_TOL = 1e-6;
const ABS_TOL = 1e-9;
const FD_STEP = 1e-5;
const FD_REL_TOL = 1e-4;
const RESERVED_SYMBOLS = new Set(['e', 'E', 'pi', 'PI', 'i', 'Infinity', 'NaN', 'true', 'false', 'tau', 'phi']);

const stripConstant = (s) => String(s).replace(/\s*\+\s*C\s*$/, '');
function parse(s) {
  if (s === undefined || s === null || String(s).trim() === '') throw new Error('empty expression');
  return math.parse(String(s));
}
function freeSymbols(node) {
  const names = new Set();
  node.traverse((n, p, parent) => {
    if (!n.isSymbolNode) return;
    if (parent && parent.isFunctionNode && p === 'fn') return;
    if (RESERVED_SYMBOLS.has(n.name)) return;
    names.add(n.name);
  });
  return [...names];
}
const union = (...lists) => [...new Set(lists.flat())];
const realOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
function evaluator(node) {
  const compiled = node.compile();
  return (scope) => { try { return realOrNull(compiled.evaluate({ ...scope })); } catch { return null; } };
}
const agrees = (a, b, relTol) => Math.abs(a - b) <= Math.max(ABS_TOL, relTol * Math.max(Math.abs(a), Math.abs(b)));
function derivativeOf(exprNode, wrt) {
  try {
    return { fn: evaluator(math.derivative(exprNode, wrt)), path: 'symbolic' };
  } catch {
    const f = evaluator(exprNode);
    return {
      path: 'finite_difference',
      fn: (scope) => {
        const x = scope[wrt];
        const a = f({ ...scope, [wrt]: x + FD_STEP });
        const b = f({ ...scope, [wrt]: x - FD_STEP });
        return a === null || b === null ? null : realOrNull((a - b) / (2 * FD_STEP));
      },
    };
  }
}

// Returns { student, reference, vars, relTol } for a claim, mirroring claims.js.
// null for claim types with no free variable (definite_*), which can only ever
// have one comparison and so are always insufficient_points.
function evaluators(c) {
  switch (c.type) {
    case 'equivalence': {
      const from = parse(c.from), to = parse(c.to);
      const vars = Array.isArray(c.vars) && c.vars.length ? union(c.vars, freeSymbols(from), freeSymbols(to)) : union(freeSymbols(from), freeSymbols(to));
      return { student: evaluator(to), reference: evaluator(from), vars, relTol: SYMBOLIC_REL_TOL };
    }
    case 'derivative': {
      const wrt = c.wrt || 'x';
      const of = parse(c.of), result = parse(stripConstant(c.result));
      const d = derivativeOf(of, wrt);
      return { student: evaluator(result), reference: d.fn, vars: union([wrt], freeSymbols(of), freeSymbols(result)), relTol: d.path === 'symbolic' ? SYMBOLIC_REL_TOL : FD_REL_TOL };
    }
    case 'antiderivative': {
      const wrt = c.wrt || 'x';
      const integrand = parse(c.integrand), result = parse(stripConstant(c.result));
      const d = derivativeOf(result, wrt);
      const remaining = Array.isArray(c.remaining) ? c.remaining : [];
      const remFns = remaining.map((t) => {
        const coef = evaluator(parse(t.coef ?? '1')), g = evaluator(parse(t.integrand));
        return (s) => { const k = coef(s), v = g(s); return k === null || v === null ? null : k * v; };
      });
      const student = (s) => {
        let v = d.fn(s);
        if (v === null) return null;
        for (const f of remFns) { const t = f(s); if (t === null) return null; v += t; }
        return v;
      };
      const vars = union([wrt], freeSymbols(integrand), freeSymbols(result), remaining.flatMap((t) => freeSymbols(parse(t.integrand))));
      return { student, reference: evaluator(integrand), vars, relTol: d.path === 'symbolic' ? SYMBOLIC_REL_TOL : FD_REL_TOL };
    }
    case 'substitution': {
      const uName = c.u_var || 'u';
      const integrandX = parse(c.integrand_x);
      const xVars = freeSymbols(integrandX);
      const xName = c.wrt || (xVars.length === 1 ? xVars[0] : 'x');
      const uExpr = parse(c.u), integrandU = parse(c.integrand_u);
      const backSub = integrandU.transform((n) => (n.isSymbolNode && n.name === uName ? uExpr : n));
      const du = derivativeOf(uExpr, xName), back = evaluator(backSub);
      const student = (s) => { const a = back(s), b = du.fn(s); return a === null || b === null ? null : a * b; };
      return { student, reference: evaluator(integrandX), vars: union([xName], xVars, freeSymbols(backSub)), relTol: du.path === 'symbolic' ? SYMBOLIC_REL_TOL : FD_REL_TOL };
    }
    case 'implicit_derivative': {
      const wrt = c.wrt || 'x', dep = c.dep || 'y';
      const F = parse(c.expr), result = parse(c.result);
      const Fx = derivativeOf(F, wrt), Fy = derivativeOf(F, dep);
      const reference = (s) => { const a = Fx.fn(s), b = Fy.fn(s); return a === null || b === null || typeof s.yp !== 'number' ? null : a + b * s.yp; };
      const sym = Fx.path === 'symbolic' && Fy.path === 'symbolic';
      return { student: evaluator(result), reference, vars: union([wrt, dep, 'yp'], freeSymbols(F), freeSymbols(result)), relTol: sym ? SYMBOLIC_REL_TOL : FD_REL_TOL };
    }
    case 'implicit_slope': {
      const wrt = c.wrt || 'x', dep = c.dep || 'y';
      const F = parse(c.expr), result = parse(c.result);
      const Fx = derivativeOf(F, wrt), Fy = derivativeOf(F, dep);
      const reference = (s) => { const a = Fx.fn(s), b = Fy.fn(s); return a === null || b === null || b === 0 ? null : realOrNull(-a / b); };
      const sym = Fx.path === 'symbolic' && Fy.path === 'symbolic';
      return { student: evaluator(result), reference, vars: union([wrt, dep], freeSymbols(F), freeSymbols(result)), relTol: sym ? SYMBOLIC_REL_TOL : FD_REL_TOL };
    }
    case 'evaluation': {
      const expr = parse(c.expr), value = parse(c.value);
      return { student: evaluator(value), reference: evaluator(expr), vars: union(freeSymbols(expr), freeSymbols(value)), relTol: SYMBOLIC_REL_TOL };
    }
    default:
      return null; // definite_equivalence / definite_value: no free variable, one comparison only
  }
}

function pointsFor(vars) {
  if (vars.length === 0) return [{}];
  if (vars.length === 1) return SINGLE_VAR_POINTS.map((p) => ({ [vars[0]]: p }));
  return multiVarTuples(vars.length).map((t) => Object.fromEntries(vars.map((v, i) => [v, t[i]])));
}

const sig4 = (v) => Number(v.toPrecision(4));

// classify(claim) → { shape, constant, valid, note }
function classify(claim) {
  let ev;
  try { ev = evaluators(claim); } catch (e) { return { shape: 'insufficient_points', constant: null, valid: 0, note: `could not evaluate: ${e.message}` }; }
  if (!ev) return { shape: 'insufficient_points', constant: null, valid: claim?.type?.startsWith('definite') ? 1 : 0, note: 'single comparison (no free variable)' };
  const pairs = [];
  for (const scope of pointsFor(ev.vars)) {
    const S = ev.student(scope), R = ev.reference(scope);
    if (S === null || R === null) continue;
    if (Math.abs(R) <= ABS_TOL) continue; // skip R = 0
    pairs.push({ S, R });
  }
  if (ev.vars.length === 0 || pairs.length < MIN_VALID_POINTS) {
    return { shape: 'insufficient_points', constant: null, valid: pairs.length, note: ev.vars.length === 0 ? 'single comparison (no free variable)' : null };
  }
  const ratios = pairs.map((p) => p.S / p.R);
  const diffs = pairs.map((p) => p.S - p.R);
  if (ratios.every((k) => agrees(k, -1, ev.relTol))) return { shape: 'sign_flipped', constant: -1, valid: pairs.length };
  const k0 = ratios[0];
  if (ratios.every((k) => agrees(k, k0, ev.relTol)) && !agrees(k0, 1, ev.relTol) && !agrees(k0, -1, ev.relTol)) {
    return { shape: 'constant_factor', constant: sig4(k0), valid: pairs.length };
  }
  const c0 = diffs[0];
  if (diffs.every((c) => agrees(c, c0, ev.relTol))) return { shape: 'constant_offset', constant: sig4(c0), valid: pairs.length };
  return { shape: 'no_simple_shape', constant: null, valid: pairs.length };
}

// Every mismatch step in a results file, deduplicated across repeats by
// (fixture, step index, claim). Returns rows sorted by fixture order.
function shapeRows(results, round) {
  const map = new Map();
  results.runs.forEach((run, ri) => {
    for (const r of run) {
      for (const st of r.steps || []) {
        if (st.result?.verdict !== 'mismatch') continue;
        const key = `${r.id}|${st.index}|${JSON.stringify(st.claim)}`;
        if (!map.has(key)) map.set(key, { round, id: r.id, step: st.index, verbatim: st.verbatim, claim: st.claim, repeats: [], ...classify(st.claim) });
        map.get(key).repeats.push(ri + 1);
      }
    }
  });
  const order = results.runs[0].map((r) => r.id);
  return [...map.values()].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id) || a.step - b.step);
}

module.exports = { classify, shapeRows };

if (require.main === module) {
  for (const [file, round] of [['results.json', 1], ['results_holdout.json', 2]]) {
    const p = path.join(__dirname, file);
    if (!fs.existsSync(p)) continue;
    for (const row of shapeRows(JSON.parse(fs.readFileSync(p, 'utf8')), round)) {
      console.log(`R${row.round} ${row.id} step ${row.step} [repeats ${row.repeats.join(',')}]: ${row.shape}${row.constant !== null ? ` (${row.constant})` : ''}`);
    }
  }
}
