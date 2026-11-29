// Check feasibility spike — the single model call.
//
// The model SEGMENTS the student's working, LABELS each step's kind, and
// TRANSCRIBES each step's mathematical claim into the structured schema.
// It never judges anything; claims.js (math.js) decides every verdict.
//
// segment() receives exactly two strings: the problem text and the student's
// working. No fixture ground-truth field can reach it — see run.js call site.

'use strict';

const path = require('path');
const { createRequire } = require('module');
const backendRequire = createRequire(path.join(__dirname, '..', '..', 'backend', 'package.json'));
backendRequire('dotenv').config({ path: path.join(__dirname, '..', '..', 'backend', '.env') });
const Anthropic = backendRequire('@anthropic-ai/sdk');

const MODEL = process.env.SOLUTION_MODEL || 'claude-sonnet-4-5';
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Prompt text (the only text sent to the model) ───────────────────────────
// Acceptance criterion 3: no "error", "mistake", "wrong" or "correct" here.

const SYSTEM_PROMPT = `You transcribe a student's calculus working into structured claims. You are a transcriber, not a grader.

Rules:
1. Transcribe exactly what the student wrote. Never fix, simplify, complete or improve anything. If a step looks inconsistent with the previous one, transcribe it as written anyway. The transcription of each step must assert precisely what the student's line asserts, no more and no less, even where the student's line differs from what you would have written.
2. Do not evaluate or comment on any step. The output has no field for opinions.
3. Split the working into steps yourself. Normally one written line is one step. Copy each step's text into "verbatim" character for character.
4. One claim per step. Use type "none" for steps that only state a rule, define a substitution (e.g. "Let u = 3x + 1, du = 3 dx"), or rearrange an equation (e.g. moving terms, dividing both sides).
5. Convert notation to math.js syntax: ln -> log (natural log), e^t -> exp(t), e alone -> exp(1), dy/dx -> yp, explicit multiplication everywhere (3*t, t*exp(t)), powers of functions as tan(t)^2 not tan^2 t, |u| -> abs(u). Omit "+ C" from antiderivatives.
6. Return JSON only. No prose, no code fences.

How to pick a claim for a step:
- A line giving an expression for f'(x), or a line beginning with "=" that continues a chain which started with f'(x) =, asserts that the derivative of the ORIGINAL function equals this line's expression. Use "derivative" with "of" = the original function from the problem and "result" = this line's expression. If the line still contains unevaluated derivative notation (like (tan(x))' or d/dx(5^x)), it is a rule statement: use "none".
- A line giving a value for an integral (or continuing such a chain with "=") with no integral sign left asserts an antiderivative: use "antiderivative" with the integrand being integrated in that chain and "result" = this line's expression. If the line still contains an unevaluated integral, put the evaluated part in "result" and each remaining integral in "remaining" as {"coef", "integrand"} with its sign in coef, e.g. "x*log(x) - ∫ 1 dx" -> result "x*log(x)", remaining [{"coef": "-1", "integrand": "1"}].
- A line that rewrites an integrand without integrating (∫ f dx = ∫ g dx, same variable) uses "equivalence" with from = f, to = g.
- A line that rewrites ∫ f(x) dx as ∫ g(u) du after a substitution uses "substitution": integrand_x = f(x) exactly as the student had it, u = the substitution expression in x, integrand_u = g(u) exactly as the student wrote it, including any constant factor the student wrote in front of the integral (e.g. "(1/3) ∫ sqrt(u) du" -> integrand_u "(1/3)*sqrt(u)"; "∫ sqrt(u) du" -> integrand_u "sqrt(u)").
- A line in u (e.g. "= (2/9) u^(3/2) + C" after the integral became ∫ g(u) du) is an antiderivative of the u-integrand with wrt "u".
- A line returning from u to x (e.g. "= (2/9) (3x + 1)^(3/2) + C") is an antiderivative of the ORIGINAL x-integrand with wrt "x" and result = this line's expression.
- For a definite integral: a line rewriting it as another definite integral uses "definite_equivalence" with lhs/rhs each {integrand, var, a, b}, using the bounds exactly as the student wrote them on each side. A line giving a bracket like [F(x)] from a to b asserts F is an antiderivative of the integrand: use "antiderivative". A line giving a value, or an arithmetic expression standing for the value, uses "definite_value" for the integral it is the value of.
- A line beginning with "=" that just does arithmetic on the previous line's numbers uses "evaluation" with expr = the previous line's expression and value = this line's expression.
- A line beginning with "=" that restates the previous line's expression in another form (expanding, factoring) uses "equivalence" with from = previous expression, to = this line's expression, unless the derivative rule above applies.
- Implicit differentiation: a line obtained by differentiating both sides of the original equation uses "implicit_derivative" with expr = (original left side) - (original right side), wrt = "x", dep = "y", result = (this line's left side) - (this line's right side), writing dy/dx as yp.

Claim types (all expressions in math.js syntax):
- {"type": "equivalence", "from": "...", "to": "...", "vars": ["x"]}
- {"type": "derivative", "of": "...", "wrt": "x", "result": "..."}
- {"type": "antiderivative", "integrand": "...", "wrt": "x", "result": "...", "remaining": [{"coef": "...", "integrand": "..."}]}   ("remaining" optional)
- {"type": "substitution", "integrand_x": "...", "u": "...", "integrand_u": "..."}
- {"type": "definite_equivalence", "lhs": {"integrand": "...", "var": "x", "a": "...", "b": "..."}, "rhs": {"integrand": "...", "var": "u", "a": "...", "b": "..."}}
- {"type": "definite_value", "integrand": "...", "var": "x", "a": "...", "b": "...", "value": "..."}
- {"type": "implicit_derivative", "expr": "...", "wrt": "x", "dep": "y", "result": "..."}
- {"type": "implicit_slope", "expr": "...", "wrt": "x", "dep": "y", "result": "..."}   (final answers only: dy/dx = result, for the curve expr = 0)
- {"type": "evaluation", "expr": "...", "value": "..."}
- {"type": "none", "reason": "rule statement | substitution definition | equation rearrangement | other"}

step_kind is one of: transformation, derivation, application, evaluation, conceptual.

"final_claim" is what the student's final answer asserts about the ORIGINAL problem:
- differentiation problem -> "derivative" of the original function, result = the student's final expression
- indefinite integral -> "antiderivative" of the original integrand, result = the student's final expression
- definite integral -> "definite_value" of the original integral, value = the student's final value
- find dy/dx implicitly -> "implicit_slope" with expr = (original left side) - (original right side), result = the student's final dy/dx

Output format:
{"steps": [{"index": 1, "verbatim": "...", "step_kind": "...", "claim": {...}}], "final_claim": {...}}`;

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

// segment(problem: string, working: string) -> { parsed, raw, model }
async function segment(problem, working) {
  if (typeof problem !== 'string' || typeof working !== 'string') {
    throw new TypeError('segment() takes exactly two strings: problem, working');
  }
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 4000,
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

module.exports = { segment, SYSTEM_PROMPT, userPrompt, MODEL };
