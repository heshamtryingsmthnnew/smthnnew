// Check spike v2 — carry-forward checker (BRIEF_check_spike_round3.md §4).
//
// math.js is the ONLY correctness authority here. Nothing in this file calls
// a model. The model supplies only what each line says plus a pointer
// ("basis") to the line it continues from; every reference below is built
// by this file from the transcribed problem and the student's own earlier
// lines (carry-forward grading, locked 2026-11-30).
//
// checkWork(parsed) -> { problem, steps: [{ index, claim, verdict, ... }], final }
// Verdicts: 'verified' | 'mismatch' | 'unverifiable' | 'none'.
// Safety rules S1–S4 (and parse failures) return 'unverifiable' with a
// recorded rule + reason — never 'mismatch'. S5 = round 1's verdict rule.

'use strict';

const { math, SINGLE_VAR_POINTS } = require('./claims'); // frozen round-1 helpers (exports only)

// ── Constants (same values as round 1's claims.js) ──────────────────────────
const MIN_VALID_POINTS = 4;
const MIN_DISAGREEING_FOR_MISMATCH = 2;
const SYMBOLIC_REL_TOL = 1e-6;
const ABS_TOL = 1e-9;
const FD_STEP = 1e-5;
const FD_REL_TOL = 1e-4;
const SIMPSON_N = 2000;
const RESERVED = new Set(['e', 'E', 'pi', 'PI', 'i', 'Infinity', 'NaN', 'true', 'false', 'tau', 'phi']);

// Implicit problems are sampled ON the curve F(x, y) = 0.
const CURVE_Y_RANGE = 12;
const CURVE_Y_STEP = 0.05;
const CURVE_MAX_POINTS = 12;

class Unverifiable extends Error {
  constructor(rule, reason) { super(reason); this.rule = rule; }
}
const S1 = (r) => new Unverifiable('S1', r);
const S2 = (r) => new Unverifiable('S2', r);
const S3 = (r) => new Unverifiable('S3', r);
const S4 = (r) => new Unverifiable('S4', r);

// ── Expression helpers ──────────────────────────────────────────────────────

const stripC = (s) => String(s).replace(/\s*\+\s*C\s*$/, '');

function parse(s, what = 'expression') {
  if (s === undefined || s === null || String(s).trim() === '') throw S1(`${what} missing`);
  try { return math.parse(stripC(s)); } catch (e) { throw new Unverifiable('parse', `could not parse ${what} "${s}": ${e.message}`); }
}

function freeSymbols(node) {
  const names = new Set();
  node.traverse((n, p, parent) => {
    if (!n.isSymbolNode) return;
    if (parent && parent.isFunctionNode && p === 'fn') return;
    if (RESERVED.has(n.name)) return;
    names.add(n.name);
  });
  return [...names];
}

function substitute(node, map) {
  if (!Object.keys(map).length) return node;
  return node.transform((n, p, parent) => {
    if (n.isSymbolNode && !(parent && parent.isFunctionNode && p === 'fn') && Object.prototype.hasOwnProperty.call(map, n.name)) {
      return new math.ParenthesisNode(map[n.name]);
    }
    return n;
  });
}

const realOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function evaluator(node) {
  const compiled = node.compile();
  return (scope) => { try { return realOrNull(compiled.evaluate({ ...scope })); } catch { return null; } };
}

const agrees = (a, b, relTol) => Math.abs(a - b) <= Math.max(ABS_TOL, relTol * Math.max(Math.abs(a), Math.abs(b)));

function display(node) {
  if (!node) return null;
  try { return math.simplify(node).toString(); } catch { return node.toString(); }
}

// d/dv node: symbolic first, central difference fallback.
function deriv(node, v) {
  try {
    const d = math.derivative(node, v);
    return { node: d, fn: evaluator(d), fd: false };
  } catch {
    const f = evaluator(node);
    return {
      node: null, fd: true,
      fn: (s) => {
        const a = f({ ...s, [v]: s[v] + FD_STEP });
        const b = f({ ...s, [v]: s[v] - FD_STEP });
        return a === null || b === null ? null : realOrNull((a - b) / (2 * FD_STEP));
      },
    };
  }
}

function nthDeriv(node, v, n) {
  let cur = { node, fn: evaluator(node), fd: false };
  for (let i = 0; i < n; i++) {
    if (!cur.node) throw S1('higher derivative not available symbolically');
    const d = deriv(cur.node, v);
    cur = { node: d.node, fn: d.fn, fd: cur.fd || d.fd };
  }
  return cur;
}

function numberOf(s, what) {
  const node = parse(s, what);
  const extra = freeSymbols(node);
  if (extra.length) throw S4(`${what} "${s}" contains variable(s) ${extra.join(', ')}`);
  const v = evaluator(node)({});
  if (v === null) throw S1(`${what} "${s}" has no real value`);
  return v;
}

function simpson(fn, v, a, b) {
  const h = (b - a) / SIMPSON_N;
  let sum = 0;
  for (let i = 0; i <= SIMPSON_N; i++) {
    const y = fn({ [v]: a + i * h });
    if (y === null) return null;
    sum += y * (i === 0 || i === SIMPSON_N ? 1 : i % 2 === 1 ? 4 : 2);
  }
  return (h / 3) * sum;
}

// ── Comparison (S5: round 1's verdict rule, unchanged) ──────────────────────

function compare(student, reference, points, relTol) {
  let valid = 0, disagree = 0, firstDisagreement = null;
  for (const scope of points) {
    const s = student(scope);
    const r = reference(scope);
    if (s === null || r === null) continue;
    valid++;
    if (!agrees(s, r, relTol)) {
      disagree++;
      if (!firstDisagreement) firstDisagreement = { point: scope, student: s, reference: r };
    }
  }
  const single = points.length === 1 && Object.keys(points[0]).length === 0;
  let verdict;
  if (single) verdict = valid === 1 ? (disagree === 0 ? 'verified' : 'mismatch') : 'unverifiable';
  else if (valid >= MIN_VALID_POINTS && disagree === 0) verdict = 'verified';
  else if (valid >= MIN_VALID_POINTS && disagree >= MIN_DISAGREEING_FOR_MISMATCH) verdict = 'mismatch';
  else verdict = 'unverifiable';
  return { verdict, valid, disagree, points: points.length, firstDisagreement, single };
}

const xPoints = (v) => SINGLE_VAR_POINTS.map((p) => ({ [v]: p }));
const NO_VARS = [{}];

// Combine sub-checks: any mismatch -> mismatch; else any unverifiable -> unverifiable.
function combine(subs) {
  const m = subs.find((s) => s.verdict === 'mismatch');
  if (m) return { verdict: 'mismatch', failed: m };
  const u = subs.find((s) => s.verdict === 'unverifiable');
  if (u) return { verdict: 'unverifiable', failed: u };
  return { verdict: 'verified', failed: null };
}

// ── The checker ─────────────────────────────────────────────────────────────

function checkWork(parsed) {
  const P = normalizeProblem(parsed && parsed.problem);
  const ctx = {
    P,
    values: new Map(),      // step index -> value record (or null)
    claims: new Map(),      // step index -> claim (for setup lookups)
    subs: {},               // registered substitution vars: name -> node in x
    parts: new Map(),       // step index -> { u, dv, du, v } nodes
  };
  if (P.ok) ctx.values.set(0, problemValue(P));

  const steps = (Array.isArray(parsed && parsed.steps) ? parsed.steps : []).map((s, i) => {
    const index = Number.isInteger(s && s.index) ? s.index : i + 1;
    const claim = s && s.claim ? s.claim : null;
    let out;
    try {
      out = checkClaim(claim, index, ctx);
    } catch (e) {
      if (e instanceof Unverifiable) out = { verdict: 'unverifiable', rule: e.rule, reason: e.message, value: null };
      else out = { verdict: 'unverifiable', rule: 'internal', reason: `checker exception: ${e.message}`, value: null };
    }
    if (claim && !ctx.values.has(index)) ctx.values.set(index, out.value ?? null);
    if (claim) ctx.claims.set(index, claim);
    const { value, ...rest } = out;
    return { index, verbatim: s && s.verbatim != null ? s.verbatim : '', step_kind: s && s.step_kind ? s.step_kind : null, claim, value_class: value ? value.cls : null, ...rest };
  });

  let final;
  try {
    final = checkFinal(parsed && parsed.final_answer, ctx);
  } catch (e) {
    final = e instanceof Unverifiable ? { verdict: 'unverifiable', rule: e.rule, reason: e.message } : { verdict: 'unverifiable', rule: 'internal', reason: `checker exception: ${e.message}` };
  }
  final.result = parsed && parsed.final_answer ? parsed.final_answer.result ?? null : null;
  return { problem: P.summary, steps, final };
}

// ── Problem (V(0)) ──────────────────────────────────────────────────────────

function normalizeProblem(p) {
  const out = { ok: false, summary: p || null };
  if (!p || typeof p !== 'object') { out.reason = 'no problem object'; return out; }
  out.kind = p.kind;
  out.wrt = p.wrt || 'x';
  out.order = Number.isInteger(p.order) && p.order >= 1 ? p.order : 1;
  out.dep = p.dep || 'y';
  out.defs = {};
  try {
    if (p.definitions && typeof p.definitions === 'object') {
      for (const [k, v] of Object.entries(p.definitions)) if (v !== null && v !== undefined && String(v).trim() !== '') out.defs[k] = parse(v, `definition of ${k}`);
    }
    if (out.defs[out.dep] || out.defs.y) {
      const yName = out.defs[out.dep] ? out.dep : 'y';
      const d = deriv(out.defs[yName], out.wrt);
      if (d.node) out.defs.yp = d.node;
    }
    if (['derivative', 'antiderivative', 'definite_integral'].includes(p.kind)) {
      out.expr = parse(p.expr, 'problem expression');
      const extra = freeSymbols(out.expr).filter((v) => v !== out.wrt);
      if (extra.length) throw S4(`problem expression contains ${extra.join(', ')}`);
    }
    if (p.kind === 'definite_integral') {
      out.a = numberOf(p.a, 'lower bound');
      out.b = numberOf(p.b, 'upper bound');
    }
    if (p.kind === 'implicit_derivative') {
      out.relation = parse(p.relation, 'problem relation');
      out.curve = curvePoints(out.relation, out.wrt, out.dep);
      const Fx = deriv(out.relation, out.wrt);
      const Fy = deriv(out.relation, out.dep);
      out.slope = (s) => { const a = Fx.fn(s), b = Fy.fn(s); return a === null || b === null || Math.abs(b) < 1e-12 ? null : realOrNull(-a / b); };
      out.slopeNode = Fx.node && Fy.node ? math.parse(`-(${Fx.node.toString()}) / (${Fy.node.toString()})`) : null;
      out.slopeFd = Fx.fd || Fy.fd;
    }
    out.ok = true;
  } catch (e) {
    out.reason = e.message;
  }
  return out;
}

function problemValue(P) {
  switch (P.kind) {
    case 'derivative': return { cls: 'fn', node: P.expr, order: 0, label: 'the problem\'s function' };
    case 'antiderivative': return { cls: 'integrand', node: P.expr, fn: evaluator(P.expr), var: P.wrt, label: 'the problem\'s integral' };
    case 'definite_integral': {
      const I = simpson(evaluator(P.expr), P.wrt, P.a, P.b);
      return { cls: 'number', value: I, integrandNode: P.expr, integrandFn: evaluator(P.expr), var: P.wrt, label: "the problem's integral" };
    }
    case 'implicit_derivative': return { cls: 'slope', fn: P.slope, node: P.slopeNode, fd: P.slopeFd, label: 'the problem\'s equation' };
    default: return null;
  }
}

// Points (x, y) on F(x, y) = 0: scan y for sign changes, bisect.
function curvePoints(F, xv, yv) {
  const f = evaluator(F);
  const Fy = deriv(F, yv);
  const perX = [];
  for (const x of SINGLE_VAR_POINTS) {
    const roots = [];
    let prevY = -CURVE_Y_RANGE;
    let prevF = f({ [xv]: x, [yv]: prevY });
    for (let y = -CURVE_Y_RANGE + CURVE_Y_STEP; y <= CURVE_Y_RANGE + 1e-9; y += CURVE_Y_STEP) {
      const cur = f({ [xv]: x, [yv]: y });
      if (prevF !== null && cur !== null && Math.sign(prevF) !== Math.sign(cur)) {
        let lo = prevY, hi = y, flo = prevF;
        for (let k = 0; k < 80; k++) {
          const mid = (lo + hi) / 2;
          const fm = f({ [xv]: x, [yv]: mid });
          if (fm === null) break;
          if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else hi = mid;
        }
        const r = (lo + hi) / 2;
        const fr = f({ [xv]: x, [yv]: r });
        const fy = Fy.fn({ [xv]: x, [yv]: r });
        if (fr !== null && Math.abs(fr) < 1e-7 && fy !== null && Math.abs(fy) > 1e-6) roots.push(Number(r.toPrecision(15)));
      }
      prevY = y; prevF = cur;
    }
    perX.push(roots.map((y) => ({ [xv]: x, [yv]: y })));
  }
  const pts = [];
  for (let k = 0; pts.length < CURVE_MAX_POINTS && perX.some((r) => r.length > k); k++) {
    for (const r of perX) if (r[k] && pts.length < CURVE_MAX_POINTS) pts.push(r[k]);
  }
  return pts;
}

// ── Expression preparation in a context ─────────────────────────────────────

// Prepare a student expression for comparison in variable `v`.
// In the problem variable: registered substitution vars map back to x and
// definitions (y, yp) are substituted. Leftover symbols trigger S2/S4.
function prep(s, what, ctx, v, { implicit = false } = {}) {
  const P = ctx.P;
  let node = parse(s, what);
  if (v === P.wrt) {
    node = substitute(node, ctx.subs);
    if (!implicit) node = substitute(node, defsMap(P));
  }
  const allowed = new Set(implicit ? [P.wrt, P.dep, 'yp'] : [v]);
  const left = freeSymbols(node).filter((n) => !allowed.has(n));
  if (left.length) {
    if (!implicit && left.some((n) => n === P.dep || n === 'y' || n === 'yp')) throw S2(`${what} "${s}" uses ${left.join(', ')} but the problem defines no y`);
    throw S4(`${what} "${s}" contains variable(s) ${left.join(', ')} not in scope (${[...allowed].join(', ')})`);
  }
  return node;
}

function defsMap(P) {
  const m = {};
  for (const [k, n] of Object.entries(P.defs)) m[k] = n;
  return m;
}

function basisValue(c, index, ctx) {
  const k = c.basis;
  if (k === undefined || k === null || !Number.isInteger(Number(k))) throw S1('basis missing');
  const kb = Number(k);
  if (kb < 0 || kb >= index) throw S1(`basis ${kb} is not an earlier step`);
  if (kb === 0 && !ctx.P.ok) throw S1(`problem transcription unusable: ${ctx.P.reason}`);
  if (!ctx.values.has(kb)) throw S1(`basis step ${kb} not found`);
  const val = ctx.values.get(kb);
  if (!val) throw S1(`basis step ${kb} has no value`);
  return { k: kb, val };
}

const basisName = (k, val) => (k === 0 ? val.label : `your step ${k}`);

// Integrand a line must answer to: IV(basis).
function integrandOf(val) {
  if (val.cls === 'integrand') return { fn: val.fn, node: val.node, var: val.var, fd: !!val.fd };
  if (val.cls === 'antider') return { fn: val.D, node: val.Dnode, var: val.var, fd: !!val.fd };
  if (val.cls === 'number' && val.integrandFn) return { fn: val.integrandFn, node: val.integrandNode, var: val.var, fd: false };
  return null;
}

const tolFor = (...fds) => (fds.some(Boolean) ? FD_REL_TOL : SYMBOLIC_REL_TOL);

// Legacy-format claim so shape.js can classify a mismatch (report-only).
const shapeClaim = (refNode, studentNode, v) => (refNode && studentNode ? { type: 'equivalence', from: refNode.toString(), to: studentNode.toString(), vars: [v] } : null);

function sub(label, cmp, extra = {}) {
  return { label, ...cmp, ...extra };
}

// ── Per-claim checks ────────────────────────────────────────────────────────

function checkClaim(c, index, ctx) {
  if (!c || typeof c !== 'object' || !c.type) throw S1('missing claim');
  const P = ctx.P;
  switch (c.type) {
    case 'none':
      return { verdict: 'none', reason: c.reason || null, value: null };

    case 'rewrite': {
      const { k, val } = basisValue(c, index, ctx);
      const from = basisName(k, val);
      if (val.cls === 'fn') {
        const s = prep(c.result, 'result', ctx, P.wrt);
        const cmp = compare(evaluator(s), evaluator(val.node), xPoints(P.wrt), SYMBOLIC_REL_TOL);
        return { ...cmp, compared: `this line should equal ${from}: ${display(val.node)}`, kind_of_check: 'rewrite', shape_claim: shapeClaim(val.node, s, P.wrt), value: { cls: 'fn', node: s, order: val.order } };
      }
      if (val.cls === 'integrand') {
        const s = dxIntegrand(c.result, 'result', ctx, val.var);
        const cmp = compare(evaluator(s), val.fn, xPoints(val.var), tolFor(val.fd));
        return { ...cmp, compared: `this line should equal ${from}: ${display(val.node) ?? '(integrand)'}`, kind_of_check: 'rewrite', shape_claim: shapeClaim(val.node, s, val.var), value: { cls: 'integrand', node: s, fn: evaluator(s), var: val.var } };
      }
      if (val.cls === 'antider') {
        // A different form of an antiderivative: compare derivatives (constants allowed).
        return antiderivativeAgainst(c, ctx, { fn: val.D, node: val.Dnode, var: val.var, fd: val.fd }, from);
      }
      if (val.cls === 'number') {
        const v = numberOf(c.result, 'result');
        const cmp = compare(() => v, () => val.value, NO_VARS, SYMBOLIC_REL_TOL);
        return { ...cmp, compared: `this line should equal ${from} = ${fmtNum(val.value)}`, kind_of_check: 'rewrite (numeric)', value: { cls: 'number', value: v, integrandNode: val.integrandNode, integrandFn: val.integrandFn, var: val.var } };
      }
      if (val.cls === 'slope') {
        const s = prep(c.result, 'result', ctx, P.wrt, { implicit: true });
        const cmp = compare(evaluator(s), val.fn, curveOrThrow(P), tolFor(val.fd));
        return { ...cmp, compared: `this line should equal the dy/dx from ${from}: ${display(val.node) ?? '(numeric)'}`, kind_of_check: 'rewrite (on the curve)', value: { cls: 'slope', fn: evaluator(s), node: s } };
      }
      throw S1(`basis step ${k} has no value a rewrite can be compared with`);
    }

    case 'derivative': {
      const v = c.wrt || P.wrt;
      if (c.of !== undefined && c.of !== null && String(c.of).trim() !== '') {
        const ofNode = prep(c.of, 'of', ctx, v);
        const d = deriv(ofNode, v);
        const s = prep(c.result, 'result', ctx, v);
        const order = Number.isInteger(c.order) ? c.order : 1;
        const cmp = compare(evaluator(s), d.fn, xPoints(v), tolFor(d.fd));
        return { ...cmp, compared: `the derivative of ${ofNode.toString()} is ${display(d.node) ?? '(computed numerically)'}`, reference_expr: display(d.node), kind_of_check: 'derivative (named on the line)', shape_claim: shapeClaim(d.node, s, v), value: { cls: 'fn', node: s, order } };
      }
      const { k, val } = basisValue(c, index, ctx);
      if (val.cls !== 'fn') throw S1(`basis step ${k} is not a function to differentiate`);
      const order = Number.isInteger(c.order) ? c.order : val.order + 1;
      let ref, label;
      if (k === 0) {
        if (order < 1) throw S1('derivative order < 1');
        ref = nthDeriv(val.node, v, order);
        label = `the ${dname(order)} of ${val.node.toString()} is ${display(ref.node) ?? '(computed numerically)'}`;
      } else {
        if (order !== val.order + 1) throw S1(`derivative order ${order} does not follow step ${k} (order ${val.order})`);
        ref = deriv(val.node, v);
        label = `differentiating your step ${k}, ${display(val.node)}, gives ${display(ref.node) ?? '(computed numerically)'}`;
      }
      const s = prep(c.result, 'result', ctx, v);
      const cmp = compare(evaluator(s), ref.fn, xPoints(v), tolFor(ref.fd));
      return { ...cmp, compared: label, reference_expr: display(ref.node), kind_of_check: k === 0 ? 'derivative of the problem' : 'derivative of an earlier step', shape_claim: shapeClaim(ref.node, s, v), value: { cls: 'fn', node: s, order } };
    }

    case 'equation':
      return P.kind === 'implicit_derivative' ? implicitEquation(c, index, ctx) : explicitEquation(c, ctx);

    case 'antiderivative': {
      let iv = null, from = null;
      if (c.basis !== undefined && c.basis !== null) {
        const { k, val } = basisValue(c, index, ctx);
        iv = integrandOf(val);
        if (!iv) throw S1(`basis step ${k} has no integrand`);
        from = basisName(k, val);
      } else if (!c.integrand) {
        throw S1('basis missing');
      }
      return antiderivativeAgainst(c, ctx, iv, from);
    }

    case 'parts_setup': {
      const { k, val } = basisValue(c, index, ctx);
      const iv = integrandOf(val);
      if (!iv) throw S1(`basis step ${k} has no integrand`);
      const v = iv.var;
      const u = prep(c.u, 'u', ctx, v), dv = prep(c.dv, 'dv', ctx, v), du = prep(c.du, 'du', ctx, v), vv = prep(c.v, 'v', ctx, v);
      const uP = deriv(u, v), vP = deriv(vv, v);
      const udv = math.parse(`(${u.toString()}) * (${dv.toString()})`);
      const subs = [
        sub(`from u = ${u.toString()}, du = ${display(uP.node) ?? '(numeric)'} d${v}, but the line says du = ${du.toString()} d${v}`, compare(evaluator(du), uP.fn, xPoints(v), tolFor(uP.fd)), { shape_claim: shapeClaim(uP.node, du, v) }),
        sub(`from v = ${vv.toString()}, dv = ${display(vP.node) ?? '(numeric)'} d${v}, but the line says dv = ${dv.toString()} d${v}`, compare(vP.fn, evaluator(dv), xPoints(v), tolFor(vP.fd)), { shape_claim: shapeClaim(dv, vP.node, v) }),
        sub(`u·dv = ${display(udv)}, but the integrand of ${basisName(k, val)} is ${display(iv.node) ?? '(integrand)'}`, compare(evaluator(udv), iv.fn, xPoints(v), tolFor(iv.fd)), { shape_claim: shapeClaim(iv.node, udv, v) }),
      ];
      ctx.parts.set(index, { u, dv, du, v: vv, var: v });
      const comb = combine(subs);
      return { verdict: comb.verdict, ...pick(comb.failed), subchecks: subs.map(stripSub), compared: comb.failed ? comb.failed.label : 'du, v and u·dv', kind_of_check: 'parts setup', shape_claim: comb.failed ? comb.failed.shape_claim : null, value: null };
    }

    case 'parts_apply': {
      const setup = ctx.parts.get(Number(c.setup));
      if (!setup) throw S1(`parts setup step ${c.setup} not found`);
      const v = setup.var;
      const rem = Array.isArray(c.remaining) ? c.remaining : [];
      if (!rem.length) throw S1('parts_apply with no remaining integral');
      const uv = prep(c.uv, 'uv', ctx, v);
      const uvRef = math.parse(`(${setup.u.toString()}) * (${setup.v.toString()})`);
      const remNode = sumRemaining(rem, ctx, v);
      const remRef = math.parse(`-(${setup.v.toString()}) * (${setup.du.toString()})`);
      const subs = [
        sub(`u·v = ${display(uvRef)}`, compare(evaluator(uv), evaluator(uvRef), xPoints(v), SYMBOLIC_REL_TOL), { shape_claim: shapeClaim(uvRef, uv, v) }),
        sub(`the remaining integral should be −∫ v du = ∫ ${display(remRef)} d${v}`, compare(evaluator(remNode), evaluator(remRef), xPoints(v), SYMBOLIC_REL_TOL), { shape_claim: shapeClaim(remRef, remNode, v) }),
      ];
      const comb = combine(subs);
      const uvD = deriv(uv, v);
      const Dnode = uvD.node ? math.parse(`(${uvD.node.toString()}) + (${remNode.toString()})`) : null;
      const remFn = evaluator(remNode);
      const D = Dnode ? evaluator(Dnode) : (s) => { const a = uvD.fn(s), b = remFn(s); return a === null || b === null ? null : a + b; };
      return { verdict: comb.verdict, ...pick(comb.failed), subchecks: subs.map(stripSub), compared: comb.failed ? comb.failed.label : 'u·v and the remaining integral', kind_of_check: 'parts apply', shape_claim: comb.failed ? comb.failed.shape_claim : null, value: { cls: 'antider', D, Dnode, F: null, var: v, fd: uvD.fd } };
    }

    case 'substitution_setup': {
      const name = c.var || 'u';
      const u = prep(c.u, 'u', ctx, P.wrt);
      const uP = deriv(u, P.wrt);
      const subs = [];
      if (c.du !== undefined && c.du !== null && String(c.du).trim() !== '') {
        const du = prep(c.du, 'du', ctx, P.wrt);
        subs.push(sub(`from u = ${u.toString()}, du = ${display(uP.node) ?? '(numeric)'} d${P.wrt}, but the line says du = ${du.toString()} d${P.wrt}`, compare(evaluator(du), uP.fn, xPoints(P.wrt), tolFor(uP.fd)), { shape_claim: shapeClaim(uP.node, du, P.wrt) }));
      }
      if (Array.isArray(c.x_bounds) && Array.isArray(c.u_bounds) && c.x_bounds.length === 2 && c.u_bounds.length === 2) {
        const uf = evaluator(u);
        for (let i = 0; i < 2; i++) {
          const xb = numberOf(c.x_bounds[i], 'x bound');
          const ub = numberOf(c.u_bounds[i], 'u bound');
          const ref = uf({ [P.wrt]: xb });
          subs.push(sub(`at ${P.wrt} = ${fmtNum(xb)}, u = ${ref === null ? '(undefined)' : fmtNum(ref)}, but the line gives u = ${fmtNum(ub)}`, compare(() => ub, () => ref, NO_VARS, SYMBOLIC_REL_TOL)));
        }
      }
      ctx.subs[name] = u;
      const comb = subs.length ? combine(subs) : { verdict: 'unverifiable', failed: { rule: 'S1', reason: 'substitution setup with nothing to check' } };
      return { verdict: comb.verdict, ...pick(comb.failed), subchecks: subs.map(stripSub), compared: comb.failed ? comb.failed.label : 'du and bounds', kind_of_check: 'substitution setup', shape_claim: comb.failed ? comb.failed.shape_claim : null, value: null };
    }

    case 'substitution': {
      const name = Object.keys(ctx.subs).find((n) => ctx.claims.get(Number(c.setup)) && (ctx.claims.get(Number(c.setup)).var || 'u') === n);
      if (!name) throw S1(`substitution setup step ${c.setup} not found`);
      const uNode = ctx.subs[name];
      const { k, val } = basisValue(c, index, ctx);
      const iv = integrandOf(val);
      if (!iv) throw S1(`basis step ${k} has no integrand`);
      if (iv.var !== P.wrt) throw S1('substitution basis is not an integral in the problem variable');
      const gu = parse(c.integrand_u, 'integrand_u');
      const left = freeSymbols(gu).filter((n) => n !== name);
      if (left.length) throw S4(`integrand_u contains ${left.join(', ')}`);
      const back = substitute(gu, { [name]: uNode });
      const uP = deriv(uNode, P.wrt);
      const D = (s) => { const a = evaluator(back)(s), b = uP.fn(s); return a === null || b === null ? null : a * b; };
      const Dnode = uP.node ? math.parse(`(${back.toString()}) * (${uP.node.toString()})`) : null;
      const cmp = compare(D, iv.fn, xPoints(P.wrt), tolFor(uP.fd, iv.fd));
      return { ...cmp, compared: `substituting ${name} = ${uNode.toString()} back, your integrand times d${name}/d${P.wrt} = ${display(uP.node) ?? '(numeric)'} gives ${display(Dnode) ?? '(numeric)'}, but the integrand of ${basisName(k, val)} is ${display(iv.node) ?? '(integrand)'}`, kind_of_check: 'substitution', shape_claim: shapeClaim(iv.node, Dnode, P.wrt), value: { cls: 'integrand', node: Dnode, fn: D, var: P.wrt, fd: uP.fd } };
    }

    case 'definite_rewrite': {
      const { k, val } = basisValue(c, index, ctx);
      if (val.cls !== 'number') throw S1(`basis step ${k} is not a definite integral or value`);
      const v = c.var || P.wrt;
      const g = parse(c.integrand, 'integrand');
      const left = freeSymbols(g).filter((n) => n !== v);
      if (left.length) throw S4(`integrand contains ${left.join(', ')} (integration variable ${v})`);
      const a = numberOf(c.a, 'lower bound'), b = numberOf(c.b, 'upper bound');
      const I = simpson(evaluator(g), v, a, b);
      if (I === null) throw S1('integral could not be evaluated numerically');
      const cmp = compare(() => I, () => val.value, NO_VARS, SYMBOLIC_REL_TOL);
      return { ...cmp, compared: `this line should equal ${basisName(k, val)} = ${fmtNum(val.value)}`, student_value_label: `∫[${c.a}, ${c.b}] ${g.toString()} d${v}`, kind_of_check: 'definite rewrite (numeric)', value: { cls: 'number', value: I, integrandNode: g, integrandFn: evaluator(g), var: v } };
    }

    case 'bracket': {
      const { k, val } = basisValue(c, index, ctx);
      const iv = integrandOf(val);
      if (!iv) throw S1(`basis step ${k} has no integrand`);
      const v = c.var || iv.var;
      if (v !== iv.var) throw S1(`bracket variable ${v} differs from the integration variable ${iv.var}`);
      const F = prep(c.F, 'F', ctx, v);
      const dF = deriv(F, v);
      const cmp = compare(dF.fn, iv.fn, xPoints(v), tolFor(dF.fd, iv.fd));
      const a = numberOf(c.a, 'lower bound'), b = numberOf(c.b, 'upper bound');
      const Ff = evaluator(F);
      const Fa = Ff({ [v]: a }), Fb = Ff({ [v]: b });
      const NV = Fa === null || Fb === null ? null : Fb - Fa;
      return { ...cmp, compared: `the derivative of ${F.toString()} is ${display(dF.node) ?? '(computed numerically)'}, but the integrand of ${basisName(k, val)} is ${display(iv.node) ?? '(integrand)'}`, kind_of_check: 'bracket', shape_claim: shapeClaim(iv.node, dF.node, v), value: NV === null ? null : { cls: 'number', value: NV, integrandNode: iv.node, integrandFn: iv.fn, var: v } };
    }

    case 'evaluate_bounds': {
      const { k, val } = basisValue(c, index, ctx);
      if (val.cls === 'number') {
        // Basis is already a definite integral / value: the line states its value.
        const r = numberOf(c.result, 'result');
        const cmp = compare(() => r, () => val.value, NO_VARS, SYMBOLIC_REL_TOL);
        return { ...cmp, compared: `this line should equal ${basisName(k, val)} = ${fmtNum(val.value)}`, kind_of_check: 'value of a definite integral (numeric)', value: { cls: 'number', value: r, integrandNode: val.integrandNode, integrandFn: val.integrandFn, var: val.var } };
      }
      if (val.cls !== 'antider' || !val.F) throw S1(`basis step ${k} is not an antiderivative without remaining integrals`);
      const v = val.var;
      const a = numberOf(c.a, 'lower bound'), b = numberOf(c.b, 'upper bound');
      const Ff = evaluator(val.F);
      const Fa = Ff({ [v]: a }), Fb = Ff({ [v]: b });
      if (Fa === null || Fb === null) throw S1('antiderivative undefined at a bound');
      const r = numberOf(c.result, 'result');
      const cmp = compare(() => r, () => Fb - Fa, NO_VARS, SYMBOLIC_REL_TOL);
      return { ...cmp, compared: `with F = ${display(val.F)} from your step ${k}, F(${fmtNum(b)}) − F(${fmtNum(a)}) = ${fmtNum(Fb - Fa)}`, kind_of_check: 'evaluate bounds (numeric)', value: { cls: 'number', value: r, integrandNode: val.Dnode, integrandFn: val.D, var: v } };
    }

    default:
      throw S1(`unknown claim type: ${c.type}`);
  }
}

// An integrand as written on a line. If it is written in a registered
// substitution variable w (∫ g(w) dw) while the context is the problem
// variable x, it stands for g(w(x))·w′(x) dx — convert it, so it can be
// compared with x-integrands. Otherwise it is prepared as-is.
function dxIntegrand(s, what, ctx, v) {
  const P = ctx.P;
  const raw = parse(s, what);
  const inSub = freeSymbols(raw).filter((n) => Object.prototype.hasOwnProperty.call(ctx.subs, n));
  if (v !== P.wrt || !inSub.length) return prep(s, what, ctx, v);
  if (inSub.length > 1) throw S4(`${what} "${s}" mixes substitution variables ${inSub.join(', ')}`);
  const w = inSub[0];
  const wP = deriv(ctx.subs[w], P.wrt);
  if (!wP.node) throw S1(`d${w}/d${P.wrt} not available symbolically`);
  const back = prep(s, what, ctx, v); // maps w -> w(x), checks scope
  return math.parse(`(${back.toString()}) * (${wP.node.toString()})`);
}

function sumRemaining(rem, ctx, v) {
  const terms = rem.map((t, i) => {
    const coef = prep(t.coef ?? '1', `remaining[${i}].coef`, ctx, v);
    const g = dxIntegrand(t.integrand, `remaining[${i}].integrand`, ctx, v);
    return `(${coef.toString()}) * (${g.toString()})`;
  });
  return math.parse(terms.join(' + '));
}

// d/dv(result) + Σ coef·integrand ≡ IV.  Optional `integrand` on the line:
// result answers to it, and it must itself match IV(basis) when there is one.
function antiderivativeAgainst(c, ctx, iv, fromLabel) {
  const P = ctx.P;
  const v = iv ? iv.var : (c.wrt || P.wrt);
  const R = prep(c.result, 'result', ctx, v);
  const rem = Array.isArray(c.remaining) ? c.remaining : [];
  const remNode = rem.length ? sumRemaining(rem, ctx, v) : null;
  const dR = deriv(R, v);
  const Dnode = dR.node ? (remNode ? math.parse(`(${dR.node.toString()}) + (${remNode.toString()})`) : dR.node) : null;
  const remFn = remNode ? evaluator(remNode) : () => 0;
  const D = Dnode ? evaluator(Dnode) : (s) => { const a = dR.fn(s), b = remFn(s); return a === null || b === null ? null : a + b; };
  const subs = [];
  const remText = rem.length ? ` (plus the integral${rem.length > 1 ? 's' : ''} still left: ${rem.map((t) => `${t.coef ?? '1'} * ${t.integrand}`).join(', ')})` : '';
  if (c.integrand !== undefined && c.integrand !== null && String(c.integrand).trim() !== '') {
    const g = dxIntegrand(c.integrand, 'integrand', ctx, v);
    subs.push(sub(`the derivative of ${R.toString()} is ${display(dR.node) ?? '(computed numerically)'}${remText}, but the integrand on this line is ${g.toString()}`, compare(D, evaluator(g), xPoints(v), tolFor(dR.fd)), { shape_claim: shapeClaim(g, Dnode, v) }));
    if (iv) subs.push(sub(`the integrand on this line, ${g.toString()}, should match ${fromLabel}: ${display(iv.node) ?? '(integrand)'}`, compare(evaluator(g), iv.fn, xPoints(v), tolFor(iv.fd)), { shape_claim: shapeClaim(iv.node, g, v) }));
  } else {
    subs.push(sub(`the derivative of ${R.toString()} is ${display(dR.node) ?? '(computed numerically)'}${remText}, but the integrand of ${fromLabel} is ${display(iv.node) ?? '(integrand)'}`, compare(D, iv.fn, xPoints(v), tolFor(dR.fd, iv.fd)), { shape_claim: shapeClaim(iv.node, Dnode, v) }));
  }
  const comb = combine(subs);
  return { verdict: comb.verdict, ...pick(comb.failed || subs[0]), subchecks: subs.length > 1 ? subs.map(stripSub) : undefined, compared: (comb.failed || subs[0]).label, kind_of_check: 'antiderivative', shape_claim: (comb.failed || subs[0]).shape_claim, value: { cls: 'antider', D, Dnode, F: rem.length ? null : R, var: v, fd: dR.fd } };
}

// Explicit problem: substitute y and yp from `definitions`, then lhs ≡ rhs.
function explicitEquation(c, ctx) {
  const P = ctx.P;
  const v = P.wrt;
  const lhs = prep(c.lhs, 'lhs', ctx, v);
  const rhs = prep(c.rhs, 'rhs', ctx, v);
  const cmp = compare(evaluator(lhs), evaluator(rhs), xPoints(v), SYMBOLIC_REL_TOL);
  return { ...cmp, compared: `with y = ${P.defs.y ? P.defs.y.toString() : '(none)'}, the left side should equal the right side`, kind_of_check: 'equation (explicit, via definitions)', shape_claim: shapeClaim(rhs, lhs, v), value: null };
}

// Implicit problem: the y′ this equation implies ≡ the y′ implied by basis.
function implicitEquation(c, index, ctx) {
  const P = ctx.P;
  const { k, val } = basisValue(c, index, ctx);
  if (val.cls !== 'slope') throw S1(`basis step ${k} does not imply a dy/dx`);
  const pts = curveOrThrow(P);
  const L = math.parse(`(${prep(c.lhs, 'lhs', ctx, P.wrt, { implicit: true }).toString()}) - (${prep(c.rhs, 'rhs', ctx, P.wrt, { implicit: true }).toString()})`);
  const Lf = evaluator(L);
  const hasYp = freeSymbols(L).includes('yp');
  let implied, impliedNode = null, fd = false;
  if (hasYp) {
    // Linear in yp? Check at every curve point (S3).
    for (const p of pts) {
      const l0 = Lf({ ...p, yp: 0 }), l1 = Lf({ ...p, yp: 1 }), l2 = Lf({ ...p, yp: 2.5 });
      if (l0 === null || l1 === null || l2 === null) continue;
      if (!agrees(l2, l0 + 2.5 * (l1 - l0), 1e-6)) throw S3('equation is not linear in yp');
    }
    implied = (s) => {
      const a = Lf({ ...s, yp: 0 }), b0 = Lf({ ...s, yp: 1 });
      if (a === null || b0 === null) return null;
      const B = b0 - a;
      return Math.abs(B) < 1e-12 ? null : realOrNull(-a / B);
    };
    try {
      const A = math.simplify(substitute(L, { yp: math.parse('0') }));
      const B = math.derivative(L, 'yp');
      impliedNode = math.parse(`-(${A.toString()}) / (${B.toString()})`);
    } catch { impliedNode = null; }
  } else {
    // A relation without yp: its own implicit slope.
    const Lx = deriv(L, P.wrt), Ly = deriv(L, P.dep);
    implied = (s) => { const a = Lx.fn(s), b = Ly.fn(s); return a === null || b === null || Math.abs(b) < 1e-12 ? null : realOrNull(-a / b); };
    impliedNode = Lx.node && Ly.node ? math.parse(`-(${Lx.node.toString()}) / (${Ly.node.toString()})`) : null;
    fd = Lx.fd || Ly.fd;
  }
  const cmp = compare(implied, val.fn, pts, tolFor(fd, val.fd));
  return { ...cmp, compared: `this line gives dy/dx = ${display(impliedNode) ?? '(numeric)'}; ${k === 0 ? 'the problem\'s equation' : `your step ${k}`} gives dy/dx = ${display(val.node) ?? '(numeric)'}`, kind_of_check: 'equation (implicit, implied dy/dx on the curve)', shape_claim: null, value: { cls: 'slope', fn: implied, node: impliedNode, fd } };
}

function curveOrThrow(P) {
  if (!P.curve || P.curve.length < MIN_VALID_POINTS) throw S1(`fewer than ${MIN_VALID_POINTS} sample points on the curve`);
  return P.curve;
}

// ── Final answer vs the problem (separate verdict) ──────────────────────────

function checkFinal(fa, ctx) {
  const P = ctx.P;
  if (!fa || fa.result === undefined || fa.result === null || String(fa.result).trim() === '') throw S1('no final answer transcribed');
  if (!P.ok) throw S1(`problem transcription unusable: ${P.reason}`);
  switch (P.kind) {
    case 'derivative': {
      const ref = nthDeriv(P.expr, P.wrt, P.order);
      const s = prep(fa.result, 'final answer', ctx, P.wrt);
      const cmp = compare(evaluator(s), ref.fn, xPoints(P.wrt), tolFor(ref.fd));
      return { ...cmp, compared: `the ${dname(P.order)} of ${P.expr.toString()} is ${display(ref.node) ?? '(computed numerically)'}`, shape_claim: shapeClaim(ref.node, s, P.wrt) };
    }
    case 'antiderivative': {
      const s = prep(fa.result, 'final answer', ctx, P.wrt);
      const d = deriv(s, P.wrt);
      const cmp = compare(d.fn, evaluator(P.expr), xPoints(P.wrt), tolFor(d.fd));
      return { ...cmp, compared: `the derivative of your answer is ${display(d.node) ?? '(computed numerically)'}, but the integrand is ${P.expr.toString()}`, shape_claim: shapeClaim(P.expr, d.node, P.wrt) };
    }
    case 'definite_integral': {
      const v = numberOf(fa.result, 'final answer');
      const I = simpson(evaluator(P.expr), P.wrt, P.a, P.b);
      if (I === null) throw S1('problem integral could not be evaluated numerically');
      const cmp = compare(() => v, () => I, NO_VARS, SYMBOLIC_REL_TOL);
      return { ...cmp, compared: `the problem's integral, ∫[${fmtNum(P.a)}, ${fmtNum(P.b)}] ${P.expr.toString()} d${P.wrt}, equals ${fmtNum(I)}` };
    }
    case 'implicit_derivative': {
      const s = prep(fa.result, 'final answer', ctx, P.wrt, { implicit: true });
      if (freeSymbols(s).includes('yp')) throw S4('final answer contains yp');
      const cmp = compare(evaluator(s), P.slope, curveOrThrow(P), tolFor(P.slopeFd));
      return { ...cmp, compared: `for the problem's equation, dy/dx = −F_x/F_y = ${display(P.slopeNode) ?? '(numeric)'}` };
    }
    default:
      throw S1(`problem kind "${P.kind}" has no final-answer check`);
  }
}

// ── Small utilities ─────────────────────────────────────────────────────────

const fmtNum = (v) => (typeof v === 'number' ? String(Number(v.toPrecision(6))) : String(v));
const dname = (n) => (n === 1 ? 'derivative' : `${ordinal(n)} derivative`);
const ordinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
const pick = (s) => (s ? { valid: s.valid, disagree: s.disagree, points: s.points, firstDisagreement: s.firstDisagreement, single: s.single, rule: s.rule, reason: s.reason } : {});
const stripSub = (s) => ({ label: s.label, verdict: s.verdict, valid: s.valid, disagree: s.disagree, firstDisagreement: s.firstDisagreement });

const CLAIM_TYPES_V2 = ['rewrite', 'derivative', 'equation', 'antiderivative', 'parts_setup', 'parts_apply', 'substitution_setup', 'substitution', 'definite_rewrite', 'bracket', 'evaluate_bounds', 'none'];

module.exports = { checkWork, CLAIM_TYPES_V2, curvePoints, math };
