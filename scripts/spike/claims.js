// Check feasibility spike — claim schema + deterministic checker.
//
// math.js is the ONLY correctness authority in this file. Nothing here calls
// a model. Every verdict is produced by numeric sampling, math.derivative, or
// Simpson's-rule integration, per BRIEF_check_spike.md §2–§3.
//
// Verdicts: 'verified' | 'mismatch' | 'unverifiable' | 'none'.

'use strict';

const path = require('path');
const { createRequire } = require('module');
const backendRequire = createRequire(path.join(__dirname, '..', '..', 'backend', 'package.json'));
const math = backendRequire('mathjs');

// ── Sampling configuration (§3) ─────────────────────────────────────────────

// Deliberately avoids 0, ±1, ±0.5, ±2 and other round values.
const SINGLE_VAR_POINTS = [0.37, 1.13, 2.29, 3.41, 0.83, 1.71, -0.71, -1.53, -2.47, 2.93, 0.59, 4.17];

// Multi-variable points: 12 tuples from a seeded PRNG (mulberry32), fixed seed.
const MULTI_VAR_SEED = 0x5eed2026;
const MULTI_VAR_COUNT = 12;

const MIN_VALID_POINTS = 4;
const MIN_DISAGREEING_FOR_MISMATCH = 2;
const SYMBOLIC_REL_TOL = 1e-6;
const ABS_TOL = 1e-9;
const FD_STEP = 1e-5;
const FD_REL_TOL = 1e-4;
const SIMPSON_N = 2000;

// Symbols that are constants, never free variables.
const RESERVED_SYMBOLS = new Set(['e', 'E', 'pi', 'PI', 'i', 'Infinity', 'NaN', 'true', 'false', 'tau', 'phi']);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 12 tuples of dimension k, coordinates in [-3, 3], |v| >= 0.2. Same tuples
// on every call for the same k (PRNG reseeded each time).
function multiVarTuples(k) {
  const rand = mulberry32(MULTI_VAR_SEED);
  const tuples = [];
  for (let i = 0; i < MULTI_VAR_COUNT; i++) {
    const t = [];
    for (let j = 0; j < k; j++) {
      let v;
      do { v = rand() * 6 - 3; } while (Math.abs(v) < 0.2);
      t.push(Number(v.toFixed(4)));
    }
    tuples.push(t);
  }
  return tuples;
}

// ── Expression helpers ──────────────────────────────────────────────────────

function stripConstant(s) {
  // "+ C" / "+C" at the end of an antiderivative result is not part of the claim.
  return String(s).replace(/\s*\+\s*C\s*$/, '');
}

function parse(s) {
  if (s === undefined || s === null || String(s).trim() === '') throw new Error('empty expression');
  return math.parse(String(s));
}

// Free variables of a parsed node: SymbolNodes that are not a FunctionNode's
// function name and not a reserved constant.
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

function union(...lists) {
  return [...new Set(lists.flat())];
}

// A real, finite number — otherwise null (complex, non-finite, non-numeric).
function realOrNull(v) {
  if (typeof v !== 'number') return null;
  return Number.isFinite(v) ? v : null;
}

function evaluator(node) {
  const compiled = node.compile();
  return (scope) => {
    try { return realOrNull(compiled.evaluate({ ...scope })); } catch { return null; }
  };
}

function agrees(a, b, relTol) {
  return Math.abs(a - b) <= Math.max(ABS_TOL, relTol * Math.max(Math.abs(a), Math.abs(b)));
}

// Derivative of `exprNode` w.r.t. `wrt`. Symbolic first; central difference
// fallback if math.derivative throws. Returns { fn, path, node }.
function derivativeOf(exprNode, wrt) {
  try {
    const d = math.derivative(exprNode, wrt);
    return { fn: evaluator(d), path: 'symbolic', node: d };
  } catch {
    const f = evaluator(exprNode);
    const fn = (scope) => {
      const x = scope[wrt];
      const a = f({ ...scope, [wrt]: x + FD_STEP });
      const b = f({ ...scope, [wrt]: x - FD_STEP });
      if (a === null || b === null) return null;
      return realOrNull((a - b) / (2 * FD_STEP));
    };
    return { fn, path: 'finite_difference', node: null };
  }
}

function display(node) {
  if (!node) return null;
  try { return math.simplify(node).toString(); } catch { return node.toString(); }
}

// ── Core comparison ─────────────────────────────────────────────────────────

// Compare student(scope) vs reference(scope) over the sample set for `vars`.
// Zero free variables → a single comparison (verified / mismatch / unverifiable).
function sampleCompare(student, reference, vars, relTol) {
  let points;
  if (vars.length === 0) points = [{}];
  else if (vars.length === 1) points = SINGLE_VAR_POINTS.map((p) => ({ [vars[0]]: p }));
  else points = multiVarTuples(vars.length).map((t) => Object.fromEntries(vars.map((v, i) => [v, t[i]])));

  let valid = 0;
  let disagree = 0;
  let firstDisagreement = null;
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

  let verdict;
  if (vars.length === 0) {
    verdict = valid === 1 ? (disagree === 0 ? 'verified' : 'mismatch') : 'unverifiable';
  } else if (valid >= MIN_VALID_POINTS && disagree === 0) {
    verdict = 'verified';
  } else if (valid >= MIN_VALID_POINTS && disagree >= MIN_DISAGREEING_FOR_MISMATCH) {
    verdict = 'mismatch';
  } else {
    verdict = 'unverifiable';
  }
  return { verdict, valid, disagree, points: points.length, firstDisagreement, single: vars.length === 0 };
}

// Composite Simpson's rule, n = 2000. null if any node is invalid.
function simpson(integrandNode, varName, aStr, bStr) {
  const a = realOrNull(math.evaluate(String(aStr)));
  const b = realOrNull(math.evaluate(String(bStr)));
  if (a === null || b === null) return null;
  const f = evaluator(integrandNode);
  const h = (b - a) / SIMPSON_N;
  let sum = 0;
  for (let i = 0; i <= SIMPSON_N; i++) {
    const y = f({ [varName]: a + i * h });
    if (y === null) return null;
    sum += y * (i === 0 || i === SIMPSON_N ? 1 : i % 2 === 1 ? 4 : 2);
  }
  return (h / 3) * sum;
}

// ── Claim checkers ──────────────────────────────────────────────────────────
// Each returns { verdict, ...detail }. `student` = what the student's step
// asserts; `reference` = what math.js computes it should be.

const checkers = {
  equivalence(c) {
    const from = parse(c.from);
    const to = parse(c.to);
    const vars = Array.isArray(c.vars) && c.vars.length ? union(c.vars, freeSymbols(from), freeSymbols(to)) : union(freeSymbols(from), freeSymbols(to));
    const r = sampleCompare(evaluator(to), evaluator(from), vars, SYMBOLIC_REL_TOL);
    return { ...r, vars, student_expr: to.toString(), reference_expr: from.toString() };
  },

  derivative(c) {
    const wrt = c.wrt || 'x';
    const of = parse(c.of);
    const result = parse(stripConstant(c.result));
    const d = derivativeOf(of, wrt);
    const vars = union([wrt], freeSymbols(of), freeSymbols(result));
    const r = sampleCompare(evaluator(result), d.fn, vars, d.path === 'symbolic' ? SYMBOLIC_REL_TOL : FD_REL_TOL);
    return {
      ...r, vars, derivative_path: d.path,
      student_expr: result.toString(),
      reference_expr: display(d.node),
      reference_label: `the derivative of ${of.toString()} is ${display(d.node) ?? '(computed numerically)'}`,
    };
  },

  antiderivative(c) {
    const wrt = c.wrt || 'x';
    const integrand = parse(c.integrand);
    const result = parse(stripConstant(c.result));
    const d = derivativeOf(result, wrt);
    const remaining = Array.isArray(c.remaining) ? c.remaining : [];
    const remFns = remaining.map((t) => {
      const coef = evaluator(parse(t.coef ?? '1'));
      const g = evaluator(parse(t.integrand));
      return (scope) => {
        const k = coef(scope);
        const v = g(scope);
        return k === null || v === null ? null : k * v;
      };
    });
    const student = (scope) => {
      let v = d.fn(scope);
      if (v === null) return null;
      for (const f of remFns) {
        const t = f(scope);
        if (t === null) return null;
        v += t;
      }
      return v;
    };
    const remVars = remaining.flatMap((t) => freeSymbols(parse(t.integrand)));
    const vars = union([wrt], freeSymbols(integrand), freeSymbols(result), remVars);
    const r = sampleCompare(student, evaluator(integrand), vars, d.path === 'symbolic' ? SYMBOLIC_REL_TOL : FD_REL_TOL);
    const remText = remaining.length ? ` (plus the integrand${remaining.length > 1 ? 's' : ''} still left to integrate: ${remaining.map((t) => `${t.coef ?? '1'} * ${t.integrand}`).join(', ')})` : '';
    return {
      ...r, vars, derivative_path: d.path,
      student_expr: result.toString(),
      reference_expr: integrand.toString(),
      reference_label: `the derivative of ${result.toString()} is ${display(d.node) ?? '(computed numerically)'}${remText}, but the integrand is ${integrand.toString()}`,
    };
  },

  substitution(c) {
    const uName = c.u_var || 'u';
    const integrandX = parse(c.integrand_x);
    const xVars = freeSymbols(integrandX);
    const xName = c.wrt || (xVars.length === 1 ? xVars[0] : 'x');
    const uExpr = parse(c.u);
    const integrandU = parse(c.integrand_u);
    const backSub = integrandU.transform((n) => (n.isSymbolNode && n.name === uName ? uExpr : n));
    const du = derivativeOf(uExpr, xName);
    const back = evaluator(backSub);
    const student = (scope) => {
      const a = back(scope);
      const b = du.fn(scope);
      return a === null || b === null ? null : a * b;
    };
    const vars = union([xName], xVars, freeSymbols(backSub));
    const r = sampleCompare(student, evaluator(integrandX), vars, du.path === 'symbolic' ? SYMBOLIC_REL_TOL : FD_REL_TOL);
    return {
      ...r, vars, derivative_path: du.path,
      student_expr: `${backSub.toString()} * (${display(du.node) ?? 'du/dx'})`,
      reference_expr: integrandX.toString(),
      reference_label: `substituting u = ${uExpr.toString()} back, your integrand times du/dx = ${display(du.node) ?? '(numeric)'} gives ${display(math.parse(`(${backSub.toString()}) * (${du.node ? du.node.toString() : '1'})`))}, but the original integrand is ${integrandX.toString()}`,
    };
  },

  definite_equivalence(c) {
    const L = simpson(parse(c.lhs.integrand), c.lhs.var, c.lhs.a, c.lhs.b);
    const R = simpson(parse(c.rhs.integrand), c.rhs.var, c.rhs.a, c.rhs.b);
    const r = sampleCompare(() => R, () => L, [], SYMBOLIC_REL_TOL);
    return { ...r, vars: [], student_expr: `∫[${c.rhs.a}, ${c.rhs.b}] ${c.rhs.integrand} d${c.rhs.var}`, reference_expr: `∫[${c.lhs.a}, ${c.lhs.b}] ${c.lhs.integrand} d${c.lhs.var}` };
  },

  definite_value(c) {
    const I = simpson(parse(c.integrand), c.var, c.a, c.b);
    const v = evaluator(parse(c.value))({});
    const r = sampleCompare(() => v, () => I, [], SYMBOLIC_REL_TOL);
    return { ...r, vars: [], student_expr: String(c.value), reference_expr: `∫[${c.a}, ${c.b}] ${c.integrand} d${c.var}` };
  },

  implicit_derivative(c) {
    const wrt = c.wrt || 'x';
    const dep = c.dep || 'y';
    const F = parse(c.expr);
    const result = parse(c.result);
    const Fx = derivativeOf(F, wrt);
    const Fy = derivativeOf(F, dep);
    const reference = (scope) => {
      const a = Fx.fn(scope);
      const b = Fy.fn(scope);
      return a === null || b === null || typeof scope.yp !== 'number' ? null : a + b * scope.yp;
    };
    const vars = union([wrt, dep, 'yp'], freeSymbols(F), freeSymbols(result));
    const sym = Fx.path === 'symbolic' && Fy.path === 'symbolic';
    const r = sampleCompare(evaluator(result), reference, vars, sym ? SYMBOLIC_REL_TOL : FD_REL_TOL);
    const refNode = Fx.node && Fy.node ? math.parse(`(${Fx.node.toString()}) + (${Fy.node.toString()}) * yp`) : null;
    return {
      ...r, vars, derivative_path: sym ? 'symbolic' : 'finite_difference',
      student_expr: result.toString(),
      reference_expr: display(refNode),
      reference_label: `differentiating ${F.toString()} implicitly with respect to ${wrt} gives ${display(refNode) ?? '(numeric)'} (yp = dy/dx)`,
    };
  },

  // Spike addition (not in the brief's table): a final answer "dy/dx = g(x, y)"
  // for an implicit-differentiation problem. math.js computes -F_x / F_y and
  // compares it to g over (x, y). Needed so a final answer like W9's can be
  // checked without the model ever writing the reference dy/dx itself.
  implicit_slope(c) {
    const wrt = c.wrt || 'x';
    const dep = c.dep || 'y';
    const F = parse(c.expr);
    const result = parse(c.result);
    const Fx = derivativeOf(F, wrt);
    const Fy = derivativeOf(F, dep);
    const reference = (scope) => {
      const a = Fx.fn(scope);
      const b = Fy.fn(scope);
      return a === null || b === null || b === 0 ? null : realOrNull(-a / b);
    };
    const vars = union([wrt, dep], freeSymbols(F), freeSymbols(result));
    const sym = Fx.path === 'symbolic' && Fy.path === 'symbolic';
    const r = sampleCompare(evaluator(result), reference, vars, sym ? SYMBOLIC_REL_TOL : FD_REL_TOL);
    const refNode = Fx.node && Fy.node ? math.parse(`-(${Fx.node.toString()}) / (${Fy.node.toString()})`) : null;
    return {
      ...r, vars, derivative_path: sym ? 'symbolic' : 'finite_difference',
      student_expr: result.toString(),
      reference_expr: display(refNode),
      reference_label: `for ${F.toString()} = 0, dy/dx = -F_x/F_y = ${display(refNode) ?? '(numeric)'}`,
    };
  },

  evaluation(c) {
    const expr = parse(c.expr);
    const value = parse(c.value);
    const vars = union(freeSymbols(expr), freeSymbols(value));
    const r = sampleCompare(evaluator(value), evaluator(expr), vars, SYMBOLIC_REL_TOL);
    return { ...r, vars, student_expr: value.toString(), reference_expr: expr.toString() };
  },
};

const CLAIM_TYPES = [...Object.keys(checkers), 'none'];

function check(claim) {
  if (!claim || typeof claim !== 'object' || !claim.type) return { verdict: 'unverifiable', reason: 'missing claim' };
  if (claim.type === 'none') return { verdict: 'none', reason: claim.reason || null };
  const fn = checkers[claim.type];
  if (!fn) return { verdict: 'unverifiable', reason: `unknown claim type: ${claim.type}` };
  try {
    return fn(claim);
  } catch (e) {
    return { verdict: 'unverifiable', reason: `checker could not process claim: ${e.message}` };
  }
}

module.exports = { check, CLAIM_TYPES, SINGLE_VAR_POINTS, MULTI_VAR_SEED, multiVarTuples, math };
