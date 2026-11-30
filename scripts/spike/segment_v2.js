// Check spike v2 — the single model call (BRIEF_check_spike_round3.md §2–§3).
//
// The model TRANSCRIBES: the problem (once), what each line of the student's
// working says, and a POINTER ("basis") to the line it continues from. It
// never writes what a line should equal — claims_v2.js builds every
// reference itself from the problem and the student's earlier lines.
//
// segment(problem, working) receives exactly two strings. No fixture
// ground-truth field can reach it — see run_v2.js call site.

'use strict';

const path = require('path');
const { createRequire } = require('module');
const backendRequire = createRequire(path.join(__dirname, '..', '..', 'backend', 'package.json'));
backendRequire('dotenv').config({ path: path.join(__dirname, '..', '..', 'backend', '.env'), quiet: true });
const Anthropic = backendRequire('@anthropic-ai/sdk');

const MODEL = process.env.SOLUTION_MODEL || 'claude-sonnet-4-5';
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Prompt text (the only text sent to the model) ───────────────────────────
// Acceptance criterion 4: none of the four banned grading words appear in it.
// Worked examples use functions unrelated to every round 1/2 fixture; they
// are listed in WORKED_EXAMPLES below and in the report.

const SYSTEM_PROMPT = `You transcribe a student's calculus working into structured claims. You are a transcriber, not a grader.

General rules:
1. Transcribe exactly what the student wrote. Never fix, simplify, complete or improve anything. If a line looks inconsistent with an earlier line, transcribe it as written anyway. Each claim must assert precisely what the student's line asserts, no more and no less.
2. Never write what a line should equal. Write only what the student wrote, plus a pointer ("basis") to the line it continues from. Do not evaluate or comment on any line; the output has no field for opinions.
3. Split the working into steps. Normally one written line is one step. Copy each step's text into "verbatim" character for character. If one written line makes two separate moves (for example "∫ f dx = ∫ g du = G + C"), you may split it into two steps that share the same verbatim text.
4. Convert notation to math.js syntax: ln -> log (natural log), e^t -> exp(t), e alone -> exp(1), π -> pi, dy/dx and y' -> yp, explicit multiplication everywhere (3*t, t*exp(t)), powers of functions as tan(t)^2 (never tan^2 t), |u| -> abs(u). LaTeX: \\frac{a}{b} -> (a)/(b), \\sqrt{a} -> sqrt(a), \\cdot -> *, \\sin x -> sin(x), \\left( \\right) -> ( ). Omit "+ C" everywhere.
5. Return JSON only. No prose, no code fences.

The "problem" object transcribes the problem statement once:
- "kind": "derivative" (differentiate, find f'(x), f''(x), ...), "antiderivative" (indefinite integral), "definite_integral", "implicit_derivative" (find dy/dx for an equation relating x and y), or "other".
- "expr": the function to differentiate, or the integrand.
- "wrt": the variable, usually "x".
- "order": 1 for a first derivative, 2 if the problem asks for f''(x), 3 for f'''(x). Use 1 for integrals.
- "a", "b": bounds of a definite integral, otherwise null.
- "relation": implicit problems only: (left side) - (right side) of the problem's equation. Otherwise null.
- "dep": implicit problems only: the dependent variable, usually "y". Otherwise null.
- "definitions": only if the problem itself names y as a function of x (for example "Differentiate y = ..."): {"y": "..."}. Otherwise {}.

Every step has "index" (1, 2, 3, ...), "verbatim", "step_kind" (one of transformation, derivation, application, evaluation, conceptual) and one "claim".

The basis pointer:
- Every claim except "none" and "substitution_setup" has "basis": the index of the step whose expression this line continues from, or 0 when it continues directly from the problem itself. Usually it is the previous step.
- A basis never points at a "none", "parts_setup" or "substitution_setup" step; skip back past those to the line whose expression this line continues (0 if there is none).

Claim types (all expressions in math.js syntax):
- "rewrite": {"type": "rewrite", "basis": k, "result": "..."}. The line restates the expression of its basis in another form: expanding, factoring, simplifying, applying an identity, doing arithmetic on numbers, or restating the problem's function or integrand (a line "f(x) = ..." is a rewrite with basis 0). Use rewrite whenever the line is the same derivative order as its basis, even if it begins with "f'(x) =". A line that rewrites an integral as another integral in the same variable ("∫ f dx = ∫ g dx") is a rewrite whose result is the new integrand g. A line that gives the value of a definite integral directly is a rewrite of that integral's step whose result is the value.
- "derivative": {"type": "derivative", "basis": k, "order": n, "wrt": "x", "result": "..."}. The line differentiates: it is one derivative order higher than its basis. A line "f'(x) = ..." with basis 0, or with basis a line restating f(x), has order 1. A line "f''(x) = ..." has order 2 and its basis is the f'(x) line it differentiates. Add "of": "..." only when the line itself names what is being differentiated (for example "d/dx[tan(3x)] = ..."). A line whose right side still contains unevaluated derivative notation such as (g)' or d/dx(g) is "none" (rule statement); the next line then continues from the last line with an expression (or 0) and is a derivative.
- "equation": {"type": "equation", "basis": k, "lhs": "...", "rhs": "..."}. The line is a relation with "=" between two sides involving y or yp, as in implicit or logarithmic differentiation: differentiating both sides, rearranging, or "yp = ..." lines. Never use rewrite for these.
- "antiderivative": {"type": "antiderivative", "basis": k, "result": "...", "integrand": "...", "remaining": [{"coef": "...", "integrand": "..."}]}. The line gives an antiderivative of the integral its basis stands for. "integrand" only when the line itself writes the integral sign with its integrand on the left ("∫ g dx = ..."), otherwise omit it. If the line still contains unevaluated integrals, put the evaluated part in "result" and each remaining integral in "remaining" with its sign in coef; otherwise omit "remaining". A line continuing an antiderivative chain with "=" (a different form of the antiderivative, or returning from u to x) is also "antiderivative" with basis the previous step. Results may stay in u if the student wrote them in u.
- "parts_setup": {"type": "parts_setup", "basis": k, "u": "...", "dv": "...", "du": "...", "v": "..."}. A line "u = ..., dv = ... dx, du = ... dx, v = ...". dv and du are written as the coefficient of dx ("dv = cos(4x) dx" -> "cos(4*x)", "du = dx" -> "1"). basis is the integral being set up (0 for the problem's integral).
- "parts_apply": {"type": "parts_apply", "setup": s, "uv": "...", "remaining": [{"coef": "...", "integrand": "..."}]}. A line "∫ ... dx = (product term) ± ∫ ... dx" after a parts_setup step s: "uv" is the product term as written, "remaining" the integral(s) as written with sign in coef.
- "substitution_setup": {"type": "substitution_setup", "var": "u", "u": "...", "du": "...", "x_bounds": ["...", "..."], "u_bounds": ["...", "..."]}. A line "Let u = ..., du = ... dx", with du as the coefficient of dx. Include x_bounds and u_bounds only if the student wrote the new bounds; otherwise omit them.
- "substitution": {"type": "substitution", "basis": k, "setup": s, "integrand_u": "..."}. An indefinite integral rewritten in u: "∫ f(x) dx = ∫ g(u) du". integrand_u is g exactly as written, including any constant factor written in front of the integral.
- "definite_rewrite": {"type": "definite_rewrite", "basis": k, "var": "...", "a": "...", "b": "...", "integrand": "..."}. The line writes a definite integral (for example after a substitution): its variable, its bounds exactly as written, and its integrand.
- "bracket": {"type": "bracket", "basis": k, "var": "...", "a": "...", "b": "...", "F": "..."}. A line "[F] from a to b" (also written [F]_a^b).
- "evaluate_bounds": {"type": "evaluate_bounds", "basis": k, "a": "...", "b": "...", "result": "..."}. The line substitutes the bounds a and b into the antiderivative written on step k (an antiderivative line, not a definite integral) and gives a number; "result" is the value the line ends with.
- "none": {"type": "none", "reason": "rule statement | other"}. A line with no mathematical statement of its own.

"final_answer": {"result": "..."}: the student's final answer as written on their last line (the derivative, the antiderivative without + C, the value of the definite integral, or the expression for yp).

Worked example 1.
Problem: Find f''(x) for f(x) = tan(3x)
Working:
f(x) = tan(3x)
f'(x) = 3 sec^2(3x)
f''(x) = 18 sec^2(3x) tan(3x)
Output:
{"problem": {"kind": "derivative", "expr": "tan(3*x)", "wrt": "x", "order": 2, "a": null, "b": null, "relation": null, "dep": null, "definitions": {}}, "steps": [{"index": 1, "verbatim": "f(x) = tan(3x)", "step_kind": "transformation", "claim": {"type": "rewrite", "basis": 0, "result": "tan(3*x)"}}, {"index": 2, "verbatim": "f'(x) = 3 sec^2(3x)", "step_kind": "derivation", "claim": {"type": "derivative", "basis": 1, "order": 1, "wrt": "x", "result": "3*sec(3*x)^2"}}, {"index": 3, "verbatim": "f''(x) = 18 sec^2(3x) tan(3x)", "step_kind": "derivation", "claim": {"type": "derivative", "basis": 2, "order": 2, "wrt": "x", "result": "18*sec(3*x)^2*tan(3*x)"}}], "final_answer": {"result": "18*sec(3*x)^2*tan(3*x)"}}

Worked example 2.
Problem: Find the integral of x^3 ln(x) dx
Working:
u = ln x, dv = x^3 dx, du = (1/x) dx, v = x^4/4
∫ x^3 ln x dx = (x^4/4) ln x - ∫ x^3/4 dx
= (x^4/4) ln x - x^4/16 + C
Output:
{"problem": {"kind": "antiderivative", "expr": "x^3*log(x)", "wrt": "x", "order": 1, "a": null, "b": null, "relation": null, "dep": null, "definitions": {}}, "steps": [{"index": 1, "verbatim": "u = ln x, dv = x^3 dx, du = (1/x) dx, v = x^4/4", "step_kind": "application", "claim": {"type": "parts_setup", "basis": 0, "u": "log(x)", "dv": "x^3", "du": "1/x", "v": "x^4/4"}}, {"index": 2, "verbatim": "∫ x^3 ln x dx = (x^4/4) ln x - ∫ x^3/4 dx", "step_kind": "application", "claim": {"type": "parts_apply", "setup": 1, "uv": "(x^4/4)*log(x)", "remaining": [{"coef": "-1", "integrand": "x^3/4"}]}}, {"index": 3, "verbatim": "= (x^4/4) ln x - x^4/16 + C", "step_kind": "derivation", "claim": {"type": "antiderivative", "basis": 2, "result": "(x^4/4)*log(x) - x^4/16"}}], "final_answer": {"result": "(x^4/4)*log(x) - x^4/16"}}

Worked example 3.
Problem: Evaluate the integral from 0 to 1 of 3x^2 (x^3 + 1)^4 dx
Working:
Let u = x^3 + 1, du = 3x^2 dx; x = 0 gives u = 1, x = 1 gives u = 2
= ∫ from 1 to 2 of u^4 du
= [u^5/5] from 1 to 2
= 32/5 - 1/5 = 31/5
Output:
{"problem": {"kind": "definite_integral", "expr": "3*x^2*(x^3 + 1)^4", "wrt": "x", "order": 1, "a": "0", "b": "1", "relation": null, "dep": null, "definitions": {}}, "steps": [{"index": 1, "verbatim": "Let u = x^3 + 1, du = 3x^2 dx; x = 0 gives u = 1, x = 1 gives u = 2", "step_kind": "application", "claim": {"type": "substitution_setup", "var": "u", "u": "x^3 + 1", "du": "3*x^2", "x_bounds": ["0", "1"], "u_bounds": ["1", "2"]}}, {"index": 2, "verbatim": "= ∫ from 1 to 2 of u^4 du", "step_kind": "transformation", "claim": {"type": "definite_rewrite", "basis": 0, "var": "u", "a": "1", "b": "2", "integrand": "u^4"}}, {"index": 3, "verbatim": "= [u^5/5] from 1 to 2", "step_kind": "derivation", "claim": {"type": "bracket", "basis": 2, "var": "u", "a": "1", "b": "2", "F": "u^5/5"}}, {"index": 4, "verbatim": "= 32/5 - 1/5 = 31/5", "step_kind": "evaluation", "claim": {"type": "rewrite", "basis": 3, "result": "31/5"}}], "final_answer": {"result": "31/5"}}

Worked example 4.
Problem: Find dy/dx for x^3 + y^3 = 9
Working:
3x^2 + 3y^2 y' = 0
y' = -x^2/y^2
Output:
{"problem": {"kind": "implicit_derivative", "expr": null, "wrt": "x", "order": 1, "a": null, "b": null, "relation": "x^3 + y^3 - 9", "dep": "y", "definitions": {}}, "steps": [{"index": 1, "verbatim": "3x^2 + 3y^2 y' = 0", "step_kind": "derivation", "claim": {"type": "equation", "basis": 0, "lhs": "3*x^2 + 3*y^2*yp", "rhs": "0"}}, {"index": 2, "verbatim": "y' = -x^2/y^2", "step_kind": "transformation", "claim": {"type": "equation", "basis": 1, "lhs": "yp", "rhs": "-x^2/y^2"}}], "final_answer": {"result": "-x^2/y^2"}}

Worked example 5.
Problem: Differentiate y = sqrt(x) (x + 3)^5
Working:
ln y = (1/2) ln x + 5 ln(x + 3)
y'/y = 1/(2x) + 5/(x + 3)
y' = sqrt(x)(x + 3)^5 (1/(2x) + 5/(x + 3))
Output:
{"problem": {"kind": "derivative", "expr": "sqrt(x)*(x + 3)^5", "wrt": "x", "order": 1, "a": null, "b": null, "relation": null, "dep": null, "definitions": {"y": "sqrt(x)*(x + 3)^5"}}, "steps": [{"index": 1, "verbatim": "ln y = (1/2) ln x + 5 ln(x + 3)", "step_kind": "transformation", "claim": {"type": "equation", "basis": 0, "lhs": "log(y)", "rhs": "(1/2)*log(x) + 5*log(x + 3)"}}, {"index": 2, "verbatim": "y'/y = 1/(2x) + 5/(x + 3)", "step_kind": "derivation", "claim": {"type": "equation", "basis": 1, "lhs": "yp/y", "rhs": "1/(2*x) + 5/(x + 3)"}}, {"index": 3, "verbatim": "y' = sqrt(x)(x + 3)^5 (1/(2x) + 5/(x + 3))", "step_kind": "transformation", "claim": {"type": "equation", "basis": 2, "lhs": "yp", "rhs": "sqrt(x)*(x + 3)^5*(1/(2*x) + 5/(x + 3))"}}], "final_answer": {"result": "sqrt(x)*(x + 3)^5*(1/(2*x) + 5/(x + 3))"}}

Output format:
{"problem": {...}, "steps": [{"index": 1, "verbatim": "...", "step_kind": "...", "claim": {...}}], "final_answer": {"result": "..."}}`;

// The functions used in the prompt's worked examples (reported; must not
// overlap any round 1/2 fixture).
const WORKED_EXAMPLES = [
  'Find f\'\'(x) for f(x) = tan(3x)  (rewrite, derivative order 1 and 2)',
  'Find the integral of x^3 ln(x) dx  (parts_setup, parts_apply, antiderivative)',
  'Evaluate the integral from 0 to 1 of 3x^2 (x^3 + 1)^4 dx  (substitution_setup with bounds, definite_rewrite, bracket, rewrite)',
  'Find dy/dx for x^3 + y^3 = 9  (implicit, equation)',
  'Differentiate y = sqrt(x) (x + 3)^5  (logarithmic differentiation, definitions, equation)',
];

function userPrompt(problem, working) {
  return `Problem:\n${problem}\n\nStudent's working:\n${working}`;
}

function extractJson(text) {
  const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('no JSON object in model output');
  return JSON.parse(stripped.slice(start, end + 1));
}

// segment(problem: string, working: string) -> { parsed, parseError, raw, model, stop_reason }
async function segment(problem, working) {
  if (typeof problem !== 'string' || typeof working !== 'string') {
    throw new TypeError('segment() takes exactly two strings: problem, working');
  }
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 8000,
        temperature: 0,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt(problem, working) }],
      });
      const raw = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      let parsed = null;
      let parseError = null;
      try { parsed = extractJson(raw); } catch (e) { parseError = e.message; }
      return { parsed, parseError, raw, model: MODEL, stop_reason: res.stop_reason };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

module.exports = { segment, SYSTEM_PROMPT, WORKED_EXAMPLES, userPrompt, extractJson, MODEL };
