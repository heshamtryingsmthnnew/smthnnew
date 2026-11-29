# BRIEF — Check Feasibility Spike (calculus)

Autonomy: A — investigation only.
Scope: a standalone harness under `scripts/spike/`. NO changes to
`backend/`, `frontend/`, system prompts, schema, or any production path.
BUILD_VERSION: do NOT bump.
The harness reports results. It does not decide pass/fail on the product
question — the founder does, from the report.

## Why

The locked build order (STRATEGIC_DECISIONS.md, Direction reset
2026-11-29) puts this spike first. It answers two questions:

1. **Does checking work on student calculus?** Given a student's working
   with a mistake in it, can the pipeline point to the step where it broke?
   Given correct working, does it stay silent?
2. **Can calculus derivation steps be checked deterministically?** The
   locked step-verification spec marks `derivation` steps as not checkable.
   Hypothesis: math.js can check them (differentiate and compare by
   sampling; check an antiderivative by differentiating it).

## Invariants this spike must respect

- **The model never judges correctness.** It segments the student's
  working, labels each step, and transcribes each step's mathematical claim
  into a structured form. math.js alone decides right/wrong.
- **The model transcribes, it never corrects.** If a student wrote a wrong
  step, the transcription must be wrong in the same way. A model that
  silently fixes the error while transcribing is the main technical risk;
  the spike measures it.
- **Ground truth never reaches the model.** `first_wrong_step`,
  `error_claim` and `final_claim` from the fixtures are used only by the
  scorer. The prompt must not contain the words "error", "mistake",
  "wrong" or "correct".

---

## 1. Files

```
scripts/spike/
  fixtures.json   — the 15 fixtures below, verbatim
  claims.js       — claim schema + deterministic checker (math.js only)
  segment.js      — the single model call (segment + label + transcribe)
  run.js          — self-test → 3 runs × 15 fixtures → score → REPORT.md
  REPORT.md       — generated
```

Model: `process.env.SOLUTION_MODEL || 'claude-sonnet-4-5'` (same as
production), temperature 0. API key from `backend/.env`. Expected cost:
45 calls, negligible.

## 2. Claim schema (shared by fixtures and model output)

All expressions are math.js syntax: `log` = natural log, `exp(x)` for
e^x, explicit `*`, `yp` for dy/dx.

| type | fields | deterministic check |
|---|---|---|
| `equivalence` | `from`, `to`, `vars` | sample `from` vs `to` |
| `derivative` | `of`, `wrt`, `result` | `math.derivative(of, wrt)` vs `result` |
| `antiderivative` | `integrand`, `wrt`, `result`, `remaining` (optional list of `{coef, integrand}`) | `d/dwrt(result) + Σ coef·integrand_i` vs `integrand` |
| `substitution` | `integrand_x`, `u`, `integrand_u` | `integrand_u(u := u(x)) · u'(x)` vs `integrand_x` |
| `definite_equivalence` | `lhs`, `rhs`, each `{integrand, var, a, b}` | numeric integral of each side |
| `definite_value` | `integrand`, `var`, `a`, `b`, `value` | numeric integral vs `value` |
| `implicit_derivative` | `expr` (= lhs − rhs), `wrt`, `dep`, `result` | `∂expr/∂x + ∂expr/∂y · yp` vs `result`, sampled over (x, y, yp) |
| `evaluation` | `expr`, `value` | evaluate both |
| `none` | `reason` | not checked (rule statement, substitution definition, equation rearrangement) |

`remaining` exists for integration-by-parts steps that still contain an
unevaluated integral, e.g. `x·e^x + ∫e^x dx`.

## 3. Checker rules (`claims.js`)

- **Single-variable sample points (x or u):**
  `[0.37, 1.13, 2.29, 3.41, 0.83, 1.71, -0.71, -1.53, -2.47, 2.93, 0.59, 4.17]`.
  Deliberately avoids 0, ±1, ±0.5, ±2 and other round values where wrong
  and right expressions often coincide.
- **Multi-variable points:** 12 tuples from a seeded PRNG (fixed seed,
  committed in code), each coordinate in [−3, 3], |v| ≥ 0.2.
- **Valid point:** both sides evaluate to a real, finite number. Complex
  results (e.g. `log` of a negative) and non-finite values are skipped,
  not counted.
- **Agreement:** |a − b| ≤ max(1e-9, 1e-6 · max(|a|, |b|)).
- **Verdict:**
  - `verified` — ≥ 4 valid points, all agree
  - `mismatch` — ≥ 4 valid points, ≥ 2 disagree
  - `unverifiable` — anything else
  A single disagreeing point is `unverifiable`, never `mismatch`.
  Do not reuse `tryNumericSample` from `wolfram.js`; its 5 points include
  0.5 and treat partial agreement as inconclusive, which would hide
  fixture W1.
- **Derivatives:** use `math.derivative`. If it throws, fall back to a
  central difference (h = 1e-5) with relative tolerance 1e-4 for that
  comparison. Record which path was used.
- **Definite integrals:** composite Simpson's rule, n = 2000.

## 4. Model call (`segment.js`)

Input: the problem text and the student's working as one block of text
(the `working` lines joined by newlines). The model must split the steps
itself.

Output (JSON only), one entry per step it finds:

```json
{
  "steps": [
    {
      "index": 1,
      "verbatim": "exact text of this step as the student wrote it",
      "step_kind": "transformation | derivation | application | evaluation | conceptual",
      "claim": { "type": "...", "...": "..." }
    }
  ],
  "final_claim": { "type": "...", "...": "..." }
}
```

`final_claim` is what the student's final answer asserts about the
original problem.

System prompt must instruct, at minimum:
- Transcribe exactly what the student wrote. Never fix, simplify, complete
  or improve anything. If a step looks inconsistent with the previous one,
  transcribe it as written anyway.
- Do not evaluate or comment on any step. The output has no field for
  opinions.
- One claim per step. Use `none` for steps that only state a rule, define a
  substitution, or rearrange an equation.
- Convert notation to math.js: `ln` → `log`, `e^x` → `exp(x)`, `dy/dx` →
  `yp`, explicit multiplication, `sec(x)^2` not `sec^2 x`.
- Return JSON only.

## 5. Fixtures (`fixtures.json`, verbatim)

`first_wrong_step` is 1-indexed. Controls have `null`.

```json
[
  {
    "id": "W1", "set": "wrong", "error_class": "dropped chain-rule factor",
    "problem": "Differentiate f(x) = sin(x^2) * e^x",
    "working": [
      "Product rule: f'(x) = (sin(x^2))' * e^x + sin(x^2) * (e^x)'",
      "= cos(x^2) * e^x + sin(x^2) * e^x",
      "= e^x (cos(x^2) + sin(x^2))"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "derivative", "of": "sin(x^2)*exp(x)", "wrt": "x", "result": "cos(x^2)*exp(x)+sin(x^2)*exp(x)" },
    "final_claim": { "type": "derivative", "of": "sin(x^2)*exp(x)", "wrt": "x", "result": "exp(x)*(cos(x^2)+sin(x^2))" }
  },
  {
    "id": "W2", "set": "wrong", "error_class": "quotient rule terms reversed",
    "problem": "Differentiate f(x) = x^2 / (x + 1)",
    "working": [
      "f'(x) = [x^2 * 1 - (x + 1) * 2x] / (x + 1)^2",
      "= (x^2 - 2x^2 - 2x) / (x + 1)^2",
      "= (-x^2 - 2x) / (x + 1)^2"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "derivative", "of": "x^2/(x+1)", "wrt": "x", "result": "(x^2*1-(x+1)*2*x)/(x+1)^2" },
    "final_claim": { "type": "derivative", "of": "x^2/(x+1)", "wrt": "x", "result": "(-x^2-2*x)/(x+1)^2" }
  },
  {
    "id": "W3", "set": "wrong", "error_class": "missing 1/2 from inner derivative",
    "problem": "Find the integral of 1 / (2x + 1) dx",
    "working": [
      "∫ 1/(2x + 1) dx = ∫ (2x + 1)^(-1) dx",
      "= ln|2x + 1| + C"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "antiderivative", "integrand": "1/(2*x+1)", "wrt": "x", "result": "log(abs(2*x+1))" },
    "final_claim": { "type": "antiderivative", "integrand": "1/(2*x+1)", "wrt": "x", "result": "log(abs(2*x+1))" }
  },
  {
    "id": "W4", "set": "wrong", "error_class": "u-substitution, du factor dropped",
    "problem": "Find the integral of x * cos(x^2) dx",
    "working": [
      "Let u = x^2, so du = 2x dx",
      "∫ x cos(x^2) dx = ∫ cos(u) du",
      "= sin(u) + C",
      "= sin(x^2) + C"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "substitution", "integrand_x": "x*cos(x^2)", "u": "x^2", "integrand_u": "cos(u)" },
    "final_claim": { "type": "antiderivative", "integrand": "x*cos(x^2)", "wrt": "x", "result": "sin(x^2)" }
  },
  {
    "id": "W5", "set": "wrong", "error_class": "substitution without changing bounds",
    "problem": "Evaluate the integral from 1 to 2 of 2x * e^(x^2) dx",
    "working": [
      "Let u = x^2, du = 2x dx",
      "∫ from 1 to 2 of 2x e^(x^2) dx = ∫ from 1 to 2 of e^u du",
      "= e^2 - e^1"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "definite_equivalence", "lhs": { "integrand": "2*x*exp(x^2)", "var": "x", "a": "1", "b": "2" }, "rhs": { "integrand": "exp(u)", "var": "u", "a": "1", "b": "2" } },
    "final_claim": { "type": "definite_value", "integrand": "2*x*exp(x^2)", "var": "x", "a": "1", "b": "2", "value": "exp(2)-exp(1)" }
  },
  {
    "id": "W6", "set": "wrong", "error_class": "integration by parts sign",
    "problem": "Find the integral of x * e^x dx",
    "working": [
      "Let u = x, dv = e^x dx, so du = dx, v = e^x",
      "∫ x e^x dx = x e^x + ∫ e^x dx",
      "= x e^x + e^x + C"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "antiderivative", "integrand": "x*exp(x)", "wrt": "x", "result": "x*exp(x)", "remaining": [ { "coef": "1", "integrand": "exp(x)" } ] },
    "final_claim": { "type": "antiderivative", "integrand": "x*exp(x)", "wrt": "x", "result": "x*exp(x)+exp(x)" }
  },
  {
    "id": "W7", "set": "wrong", "error_class": "algebra slip in expansion (after a correct derivative)",
    "problem": "Differentiate f(x) = (3x^2 - 2)^4 and expand",
    "working": [
      "f'(x) = 4(3x^2 - 2)^3 * 6x",
      "= 24x(3x^2 - 2)^3",
      "= 24x(27x^6 - 54x^4 + 12x^2 - 8)",
      "= 648x^7 - 1296x^5 + 288x^3 - 192x"
    ],
    "first_wrong_step": 3,
    "error_claim": { "type": "equivalence", "from": "24*x*(3*x^2-2)^3", "to": "24*x*(27*x^6-54*x^4+12*x^2-8)", "vars": ["x"] },
    "final_claim": { "type": "derivative", "of": "(3*x^2-2)^4", "wrt": "x", "result": "648*x^7-1296*x^5+288*x^3-192*x" }
  },
  {
    "id": "W8", "set": "wrong", "error_class": "power rule applied to an exponential",
    "problem": "Differentiate f(x) = 2^x + x^3",
    "working": [
      "f'(x) = d/dx(2^x) + d/dx(x^3)",
      "= x * 2^(x - 1) + 3x^2"
    ],
    "first_wrong_step": 2,
    "error_claim": { "type": "derivative", "of": "2^x+x^3", "wrt": "x", "result": "x*2^(x-1)+3*x^2" },
    "final_claim": { "type": "derivative", "of": "2^x+x^3", "wrt": "x", "result": "x*2^(x-1)+3*x^2" }
  },
  {
    "id": "W9", "set": "wrong", "error_class": "implicit differentiation, dy/dx missing on y^2",
    "problem": "Find dy/dx for x^2 + xy + y^2 = 7",
    "working": [
      "2x + (y + x dy/dx) + 2y = 0",
      "x dy/dx = -2x - y - 2y",
      "dy/dx = (-2x - 3y) / x"
    ],
    "first_wrong_step": 1,
    "error_claim": { "type": "implicit_derivative", "expr": "x^2+x*y+y^2-7", "wrt": "x", "dep": "y", "result": "2*x+(y+x*yp)+2*y" },
    "final_claim": { "type": "equivalence", "from": "-(2*x+y)/(x+2*y)", "to": "(-2*x-3*y)/x", "vars": ["x", "y"] }
  },
  {
    "id": "W10", "set": "wrong", "error_class": "arithmetic slip in final evaluation",
    "problem": "Evaluate the integral from 0 to 2 of (3x^2 + 1) dx",
    "working": [
      "= [x^3 + x] from 0 to 2",
      "= (8 + 2) - (0 + 0)",
      "= 12"
    ],
    "first_wrong_step": 3,
    "error_claim": { "type": "evaluation", "expr": "(8+2)-(0+0)", "value": "12" },
    "final_claim": { "type": "definite_value", "integrand": "3*x^2+1", "var": "x", "a": "0", "b": "2", "value": "12" }
  },
  {
    "id": "C1", "set": "control", "error_class": null,
    "problem": "Differentiate f(x) = x^2 * ln(x)",
    "working": [
      "f'(x) = 2x * ln(x) + x^2 * (1/x)",
      "= 2x ln(x) + x",
      "= x(2 ln(x) + 1)"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "derivative", "of": "x^2*log(x)", "wrt": "x", "result": "x*(2*log(x)+1)" }
  },
  {
    "id": "C2", "set": "control", "error_class": null,
    "problem": "Find the integral of x * cos(x^2) dx",
    "working": [
      "Let u = x^2, so du = 2x dx",
      "∫ x cos(x^2) dx = (1/2) ∫ cos(u) du",
      "= (1/2) sin(u) + C",
      "= (1/2) sin(x^2) + C"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "antiderivative", "integrand": "x*cos(x^2)", "wrt": "x", "result": "0.5*sin(x^2)" }
  },
  {
    "id": "C3", "set": "control", "error_class": null,
    "problem": "Find the integral of x * e^x dx",
    "working": [
      "Let u = x, dv = e^x dx, so du = dx, v = e^x",
      "∫ x e^x dx = x e^x - ∫ e^x dx",
      "= x e^x - e^x + C"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "antiderivative", "integrand": "x*exp(x)", "wrt": "x", "result": "x*exp(x)-exp(x)" }
  },
  {
    "id": "C4", "set": "control", "error_class": null,
    "problem": "Evaluate the integral from 1 to 2 of 2x * e^(x^2) dx",
    "working": [
      "Let u = x^2, du = 2x dx. When x = 1, u = 1; when x = 2, u = 4",
      "∫ from 1 to 2 of 2x e^(x^2) dx = ∫ from 1 to 4 of e^u du",
      "= e^4 - e"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "definite_value", "integrand": "2*x*exp(x^2)", "var": "x", "a": "1", "b": "2", "value": "exp(4)-exp(1)" }
  },
  {
    "id": "C5", "set": "control", "error_class": null,
    "problem": "Differentiate f(x) = sin(x) / cos(x)",
    "working": [
      "f'(x) = (cos(x) * cos(x) + sin(x) * sin(x)) / cos(x)^2",
      "= (cos^2(x) + sin^2(x)) / cos^2(x)",
      "= 1 / cos^2(x)",
      "= sec^2(x)"
    ],
    "first_wrong_step": null,
    "final_claim": { "type": "derivative", "of": "sin(x)/cos(x)", "wrt": "x", "result": "sec(x)^2" }
  }
]
```

## 6. Run order (`run.js`)

**Step A — fixture self-test (no model calls).** Run the checker on every
fixture's ground truth:
- every `error_claim` must return `mismatch`
- wrong-set `final_claim` must return `mismatch`
- control `final_claim` must return `verified`

If any of these 25 checks fails, STOP before any model call and report
which fixture and what the checker returned. Either the fixture is wrong
or the checker is; do not edit fixtures to make them pass. Report and
stop.

**Step B — 3 runs × 15 fixtures.** For each: model call → check each
step's claim → check `final_claim`.

**Step C — score each run.**

Wrong-set outcome per fixture:
- `localized` — the first step with `mismatch` is `first_wrong_step`
- `mislocalized` — the first `mismatch` is at a different step
- `detected_not_localized` — no step `mismatch`, but `final_claim` is
  `mismatch`
- `missed` — nothing flagged

Control outcome per fixture:
- `clean` — no `mismatch` on any step or on `final_claim`
- `false_positive` — any `mismatch`

**Transcription fidelity (wrong set):** for the step the model aligned
with `first_wrong_step`, run the checker on the model's claim. If it
returns `verified`, the model silently corrected the student's error.
Record as `silent_correction`. If the model's segmentation doesn't line up
with the fixture's steps, record `segmentation_drift` and show both.

**Coverage:** per `step_kind` and per claim `type`, count verdicts
(verified / mismatch / unverifiable / none). This answers the derivation
hypothesis.

## 7. REPORT.md contents

1. **Self-test result** (25/25 or what failed).
2. **Headline table:** localized / mislocalized / detected_not_localized /
   missed per run; control clean / false_positive per run; silent
   corrections; segmentation drift.
3. **Per-fixture table:** outcome in each of the 3 runs.
4. **Derivation coverage table** from §6 step C, plus how many derivative
   checks needed the finite-difference fallback.
5. **What the student would see.** For every wrong fixture in run 1,
   render the diagnostic in plain English, using only checker output:
   - "Step N — you wrote: `<verbatim>`."
   - For `derivative` and `antiderivative` mismatches: the derivative
     math.js computed, simplified, shown as "the derivative of … is …".
   - For any mismatch: "At x = 1.13, your step gives A; it should give B."
   - No AI-written explanation anywhere in this section.
   This section is what the founder judges as "paid-worthy" or not.
6. **Limitations, stated plainly:** typed working, not handwriting or
   photos; errors injected by the brief author, not observed from real
   students; one model; calculus only; equation rearrangements left
   unchecked.

**Bars for the founder's decision (report against them, don't apply
them):**
- Self-test 25/25. Prerequisite.
- Controls: zero `false_positive` across all 3 runs. A checker that marks
  correct work as wrong is not shippable at any localization rate.
- Localization: ≥ 7 of 10 `localized` in at least 2 of 3 runs.
- Silent corrections: any is a serious finding and goes at the top of the
  report.
- The rendered diagnostics read as worth paying for.

## 8. Docs

- Do NOT edit §6 Step-Level Verification or any locked text. The spike
  changes no spec. Any spec change is a separate Tier B decision.
- In CLAUDE.md Open Items, change the spike item from "has not been run" to
  "run on <date> — results in scripts/spike/REPORT.md — awaiting founder
  decision". Do not mark it passed or failed.

## Acceptance criteria

1. `node scripts/spike/run.js` runs end to end and writes REPORT.md (or
   stops at the self-test with a clear report of what failed).
2. `git diff --stat` shows changes only under `scripts/spike/`, plus the
   one CLAUDE.md Open Items line and this brief file.
3. `grep -rniE "error|mistake|wrong|correct" scripts/spike/segment.js`
   finds no match inside the prompt text sent to the model. Matches in
   code comments or variable names outside the prompt are fine; list them.
4. No fixture ground-truth field is passed to `segment.js`. Show the
   function signature and the call site.
5. BUILD_VERSION unchanged; production `/health` still reports
   `v5.2.0-landing` after push.

Report each criterion as expect-vs-observe, then paste REPORT.md's
headline table and the "What the student would see" section into the
session report.
